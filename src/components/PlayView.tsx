import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Eraser,
  Lightbulb,
  Pause,
  Pencil,
  Play,
  RotateCcw,
  Trophy,
  Undo2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { getLevelMeta } from '../data/levels';
import { CUTE_THEMES } from '../data/themes';
import type {
  CompletionRecord,
  CuteTheme,
  HistorySnapshot,
  SavedGameProgress,
  ThemeId,
} from '../types/sudoku';
import {
  playErrorSound,
  playMemoSound,
  playPlaceSound,
  playVictorySound,
} from '../utils/sound';
import {
  cloneBoard,
  cloneNotes,
  countRemainingDigits,
  createEmptyNotes,
  formatDuration,
  getPuzzleForStage,
  hasConflict,
  isBoardSolved,
} from '../utils/sudoku';
import { ThemeArtwork } from './ThemeArtwork';

interface PlayViewProps {
  level: number;
  gameNumber: number;
  activeTheme: CuteTheme;
  onSelectTheme: (themeId: ThemeId) => void;
  savedProgress?: SavedGameProgress;
  bestTimeForStage?: number;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onSaveProgress: (progress: SavedGameProgress) => void;
  onClearProgress: (level: number, gameNumber: number) => void;
  onCompleteStage: (record: Omit<CompletionRecord, 'id' | 'completedAt'>) => void;
  onSelectStage: (level: number, gameNumber: number) => void;
  onGoToStages: () => void;
  onGoToRecords: () => void;
}

export function PlayView({
  level,
  gameNumber,
  activeTheme,
  onSelectTheme,
  savedProgress,
  bestTimeForStage,
  soundEnabled,
  onToggleSound,
  onSaveProgress,
  onClearProgress,
  onCompleteStage,
  onSelectStage,
  onGoToStages,
  onGoToRecords,
}: PlayViewProps) {
  const puzzle = useMemo(
    () => getPuzzleForStage(level, gameNumber),
    [level, gameNumber],
  );
  const levelMeta = getLevelMeta(level);

  const [board, setBoard] = useState<number[][]>(() =>
    savedProgress ? cloneBoard(savedProgress.board) : cloneBoard(puzzle.initial),
  );
  const [notes, setNotes] = useState<number[][][]>(() =>
    savedProgress ? cloneNotes(savedProgress.notes) : createEmptyNotes(),
  );
  const [history, setHistory] = useState<HistorySnapshot[]>([]);
  const [selectedCell, setSelectedCell] = useState<[number, number] | null>([0, 0]);
  const [isMemoMode, setIsMemoMode] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(
    savedProgress ? savedProgress.elapsedSeconds : 0,
  );
  const [mistakes, setMistakes] = useState<number>(
    savedProgress ? savedProgress.mistakes : 0,
  );
  const [hintsUsed, setHintsUsed] = useState<number>(
    savedProgress ? savedProgress.hintsUsed : 0,
  );
  const [isSolved, setIsSolved] = useState(false);
  const [isNewBest, setIsNewBest] = useState(false);
  const [confirmRestart, setConfirmRestart] = useState(false);

  // Sync state when stage changes
  const stageKeyRef = useRef(`${level}-${gameNumber}`);
  useEffect(() => {
    const nextKey = `${level}-${gameNumber}`;
    if (stageKeyRef.current !== nextKey) {
      stageKeyRef.current = nextKey;
      setBoard(
        savedProgress ? cloneBoard(savedProgress.board) : cloneBoard(puzzle.initial),
      );
      setNotes(
        savedProgress ? cloneNotes(savedProgress.notes) : createEmptyNotes(),
      );
      setHistory([]);
      setSelectedCell([0, 0]);
      setIsMemoMode(false);
      setIsPaused(false);
      setElapsedSeconds(savedProgress ? savedProgress.elapsedSeconds : 0);
      setMistakes(savedProgress ? savedProgress.mistakes : 0);
      setHintsUsed(savedProgress ? savedProgress.hintsUsed : 0);
      setIsSolved(false);
      setIsNewBest(false);
      setConfirmRestart(false);
    }
  }, [level, gameNumber, puzzle.initial, savedProgress]);

  // Live timer
  useEffect(() => {
    if (isPaused || isSolved) return;
    const timerId = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timerId);
  }, [isPaused, isSolved]);

  // Auto-save active progress every time board/notes/time updates (while unsolved)
  useEffect(() => {
    if (isSolved) return;
    const hasAnyUserEntry =
      elapsedSeconds > 0 ||
      mistakes > 0 ||
      hintsUsed > 0 ||
      board.some((row, r) => row.some((v, c) => v !== puzzle.initial[r][c])) ||
      notes.some((row) => row.some((cell) => cell.length > 0));

    if (!hasAnyUserEntry) return;

    onSaveProgress({
      level,
      gameNumber,
      board,
      notes,
      elapsedSeconds,
      mistakes,
      hintsUsed,
      updatedAt: new Date().toISOString(),
    });
  }, [
    board,
    notes,
    elapsedSeconds,
    mistakes,
    hintsUsed,
    isSolved,
    level,
    gameNumber,
    puzzle.initial,
    onSaveProgress,
  ]);

  const remainingDigits = useMemo(() => countRemainingDigits(board), [board]);

  const handleVictory = useCallback(
    (finalTime: number, finalMistakes: number, finalHints: number) => {
      setIsSolved(true);
      const beatBest =
        bestTimeForStage === undefined || finalTime < bestTimeForStage;
      setIsNewBest(beatBest);
      playVictorySound(soundEnabled);
      onClearProgress(level, gameNumber);
      onCompleteStage({
        level,
        gameNumber,
        elapsedSeconds: finalTime,
        mistakes: finalMistakes,
        hintsUsed: finalHints,
        themeId: activeTheme.id,
      });
    },
    [
      bestTimeForStage,
      soundEnabled,
      onClearProgress,
      level,
      gameNumber,
      onCompleteStage,
      activeTheme.id,
    ],
  );

  const pushHistory = useCallback(() => {
    setHistory((prev) => [
      ...prev.slice(-39),
      { board: cloneBoard(board), notes: cloneNotes(notes) },
    ]);
  }, [board, notes]);

  const handleInputDigit = useCallback(
    (digit: number) => {
      if (isPaused || isSolved || !selectedCell) return;
      const [r, c] = selectedCell;
      if (puzzle.initial[r][c] !== 0) return;

      if (isMemoMode) {
        if (board[r][c] !== 0) return;
        pushHistory();
        const nextNotes = cloneNotes(notes);
        const existing = nextNotes[r][c];
        if (existing.includes(digit)) {
          nextNotes[r][c] = existing.filter((d) => d !== digit);
        } else {
          nextNotes[r][c] = [...existing, digit].sort((a, b) => a - b);
        }
        setNotes(nextNotes);
        playMemoSound(soundEnabled);
        return;
      }

      if (board[r][c] === digit) return;

      pushHistory();
      const nextBoard = cloneBoard(board);
      nextBoard[r][c] = digit;

      // Clean up matching candidate notes in same row, col, and 3x3 box
      const nextNotes = cloneNotes(notes);
      nextNotes[r][c] = [];
      for (let i = 0; i < 9; i++) {
        nextNotes[r][i] = nextNotes[r][i].filter((d) => d !== digit);
        nextNotes[i][c] = nextNotes[i][c].filter((d) => d !== digit);
      }
      const br = Math.floor(r / 3) * 3;
      const bc = Math.floor(c / 3) * 3;
      for (let rr = br; rr < br + 3; rr++) {
        for (let cc = bc; cc < bc + 3; cc++) {
          nextNotes[rr][cc] = nextNotes[rr][cc].filter((d) => d !== digit);
        }
      }

      setBoard(nextBoard);
      setNotes(nextNotes);

      const isWrong = digit !== puzzle.solution[r][c];
      let updatedMistakes = mistakes;
      if (isWrong) {
        updatedMistakes = mistakes + 1;
        setMistakes(updatedMistakes);
        playErrorSound(soundEnabled);
      } else {
        playPlaceSound(soundEnabled);
      }

      if (isBoardSolved(nextBoard, puzzle.solution)) {
        handleVictory(elapsedSeconds, updatedMistakes, hintsUsed);
      }
    },
    [
      isPaused,
      isSolved,
      selectedCell,
      puzzle.initial,
      puzzle.solution,
      isMemoMode,
      board,
      notes,
      pushHistory,
      soundEnabled,
      mistakes,
      elapsedSeconds,
      hintsUsed,
      handleVictory,
    ],
  );

  const handleErase = useCallback(() => {
    if (isPaused || isSolved || !selectedCell) return;
    const [r, c] = selectedCell;
    if (puzzle.initial[r][c] !== 0) return;
    if (board[r][c] === 0 && notes[r][c].length === 0) return;

    pushHistory();
    const nextBoard = cloneBoard(board);
    nextBoard[r][c] = 0;
    const nextNotes = cloneNotes(notes);
    nextNotes[r][c] = [];
    setBoard(nextBoard);
    setNotes(nextNotes);
  }, [isPaused, isSolved, selectedCell, puzzle.initial, board, notes, pushHistory]);

  const handleUndo = useCallback(() => {
    if (isPaused || isSolved || history.length === 0) return;
    const last = history[history.length - 1];
    setHistory((prev) => prev.slice(0, -1));
    setBoard(last.board);
    setNotes(last.notes);
  }, [isPaused, isSolved, history]);

  const handleHint = useCallback(() => {
    if (isPaused || isSolved) return;

    // Prefer selected cell if empty or wrong; otherwise pick first empty/wrong cell
    let target: [number, number] | null = null;
    if (selectedCell) {
      const [sr, sc] = selectedCell;
      if (
        puzzle.initial[sr][sc] === 0 &&
        board[sr][sc] !== puzzle.solution[sr][sc]
      ) {
        target = [sr, sc];
      }
    }

    if (!target) {
      for (let r = 0; r < 9; r++) {
        for (let c = 0; c < 9; c++) {
          if (board[r][c] !== puzzle.solution[r][c]) {
            target = [r, c];
            break;
          }
        }
        if (target) break;
      }
    }

    if (!target) return;

    const [tr, tc] = target;
    pushHistory();
    const nextBoard = cloneBoard(board);
    nextBoard[tr][tc] = puzzle.solution[tr][tc];
    const nextNotes = cloneNotes(notes);
    nextNotes[tr][tc] = [];

    const updatedHints = hintsUsed + 1;
    setBoard(nextBoard);
    setNotes(nextNotes);
    setSelectedCell([tr, tc]);
    setHintsUsed(updatedHints);
    playPlaceSound(soundEnabled);

    if (isBoardSolved(nextBoard, puzzle.solution)) {
      handleVictory(elapsedSeconds, mistakes, updatedHints);
    }
  }, [
    isPaused,
    isSolved,
    selectedCell,
    puzzle.initial,
    puzzle.solution,
    board,
    notes,
    pushHistory,
    hintsUsed,
    soundEnabled,
    elapsedSeconds,
    mistakes,
    handleVictory,
  ]);

  const handleRestartPuzzle = useCallback(() => {
    setBoard(cloneBoard(puzzle.initial));
    setNotes(createEmptyNotes());
    setHistory([]);
    setSelectedCell([0, 0]);
    setElapsedSeconds(0);
    setMistakes(0);
    setHintsUsed(0);
    setIsPaused(false);
    setIsSolved(false);
    setIsNewBest(false);
    setConfirmRestart(false);
    onClearProgress(level, gameNumber);
  }, [puzzle.initial, onClearProgress, level, gameNumber]);

  // Keyboard support
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (confirmRestart || isSolved) return;

      if (e.key >= '1' && e.key <= '9') {
        e.preventDefault();
        handleInputDigit(Number(e.key));
        return;
      }
      if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') {
        e.preventDefault();
        handleErase();
        return;
      }
      if (e.key === 'n' || e.key === 'N') {
        e.preventDefault();
        setIsMemoMode((prev) => !prev);
        return;
      }
      if (e.key === 'z' || e.key === 'Z') {
        e.preventDefault();
        handleUndo();
        return;
      }
      if (e.key === 'p' || e.key === 'P') {
        e.preventDefault();
        setIsPaused((prev) => !prev);
        return;
      }
      if (
        ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)
      ) {
        e.preventDefault();
        setSelectedCell((prev) => {
          const [r, c] = prev ?? [0, 0];
          if (e.key === 'ArrowUp') return [(r + 8) % 9, c];
          if (e.key === 'ArrowDown') return [(r + 1) % 9, c];
          if (e.key === 'ArrowLeft') return [r, (c + 8) % 9];
          return [r, (c + 1) % 9];
        });
      }
    }

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    confirmRestart,
    isSolved,
    handleInputDigit,
    handleErase,
    handleUndo,
  ]);

  const selectedValue =
    selectedCell !== null ? board[selectedCell[0]][selectedCell[1]] : 0;

  // Next stage coordinates
  const nextStage = useMemo(() => {
    if (gameNumber < 10) return { level, gameNumber: gameNumber + 1 };
    if (level < 10) return { level: level + 1, gameNumber: 1 };
    return null;
  }, [level, gameNumber]);

  const filledCellsCount = useMemo(() => {
    let count = 0;
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        if (board[r][c] !== 0) count++;
      }
    }
    return count;
  }, [board]);

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      {/* Top Game Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onGoToStages}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap"
            style={{
              backgroundColor: activeTheme.palette.surfaceBg,
              borderColor: activeTheme.palette.borderSubtle,
              color: activeTheme.palette.textPrimary,
            }}
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            단계 목록
          </button>

          <div>
            <div className="flex items-center gap-2">
              <span
                className="font-mono-nums text-sm sm:text-base font-bold"
                style={{ color: activeTheme.palette.accent }}
              >
                LEVEL {level} · GAME {String(gameNumber).padStart(2, '0')}
              </span>
              <span aria-hidden="true" style={{ color: activeTheme.palette.textSecondary }}>
                ·
              </span>
              <span
                className="text-xs sm:text-sm font-semibold"
                style={{ color: activeTheme.palette.textPrimary }}
              >
                {levelMeta.title}
              </span>
            </div>
            <div
              className="text-xs font-mono-nums"
              style={{ color: activeTheme.palette.textSecondary }}
            >
              진행률 {filledCellsCount}/81칸
              {bestTimeForStage !== undefined && (
                <>
                  {' '}
                  · 최고 기록 {formatDuration(bestTimeForStage)}
                </>
              )}
            </div>
          </div>
        </div>

        {/* Live Timer, Mistakes, Audio, Pause, Restart */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <div
            className="flex items-center gap-3 px-4 py-2 rounded-xl border text-xs font-mono-nums"
            style={{
              backgroundColor: activeTheme.palette.surfaceBg,
              borderColor: activeTheme.palette.borderSubtle,
              color: activeTheme.palette.textPrimary,
            }}
          >
            <span>
              실수 <strong className="font-bold">{mistakes}</strong>
            </span>
            <span aria-hidden="true" style={{ color: activeTheme.palette.borderSubtle }}>
              |
            </span>
            <span>
              시간{' '}
              <strong className="font-bold text-sm" style={{ color: activeTheme.palette.accent }}>
                {formatDuration(elapsedSeconds)}
              </strong>
            </span>
          </div>

          <button
            type="button"
            onClick={onToggleSound}
            aria-label={soundEnabled ? '효과음 끄기' : '효과음 켜기'}
            title={soundEnabled ? '효과음 끄기' : '효과음 켜기'}
            className="p-2.5 rounded-xl border cursor-pointer transition-colors"
            style={{
              backgroundColor: activeTheme.palette.surfaceBg,
              borderColor: activeTheme.palette.borderSubtle,
              color: activeTheme.palette.textPrimary,
            }}
          >
            {soundEnabled ? (
              <Volume2 className="w-4 h-4" />
            ) : (
              <VolumeX className="w-4 h-4" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setIsPaused((p) => !p)}
            aria-label={isPaused ? '게임 계속하기' : '일시정지'}
            title={isPaused ? '계속하기' : '일시정지'}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer whitespace-nowrap"
            style={{
              backgroundColor: isPaused
                ? activeTheme.palette.accent
                : activeTheme.palette.surfaceBg,
              borderColor: isPaused
                ? activeTheme.palette.accent
                : activeTheme.palette.borderSubtle,
              color: isPaused
                ? activeTheme.palette.accentText
                : activeTheme.palette.textPrimary,
            }}
          >
            {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
            {isPaused ? '계속' : '일시정지'}
          </button>

          <button
            type="button"
            onClick={() => setConfirmRestart(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer whitespace-nowrap"
            style={{
              backgroundColor: activeTheme.palette.surfaceBg,
              borderColor: activeTheme.palette.borderSubtle,
              color: activeTheme.palette.textSecondary,
            }}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            초기화
          </button>
        </div>
      </div>

      {/* Main 2-Column Play Studio */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        {/* Left/Center: 9x9 Sudoku Board */}
        <section className="lg:col-span-7 flex justify-center">
          <div
            className="relative w-full max-w-[540px] aspect-square rounded-3xl p-2.5 sm:p-4 border shadow-sm"
            style={{
              backgroundColor: activeTheme.palette.surfaceBg,
              borderColor: activeTheme.palette.borderSubtle,
            }}
          >
            <div
              className="w-full h-full grid grid-cols-9 grid-rows-9 rounded-2xl overflow-hidden border-[3px]"
              style={{ borderColor: activeTheme.palette.boardBorder }}
              role="grid"
              aria-label={`LEVEL ${level} GAME ${gameNumber} 스도쿠 보드`}
            >
              {board.map((row, r) =>
                row.map((val, c) => {
                  const isGiven = puzzle.initial[r][c] !== 0;
                  const isSelected =
                    selectedCell?.[0] === r && selectedCell?.[1] === c;
                  const sameRowColBox =
                    selectedCell !== null &&
                    (selectedCell[0] === r ||
                      selectedCell[1] === c ||
                      (Math.floor(selectedCell[0] / 3) === Math.floor(r / 3) &&
                        Math.floor(selectedCell[1] / 3) === Math.floor(c / 3)));
                  const isSameDigit =
                    selectedValue !== 0 && val === selectedValue;

                  const ruleConflict = val !== 0 && hasConflict(board, r, c);
                  const solutionWrong =
                    !isGiven && val !== 0 && val !== puzzle.solution[r][c];
                  const isError = ruleConflict || solutionWrong;

                  let cellBg = isGiven
                    ? activeTheme.palette.surfaceSoft
                    : activeTheme.palette.surfaceBg;
                  if (isError) {
                    cellBg = '#FDECEE';
                  } else if (isSelected) {
                    cellBg = activeTheme.palette.cellSelected;
                  } else if (isSameDigit) {
                    cellBg = activeTheme.palette.cellSameDigit;
                  } else if (sameRowColBox) {
                    cellBg = activeTheme.palette.cellRelated;
                  }

                  const borderRightWidth =
                    c === 8 ? 0 : c === 2 || c === 5 ? 2 : 1;
                  const borderBottomWidth =
                    r === 8 ? 0 : r === 2 || r === 5 ? 2 : 1;
                  const borderRightColor =
                    c === 2 || c === 5
                      ? activeTheme.palette.boardBorder
                      : activeTheme.palette.borderSubtle;
                  const borderBottomColor =
                    r === 2 || r === 5
                      ? activeTheme.palette.boardBorder
                      : activeTheme.palette.borderSubtle;

                  const cellNotes = notes[r][c];

                  return (
                    <button
                      key={`${r}-${c}`}
                      type="button"
                      role="gridcell"
                      aria-selected={isSelected}
                      aria-label={`${r + 1}행 ${c + 1}열 ${val === 0 ? '빈칸' : val}${isError ? ' 오류' : ''}`}
                      onClick={() => setSelectedCell([r, c])}
                      className="relative flex items-center justify-center select-none cursor-pointer transition-colors duration-100 focus:outline-none"
                      style={{
                        backgroundColor: cellBg,
                        borderRightStyle: 'solid',
                        borderBottomStyle: 'solid',
                        borderRightWidth,
                        borderBottomWidth,
                        borderRightColor,
                        borderBottomColor,
                        boxShadow: isSelected
                          ? `inset 0 0 0 2px ${activeTheme.palette.accent}`
                          : undefined,
                      }}
                    >
                      {!isPaused && val !== 0 ? (
                        <>
                          <span
                            className="font-mono-nums text-lg sm:text-2xl leading-none"
                            style={{
                              fontWeight: isGiven ? 700 : 600,
                              color: isError
                                ? '#B91C1C'
                                : isGiven
                                  ? activeTheme.palette.textPrimary
                                  : activeTheme.palette.accent,
                            }}
                          >
                            {val}
                          </span>
                          {isError && (
                            <AlertCircle
                              className="w-2.5 h-2.5 sm:w-3 sm:h-3 absolute top-0.5 right-0.5 text-rose-700"
                              aria-hidden="true"
                            />
                          )}
                        </>
                      ) : !isPaused && cellNotes.length > 0 ? (
                        <div className="grid grid-cols-3 grid-rows-3 w-full h-full p-0.5">
                          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
                            <span
                              key={n}
                              className="flex items-center justify-center font-mono-nums text-[9px] sm:text-[10px] leading-none"
                              style={{ color: activeTheme.palette.textSecondary }}
                            >
                              {cellNotes.includes(n) ? n : ''}
                            </span>
                          ))}
                        </div>
                      ) : null}
                    </button>
                  );
                }),
              )}
            </div>

            {/* Pause Curtain Overlay */}
            {isPaused && (
              <div
                className="absolute inset-2.5 sm:inset-4 rounded-2xl flex flex-col items-center justify-center gap-4 p-6 text-center"
                style={{ backgroundColor: activeTheme.palette.surfaceSoft }}
              >
                <ThemeArtwork
                  theme={activeTheme}
                  className="w-28 h-28 rounded-2xl"
                />
                <div className="space-y-1">
                  <h2
                    className="font-display text-2xl"
                    style={{ color: activeTheme.palette.textPrimary }}
                  >
                    잠시 쉬어가고 있어요
                  </h2>
                  <p
                    className="text-sm"
                    style={{ color: activeTheme.palette.textSecondary }}
                  >
                    시간이 멈춰 있으니 편안히 숨을 고르고 다시 시작하세요.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsPaused(false)}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-semibold cursor-pointer"
                  style={{
                    backgroundColor: activeTheme.palette.accent,
                    color: activeTheme.palette.accentText,
                  }}
                >
                  <Play className="w-4 h-4 fill-current" />
                  계속 풀기
                </button>
              </div>
            )}
          </div>
        </section>

        {/* Right: Cute Theme Companion + Controls + Number Pad */}
        <aside className="lg:col-span-5 space-y-4">
          {/* Active Cute Theme Companion Card + Instant 5-Image Switcher */}
          <div
            className="rounded-3xl border p-4 sm:p-5 space-y-4"
            style={{
              backgroundColor: activeTheme.palette.surfaceBg,
              borderColor: activeTheme.palette.borderSubtle,
            }}
          >
            <div className="flex items-center gap-4">
              <ThemeArtwork
                theme={activeTheme}
                className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl shrink-0"
              />
              <div className="min-w-0 space-y-1">
                <div
                  className="text-xs font-semibold"
                  style={{ color: activeTheme.palette.accent }}
                >
                  함께 푸는 친구 · {activeTheme.companionName}
                </div>
                <div
                  className="font-display text-lg truncate"
                  style={{ color: activeTheme.palette.textPrimary }}
                >
                  {activeTheme.name}
                </div>
                <p
                  className="text-xs leading-relaxed"
                  style={{ color: activeTheme.palette.textSecondary }}
                >
                  “{activeTheme.cheerQuote}”
                </p>
              </div>
            </div>

            {/* 5 Cute Image Options Quick Bar */}
            <div
              className="pt-3 border-t space-y-2"
              style={{ borderColor: activeTheme.palette.borderSubtle }}
            >
              <div
                className="text-[11px] font-semibold"
                style={{ color: activeTheme.palette.textSecondary }}
              >
                테마 이미지 바로 바꾸기 (5가지)
              </div>
              <div className="grid grid-cols-5 gap-2">
                {CUTE_THEMES.map((t) => {
                  const isCurrent = t.id === activeTheme.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => onSelectTheme(t.id)}
                      title={t.name}
                      className="flex flex-col items-center gap-1 p-1.5 rounded-xl border transition-transform duration-150 active:scale-[0.97] cursor-pointer"
                      style={{
                        backgroundColor: isCurrent
                          ? activeTheme.palette.accentSoft
                          : activeTheme.palette.surfaceSoft,
                        borderColor: isCurrent
                          ? activeTheme.palette.accent
                          : activeTheme.palette.borderSubtle,
                      }}
                    >
                      <ThemeArtwork
                        theme={t}
                        className="w-10 h-10 rounded-lg"
                      />
                      <span
                        className="text-[10px] font-semibold truncate w-full text-center"
                        style={{
                          color: isCurrent
                            ? activeTheme.palette.accent
                            : activeTheme.palette.textSecondary,
                        }}
                      >
                        {t.companionName}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Action Toolbar */}
          <div
            className="rounded-3xl border p-4 sm:p-5 space-y-4"
            style={{
              backgroundColor: activeTheme.palette.surfaceBg,
              borderColor: activeTheme.palette.borderSubtle,
            }}
          >
            <div className="grid grid-cols-4 gap-2">
              <button
                type="button"
                onClick={handleUndo}
                disabled={history.length === 0 || isPaused}
                className="flex flex-col items-center justify-center gap-1 py-2.5 px-2 rounded-2xl border text-xs font-semibold cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                style={{
                  backgroundColor: activeTheme.palette.surfaceSoft,
                  borderColor: activeTheme.palette.borderSubtle,
                  color: activeTheme.palette.textPrimary,
                }}
              >
                <Undo2 className="w-4 h-4" />
                <span>실행취소</span>
              </button>

              <button
                type="button"
                onClick={handleErase}
                disabled={isPaused}
                className="flex flex-col items-center justify-center gap-1 py-2.5 px-2 rounded-2xl border text-xs font-semibold cursor-pointer disabled:opacity-45"
                style={{
                  backgroundColor: activeTheme.palette.surfaceSoft,
                  borderColor: activeTheme.palette.borderSubtle,
                  color: activeTheme.palette.textPrimary,
                }}
              >
                <Eraser className="w-4 h-4" />
                <span>지우기</span>
              </button>

              <button
                type="button"
                onClick={() => setIsMemoMode((m) => !m)}
                disabled={isPaused}
                aria-pressed={isMemoMode}
                className="flex flex-col items-center justify-center gap-1 py-2.5 px-2 rounded-2xl border text-xs font-semibold cursor-pointer transition-colors"
                style={{
                  backgroundColor: isMemoMode
                    ? activeTheme.palette.accent
                    : activeTheme.palette.surfaceSoft,
                  borderColor: isMemoMode
                    ? activeTheme.palette.accent
                    : activeTheme.palette.borderSubtle,
                  color: isMemoMode
                    ? activeTheme.palette.accentText
                    : activeTheme.palette.textPrimary,
                }}
              >
                <Pencil className="w-4 h-4" />
                <span>{isMemoMode ? '메모 켜짐' : '메모'}</span>
              </button>

              <button
                type="button"
                onClick={handleHint}
                disabled={isPaused || isSolved}
                className="flex flex-col items-center justify-center gap-1 py-2.5 px-2 rounded-2xl border text-xs font-semibold cursor-pointer disabled:opacity-45"
                style={{
                  backgroundColor: activeTheme.palette.surfaceSoft,
                  borderColor: activeTheme.palette.borderSubtle,
                  color: activeTheme.palette.textPrimary,
                }}
              >
                <Lightbulb className="w-4 h-4" />
                <span>힌트 ({hintsUsed})</span>
              </button>
            </div>

            {/* Number Pad 1-9 */}
            <div className="grid grid-cols-9 lg:grid-cols-3 gap-2">
              {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => {
                const left = remainingDigits[num];
                const isDone = left === 0;
                return (
                  <button
                    key={num}
                    type="button"
                    disabled={isPaused || isSolved}
                    onClick={() => handleInputDigit(num)}
                    className="flex flex-col items-center justify-center py-2.5 lg:py-3 rounded-2xl border transition-transform duration-100 active:scale-[0.96] cursor-pointer disabled:opacity-40"
                    style={{
                      backgroundColor: isDone
                        ? activeTheme.palette.surfaceSoft
                        : activeTheme.palette.accentSoft,
                      borderColor: activeTheme.palette.borderSubtle,
                      color: isDone
                        ? activeTheme.palette.textSecondary
                        : activeTheme.palette.textPrimary,
                    }}
                  >
                    <span className="font-mono-nums text-xl sm:text-2xl font-bold leading-none">
                      {num}
                    </span>
                    <span
                      className="font-mono-nums text-[10px] mt-1 leading-none"
                      style={{ color: activeTheme.palette.textSecondary }}
                    >
                      {isDone ? '완료' : `${left}남음`}
                    </span>
                  </button>
                );
              })}
            </div>

            <p
              className="text-[11px] text-center"
              style={{ color: activeTheme.palette.textSecondary }}
            >
              키보드 숫자(1~9), 방향키, N(메모), Z(실행취소), Backspace(지우기) 지원
            </p>
          </div>
        </aside>
      </div>

      {/* Restart Confirmation Modal */}
      {confirmRestart && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40"
          role="dialog"
          aria-modal="true"
          aria-labelledby="restart-modal-title"
        >
          <div
            className="w-full max-w-sm rounded-3xl border p-6 space-y-4 shadow-xl"
            style={{
              backgroundColor: activeTheme.palette.surfaceBg,
              borderColor: activeTheme.palette.borderSubtle,
            }}
          >
            <h3
              id="restart-modal-title"
              className="font-display text-xl"
              style={{ color: activeTheme.palette.textPrimary }}
            >
              처음부터 다시 풀까요?
            </h3>
            <p
              className="text-sm leading-relaxed"
              style={{ color: activeTheme.palette.textSecondary }}
            >
              현재 입력한 숫자와 메모, 경과 시간이 초기화되고 처음 상태로 돌아갑니다.
            </p>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setConfirmRestart(false)}
                className="px-4 py-2 rounded-xl border text-xs font-semibold cursor-pointer"
                style={{
                  backgroundColor: activeTheme.palette.surfaceSoft,
                  borderColor: activeTheme.palette.borderSubtle,
                  color: activeTheme.palette.textPrimary,
                }}
              >
                계속 풀기
              </button>
              <button
                type="button"
                onClick={handleRestartPuzzle}
                className="px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer"
                style={{
                  backgroundColor: activeTheme.palette.accent,
                  color: activeTheme.palette.accentText,
                }}
              >
                처음부터 시작
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Victory Completion Modal */}
      {isSolved && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45"
          role="dialog"
          aria-modal="true"
          aria-labelledby="victory-modal-title"
        >
          <div
            className="w-full max-w-md rounded-3xl border p-6 sm:p-7 space-y-5 shadow-2xl text-center"
            style={{
              backgroundColor: activeTheme.palette.surfaceBg,
              borderColor: activeTheme.palette.borderSubtle,
            }}
          >
            <div className="flex justify-center">
              <ThemeArtwork
                theme={activeTheme}
                className="w-32 h-32 rounded-3xl border"
              />
            </div>

            <div className="space-y-1.5">
              <div
                className="inline-flex items-center gap-1.5 text-xs font-bold"
                style={{ color: activeTheme.palette.accent }}
              >
                <Trophy className="w-4 h-4" />
                <span>
                  LEVEL {level} · GAME {String(gameNumber).padStart(2, '0')} 완성
                  {isNewBest ? ' · 최고 기록 갱신!' : ''}
                </span>
              </div>
              <h2
                id="victory-modal-title"
                className="font-display text-3xl"
                style={{ color: activeTheme.palette.textPrimary }}
              >
                퍼즐을 모두 풀었어요!
              </h2>
              <p
                className="text-sm leading-relaxed"
                style={{ color: activeTheme.palette.textSecondary }}
              >
                “{activeTheme.victoryQuote}”
              </p>
            </div>

            <div
              className="grid grid-cols-3 gap-2 rounded-2xl p-4 border"
              style={{
                backgroundColor: activeTheme.palette.surfaceSoft,
                borderColor: activeTheme.palette.borderSubtle,
              }}
            >
              <div>
                <div
                  className="text-[11px]"
                  style={{ color: activeTheme.palette.textSecondary }}
                >
                  완성 시간
                </div>
                <div
                  className="font-mono-nums text-lg font-bold mt-0.5"
                  style={{ color: activeTheme.palette.accent }}
                >
                  {formatDuration(elapsedSeconds)}
                </div>
              </div>
              <div>
                <div
                  className="text-[11px]"
                  style={{ color: activeTheme.palette.textSecondary }}
                >
                  실수
                </div>
                <div
                  className="font-mono-nums text-lg font-bold mt-0.5"
                  style={{ color: activeTheme.palette.textPrimary }}
                >
                  {mistakes}회
                </div>
              </div>
              <div>
                <div
                  className="text-[11px]"
                  style={{ color: activeTheme.palette.textSecondary }}
                >
                  힌트
                </div>
                <div
                  className="font-mono-nums text-lg font-bold mt-0.5"
                  style={{ color: activeTheme.palette.textPrimary }}
                >
                  {hintsUsed}회
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
              <button
                type="button"
                onClick={onGoToRecords}
                className="flex-1 py-2.5 px-4 rounded-xl border text-xs font-semibold cursor-pointer whitespace-nowrap"
                style={{
                  backgroundColor: activeTheme.palette.surfaceSoft,
                  borderColor: activeTheme.palette.borderSubtle,
                  color: activeTheme.palette.textPrimary,
                }}
              >
                완성 기록 보기
              </button>

              {nextStage ? (
                <button
                  type="button"
                  onClick={() => onSelectStage(nextStage.level, nextStage.gameNumber)}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl text-xs font-semibold cursor-pointer whitespace-nowrap"
                  style={{
                    backgroundColor: activeTheme.palette.accent,
                    color: activeTheme.palette.accentText,
                  }}
                >
                  <span>
                    LEVEL {nextStage.level} · GAME {String(nextStage.gameNumber).padStart(2, '0')} 풀기
                  </span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onGoToStages}
                  className="flex-1 py-2.5 px-4 rounded-xl text-xs font-semibold cursor-pointer whitespace-nowrap"
                  style={{
                    backgroundColor: activeTheme.palette.accent,
                    color: activeTheme.palette.accentText,
                  }}
                >
                  전체 단계 보기
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
