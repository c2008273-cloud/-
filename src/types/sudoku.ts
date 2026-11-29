export type ThemeId = 'forest' | 'cloud' | 'strawberry' | 'starry' | 'yuzu';

export type AppView = 'stages' | 'play' | 'records' | 'themes';

export interface CuteTheme {
  id: ThemeId;
  name: string;
  subtitle: string;
  companionName: string;
  imageUrl: string;
  imageAlt: string;
  cheerQuote: string;
  victoryQuote: string;
  palette: {
    canvasBg: string;
    surfaceBg: string;
    surfaceSoft: string;
    borderSubtle: string;
    boardBorder: string;
    accent: string;
    accentHover: string;
    accentText: string;
    accentSoft: string;
    cellSelected: string;
    cellRelated: string;
    cellSameDigit: string;
    textPrimary: string;
    textSecondary: string;
  };
}

export interface LevelMeta {
  level: number;
  title: string;
  subtitle: string;
  targetClues: number;
  description: string;
}

export interface SudokuPuzzleData {
  level: number;
  gameNumber: number;
  initial: number[][]; // 0 = empty
  solution: number[][];
  clueCount: number;
}

export interface CompletionRecord {
  id: string;
  level: number;
  gameNumber: number;
  elapsedSeconds: number;
  mistakes: number;
  hintsUsed: number;
  themeId: ThemeId;
  completedAt: string; // ISO timestamp
}

export interface SavedGameProgress {
  level: number;
  gameNumber: number;
  board: number[][];
  notes: number[][][]; // 9x9 array of sorted candidate numbers
  elapsedSeconds: number;
  mistakes: number;
  hintsUsed: number;
  updatedAt: string;
}

export interface HistorySnapshot {
  board: number[][];
  notes: number[][][];
}
