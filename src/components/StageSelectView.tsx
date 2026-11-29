import { Check, Clock, Play, RotateCw } from 'lucide-react';
import { LEVELS_META, getLevelMeta } from '../data/levels';
import { CUTE_THEMES } from '../data/themes';
import type {
  CompletionRecord,
  CuteTheme,
  SavedGameProgress,
  ThemeId,
} from '../types/sudoku';
import { formatDuration } from '../utils/sudoku';
import { ThemeArtwork } from './ThemeArtwork';

interface StageSelectViewProps {
  selectedLevel: number;
  onSelectLevel: (level: number) => void;
  onStartGame: (level: number, gameNumber: number) => void;
  records: CompletionRecord[];
  progressMap: Record<string, SavedGameProgress>;
  activeTheme: CuteTheme;
  onSelectTheme: (themeId: ThemeId) => void;
  onOpenThemes: () => void;
}

export function StageSelectView({
  selectedLevel,
  onSelectLevel,
  onStartGame,
  records,
  progressMap,
  activeTheme,
  onSelectTheme,
  onOpenThemes,
}: StageSelectViewProps) {
  const levelMeta = getLevelMeta(selectedLevel);

  // Compute best time per stage key "level-game"
  const bestTimeByStage = new Map<string, number>();
  for (const rec of records) {
    const key = `${rec.level}-${rec.gameNumber}`;
    const prev = bestTimeByStage.get(key);
    if (prev === undefined || rec.elapsedSeconds < prev) {
      bestTimeByStage.set(key, rec.elapsedSeconds);
    }
  }

  const totalSolvedStages = bestTimeByStage.size;

  function getLevelSolvedCount(lvl: number): number {
    let count = 0;
    for (let g = 1; g <= 10; g++) {
      if (bestTimeByStage.has(`${lvl}-${g}`)) count++;
    }
    return count;
  }

  const currentLevelSolved = getLevelSolvedCount(selectedLevel);

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Intro & Active Theme Banner */}
      <section
        className="rounded-3xl border p-6 sm:p-8 transition-colors duration-200"
        style={{
          backgroundColor: activeTheme.palette.surfaceBg,
          borderColor: activeTheme.palette.borderSubtle,
        }}
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-7 space-y-4">
            <div
              className="flex items-center gap-2 text-xs font-medium"
              style={{ color: activeTheme.palette.textSecondary }}
            >
              <span>매일 두뇌 트레이닝</span>
              <span aria-hidden="true">·</span>
              <span>총 100개 스테이지</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-nums">{totalSolvedStages} / 100 완료</span>
            </div>

            <h1
              className="font-display text-3xl sm:text-4xl leading-tight"
              style={{
                color: activeTheme.palette.textPrimary,
                textWrap: 'balance',
              }}
            >
              차분하게 집중하는 나만의 귀여운 스도쿠 시간
            </h1>

            <p
              className="text-sm sm:text-base leading-relaxed max-w-xl"
              style={{ color: activeTheme.palette.textSecondary }}
            >
              LEVEL 1 입문부터 LEVEL 10 최고수까지 단계별 10개의 퍼즐을 풀어보세요.
              마음에 드는 귀여운 테마 이미지를 고르면 게임 화면에 바로 적용됩니다.
            </p>

            {/* Quick 5-Theme Selector Strip */}
            <div className="pt-2 space-y-2.5">
              <div className="flex items-center justify-between max-w-md">
                <span
                  className="text-xs font-semibold"
                  style={{ color: activeTheme.palette.textPrimary }}
                >
                  현재 적용 테마: {activeTheme.name}
                </span>
                <button
                  type="button"
                  onClick={onOpenThemes}
                  className="text-xs font-medium underline-offset-4 hover:underline cursor-pointer"
                  style={{ color: activeTheme.palette.accent }}
                >
                  테마 자세히 보기
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                {CUTE_THEMES.map((t) => {
                  const isSelected = t.id === activeTheme.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => onSelectTheme(t.id)}
                      title={`${t.name} 테마 적용`}
                      className="flex items-center gap-2 pr-3 pl-1.5 py-1.5 rounded-2xl border transition-transform duration-150 active:scale-[0.98] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2"
                      style={{
                        backgroundColor: isSelected
                          ? activeTheme.palette.accentSoft
                          : activeTheme.palette.surfaceSoft,
                        borderColor: isSelected
                          ? activeTheme.palette.accent
                          : activeTheme.palette.borderSubtle,
                        color: activeTheme.palette.textPrimary,
                      }}
                    >
                      <ThemeArtwork
                        theme={t}
                        className="w-8 h-8 rounded-xl shrink-0"
                      />
                      <span className="text-xs font-semibold whitespace-nowrap">
                        {t.companionName}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Framed Active Cute Theme Illustration */}
          <div className="lg:col-span-5 flex justify-center lg:justify-end">
            <div
              className="w-full max-w-sm rounded-3xl p-4 border flex items-center gap-4"
              style={{
                backgroundColor: activeTheme.palette.surfaceSoft,
                borderColor: activeTheme.palette.borderSubtle,
              }}
            >
              <ThemeArtwork
                theme={activeTheme}
                className="w-28 h-28 sm:w-32 sm:h-32 rounded-2xl shrink-0"
              />
              <div className="space-y-1.5 min-w-0">
                <div
                  className="text-xs font-semibold"
                  style={{ color: activeTheme.palette.accent }}
                >
                  {activeTheme.subtitle}
                </div>
                <div
                  className="font-display text-xl truncate"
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
          </div>
        </div>
      </section>

      {/* Level 1 ~ 10 Selector */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h2
              className="font-display text-2xl"
              style={{ color: activeTheme.palette.textPrimary }}
            >
              단계 선택 (LEVEL 1 ~ 10)
            </h2>
            <p
              className="text-sm mt-0.5"
              style={{ color: activeTheme.palette.textSecondary }}
            >
              원하는 난이도를 선택한 뒤 10개의 게임 중 하나를 골라 시작하세요.
            </p>
          </div>
          <div
            className="text-xs font-medium font-mono-nums"
            style={{ color: activeTheme.palette.textSecondary }}
          >
            LEVEL {selectedLevel} 진행률 · {currentLevelSolved}/10 완료
          </div>
        </div>

        <div
          role="tablist"
          aria-label="스도쿠 난이도 단계"
          className="grid grid-cols-2 sm:grid-cols-5 lg:grid-cols-10 gap-2"
        >
          {LEVELS_META.map((lvl) => {
            const isSelected = lvl.level === selectedLevel;
            const solved = getLevelSolvedCount(lvl.level);
            return (
              <button
                key={lvl.level}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => onSelectLevel(lvl.level)}
                className="flex flex-col items-start justify-between p-3 rounded-2xl border text-left transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2"
                style={{
                  backgroundColor: isSelected
                    ? activeTheme.palette.accent
                    : activeTheme.palette.surfaceBg,
                  borderColor: isSelected
                    ? activeTheme.palette.accent
                    : activeTheme.palette.borderSubtle,
                  color: isSelected
                    ? activeTheme.palette.accentText
                    : activeTheme.palette.textPrimary,
                }}
              >
                <span className="font-mono-nums text-xs font-bold whitespace-nowrap">
                  LEVEL {lvl.level}
                </span>
                <span className="text-xs font-semibold mt-1 truncate w-full">
                  {lvl.title}
                </span>
                <span
                  className="font-mono-nums text-[11px] mt-1.5 opacity-85"
                  style={{
                    color: isSelected
                      ? activeTheme.palette.accentText
                      : activeTheme.palette.textSecondary,
                  }}
                >
                  {solved}/10
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Selected Level Detail & 10 Games Grid */}
      <section
        className="rounded-3xl border p-6 sm:p-8 space-y-6"
        style={{
          backgroundColor: activeTheme.palette.surfaceBg,
          borderColor: activeTheme.palette.borderSubtle,
        }}
      >
        <div
          className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b"
          style={{ borderColor: activeTheme.palette.borderSubtle }}
        >
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-semibold" style={{ color: activeTheme.palette.accent }}>
              <span className="font-mono-nums">LEVEL {levelMeta.level}</span>
              <span aria-hidden="true">·</span>
              <span>{levelMeta.subtitle}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-nums">기본 힌트 약 {levelMeta.targetClues}개</span>
            </div>
            <h3
              className="font-display text-2xl"
              style={{ color: activeTheme.palette.textPrimary }}
            >
              {levelMeta.title} — 10개 스테이지
            </h3>
            <p
              className="text-sm"
              style={{ color: activeTheme.palette.textSecondary }}
            >
              {levelMeta.description}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
          {Array.from({ length: 10 }, (_, idx) => {
            const gameNumber = idx + 1;
            const stageKey = `${selectedLevel}-${gameNumber}`;
            const bestTime = bestTimeByStage.get(stageKey);
            const saved = progressMap[stageKey];
            const isSolved = bestTime !== undefined;
            const isInProgress = Boolean(saved);

            return (
              <button
                key={stageKey}
                type="button"
                onClick={() => onStartGame(selectedLevel, gameNumber)}
                className="group flex flex-col justify-between p-4 rounded-2xl border text-left transition-transform duration-150 hover:-translate-y-0.5 active:scale-[0.99] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 min-h-[132px]"
                style={{
                  backgroundColor: isSolved
                    ? activeTheme.palette.accentSoft
                    : activeTheme.palette.surfaceSoft,
                  borderColor: isInProgress
                    ? activeTheme.palette.accent
                    : activeTheme.palette.borderSubtle,
                }}
              >
                <div className="flex items-center justify-between w-full">
                  <span
                    className="font-mono-nums text-sm font-bold"
                    style={{ color: activeTheme.palette.textPrimary }}
                  >
                    GAME {String(gameNumber).padStart(2, '0')}
                  </span>
                  {isSolved ? (
                    <span
                      className="inline-flex items-center gap-1 text-xs font-semibold"
                      style={{ color: activeTheme.palette.accent }}
                    >
                      <Check className="w-3.5 h-3.5" />
                      완료
                    </span>
                  ) : isInProgress ? (
                    <span
                      className="inline-flex items-center gap-1 text-xs font-semibold"
                      style={{ color: activeTheme.palette.accent }}
                    >
                      <RotateCw className="w-3.5 h-3.5" />
                      진행 중
                    </span>
                  ) : (
                    <span
                      className="text-xs font-medium"
                      style={{ color: activeTheme.palette.textSecondary }}
                    >
                      미도전
                    </span>
                  )}
                </div>

                <div className="my-2">
                  {isSolved && bestTime !== undefined ? (
                    <div
                      className="flex items-center gap-1.5 text-xs"
                      style={{ color: activeTheme.palette.textSecondary }}
                    >
                      <Clock className="w-3.5 h-3.5" />
                      <span>최고 기록</span>
                      <span
                        className="font-mono-nums font-bold text-sm"
                        style={{ color: activeTheme.palette.textPrimary }}
                      >
                        {formatDuration(bestTime)}
                      </span>
                    </div>
                  ) : isInProgress && saved ? (
                    <div
                      className="flex items-center gap-1.5 text-xs"
                      style={{ color: activeTheme.palette.textSecondary }}
                    >
                      <Clock className="w-3.5 h-3.5" />
                      <span>경과</span>
                      <span
                        className="font-mono-nums font-bold text-sm"
                        style={{ color: activeTheme.palette.textPrimary }}
                      >
                        {formatDuration(saved.elapsedSeconds)}
                      </span>
                    </div>
                  ) : (
                    <div
                      className="text-xs"
                      style={{ color: activeTheme.palette.textSecondary }}
                    >
                      퍼즐 #{gameNumber} 시작하기
                    </div>
                  )}
                </div>

                <div
                  className="inline-flex items-center gap-1.5 text-xs font-semibold pt-1"
                  style={{ color: activeTheme.palette.accent }}
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>{isInProgress ? '이어하기' : isSolved ? '다시 풀기' : '시작하기'}</span>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </main>
  );
}
