import { getLevelMeta } from '../data/levels';
import type { SudokuPuzzleData } from '../types/sudoku';

const PUZZLE_CACHE = new Map<string, SudokuPuzzleData>();

function createSeededRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleArray<T>(items: T[], rng: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function generateSolvedBoard(rng: () => number): number[][] {
  const digits = shuffleArray([1, 2, 3, 4, 5, 6, 7, 8, 9], rng);

  const bandOrder = shuffleArray([0, 1, 2], rng);
  const stackOrder = shuffleArray([0, 1, 2], rng);

  const rows: number[] = [];
  for (const b of bandOrder) {
    const inner = shuffleArray([0, 1, 2], rng);
    for (const r of inner) {
      rows.push(b * 3 + r);
    }
  }

  const cols: number[] = [];
  for (const s of stackOrder) {
    const inner = shuffleArray([0, 1, 2], rng);
    for (const c of inner) {
      cols.push(s * 3 + c);
    }
  }

  const transpose = rng() < 0.5;
  const board: number[][] = Array.from({ length: 9 }, () => Array(9).fill(0));

  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      const br = rows[r];
      const bc = cols[c];
      const baseIdx = (br * 3 + Math.floor(br / 3) + bc) % 9;
      const val = digits[baseIdx];
      if (transpose) {
        board[c][r] = val;
      } else {
        board[r][c] = val;
      }
    }
  }

  return board;
}

const ALL_MASK = 0x1ff; // 9 bits: 1..9

function countBits(n: number): number {
  let count = 0;
  let v = n;
  while (v > 0) {
    v &= v - 1;
    count++;
  }
  return count;
}

function countSolutions(board: number[][], limit = 2): number {
  const rowMask = new Int32Array(9);
  const colMask = new Int32Array(9);
  const boxMask = new Int32Array(9);
  const empties: number[] = [];

  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      const val = board[r][c];
      if (val === 0) {
        empties.push(r * 9 + c);
      } else {
        const bit = 1 << (val - 1);
        const b = Math.floor(r / 3) * 3 + Math.floor(c / 3);
        if ((rowMask[r] & bit) || (colMask[c] & bit) || (boxMask[b] & bit)) {
          return 0;
        }
        rowMask[r] |= bit;
        colMask[c] |= bit;
        boxMask[b] |= bit;
      }
    }
  }

  let found = 0;

  function search(remaining: number[]): void {
    if (found >= limit) return;
    if (remaining.length === 0) {
      found++;
      return;
    }

    // MRV heuristic: choose cell with fewest valid candidates
    let bestIdx = -1;
    let bestCandidates = 0;
    let bestCount = 10;

    for (let i = 0; i < remaining.length; i++) {
      const pos = remaining[i];
      const r = Math.floor(pos / 9);
      const c = pos % 9;
      const b = Math.floor(r / 3) * 3 + Math.floor(c / 3);
      const used = rowMask[r] | colMask[c] | boxMask[b];
      const cand = ALL_MASK & ~used;
      const cnt = countBits(cand);
      if (cnt === 0) return;
      if (cnt < bestCount) {
        bestCount = cnt;
        bestIdx = i;
        bestCandidates = cand;
        if (cnt === 1) break;
      }
    }

    const pos = remaining[bestIdx];
    const r = Math.floor(pos / 9);
    const c = pos % 9;
    const b = Math.floor(r / 3) * 3 + Math.floor(c / 3);

    const nextRemaining = remaining.filter((_, idx) => idx !== bestIdx);

    let cand = bestCandidates;
    while (cand > 0) {
      const bit = cand & -cand;
      cand ^= bit;

      rowMask[r] |= bit;
      colMask[c] |= bit;
      boxMask[b] |= bit;

      search(nextRemaining);

      rowMask[r] &= ~bit;
      colMask[c] &= ~bit;
      boxMask[b] &= ~bit;

      if (found >= limit) return;
    }
  }

  search(empties);
  return found;
}

export function getPuzzleForStage(level: number, gameNumber: number): SudokuPuzzleData {
  const safeLevel = Math.min(10, Math.max(1, level));
  const safeGame = Math.min(10, Math.max(1, gameNumber));
  const cacheKey = `${safeLevel}-${safeGame}`;

  const cached = PUZZLE_CACHE.get(cacheKey);
  if (cached) {
    return cached;
  }

  const levelMeta = getLevelMeta(safeLevel);
  const seed = (safeLevel * 7919 + safeGame * 104729 + 20261129) >>> 0;
  const rng = createSeededRng(seed);

  const solution = generateSolvedBoard(rng);
  const initial = solution.map((row) => [...row]);

  const positions = shuffleArray(
    Array.from({ length: 81 }, (_, i) => i),
    rng,
  );

  let clueCount = 81;
  const targetClues = levelMeta.targetClues;

  for (const pos of positions) {
    if (clueCount <= targetClues) break;
    const r = Math.floor(pos / 9);
    const c = pos % 9;
    const backup = initial[r][c];
    initial[r][c] = 0;

    if (countSolutions(initial, 2) === 1) {
      clueCount--;
    } else {
      initial[r][c] = backup;
    }
  }

  const puzzleData: SudokuPuzzleData = {
    level: safeLevel,
    gameNumber: safeGame,
    initial,
    solution,
    clueCount,
  };

  PUZZLE_CACHE.set(cacheKey, puzzleData);
  return puzzleData;
}

export function cloneBoard(board: number[][]): number[][] {
  return board.map((row) => [...row]);
}

export function createEmptyNotes(): number[][][] {
  return Array.from({ length: 9 }, () => Array.from({ length: 9 }, () => []));
}

export function cloneNotes(notes: number[][][]): number[][][] {
  return notes.map((row) => row.map((cell) => [...cell]));
}

export function hasConflict(board: number[][], row: number, col: number): boolean {
  const val = board[row][col];
  if (val === 0) return false;

  for (let i = 0; i < 9; i++) {
    if (i !== col && board[row][i] === val) return true;
    if (i !== row && board[i][col] === val) return true;
  }

  const br = Math.floor(row / 3) * 3;
  const bc = Math.floor(col / 3) * 3;
  for (let r = br; r < br + 3; r++) {
    for (let c = bc; c < bc + 3; c++) {
      if ((r !== row || c !== col) && board[r][c] === val) {
        return true;
      }
    }
  }

  return false;
}

export function isBoardSolved(board: number[][], solution: number[][]): boolean {
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      if (board[r][c] !== solution[r][c]) {
        return false;
      }
    }
  }
  return true;
}

export function countRemainingDigits(board: number[][]): Record<number, number> {
  const counts: Record<number, number> = {
    1: 9,
    2: 9,
    3: 9,
    4: 9,
    5: 9,
    6: 9,
    7: 9,
    8: 9,
    9: 9,
  };

  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      const v = board[r][c];
      if (v >= 1 && v <= 9) {
        counts[v] = Math.max(0, counts[v] - 1);
      }
    }
  }

  return counts;
}

export function formatDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;

  const mm = String(mins).padStart(2, '0');
  const ss = String(secs).padStart(2, '0');
  if (hrs > 0) {
    return `${hrs}:${mm}:${ss}`;
  }
  return `${mm}:${ss}`;
}

export function formatKoreanDate(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return new Intl.DateTimeFormat('ko-KR', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}
