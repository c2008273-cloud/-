import type { CompletionRecord, SavedGameProgress, ThemeId } from '../types/sudoku';

const RECORDS_KEY = 'pogeun_sudoku_records_v1';
const PROGRESS_KEY = 'pogeun_sudoku_progress_v1';
const THEME_KEY = 'pogeun_sudoku_theme_v1';
const SOUND_KEY = 'pogeun_sudoku_sound_v1';
const ACTIVE_STAGE_KEY = 'pogeun_sudoku_active_stage_v1';

const VALID_THEMES: ThemeId[] = ['forest', 'cloud', 'strawberry', 'starry', 'yuzu'];

export function loadRecords(): CompletionRecord[] {
  try {
    const raw = localStorage.getItem(RECORDS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveRecords(records: CompletionRecord[]): void {
  try {
    localStorage.setItem(RECORDS_KEY, JSON.stringify(records));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadProgressMap(): Record<string, SavedGameProgress> {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveProgressMap(map: Record<string, SavedGameProgress>): void {
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadSelectedTheme(): ThemeId {
  try {
    const raw = localStorage.getItem(THEME_KEY) as ThemeId | null;
    if (raw && VALID_THEMES.includes(raw)) {
      return raw;
    }
    return 'forest';
  } catch {
    return 'forest';
  }
}

export function saveSelectedTheme(themeId: ThemeId): void {
  try {
    localStorage.setItem(THEME_KEY, themeId);
  } catch {
    // Ignore
  }
}

export function loadSoundEnabled(): boolean {
  try {
    const raw = localStorage.getItem(SOUND_KEY);
    return raw === null ? true : raw === 'true';
  } catch {
    return true;
  }
}

export function saveSoundEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(SOUND_KEY, String(enabled));
  } catch {
    // Ignore
  }
}

export function loadActiveStage(): { level: number; gameNumber: number } {
  try {
    const raw = localStorage.getItem(ACTIVE_STAGE_KEY);
    if (!raw) return { level: 1, gameNumber: 1 };
    const parsed = JSON.parse(raw);
    const level = Number(parsed?.level);
    const gameNumber = Number(parsed?.gameNumber);
    if (level >= 1 && level <= 10 && gameNumber >= 1 && gameNumber <= 10) {
      return { level, gameNumber };
    }
    return { level: 1, gameNumber: 1 };
  } catch {
    return { level: 1, gameNumber: 1 };
  }
}

export function saveActiveStage(level: number, gameNumber: number): void {
  try {
    localStorage.setItem(ACTIVE_STAGE_KEY, JSON.stringify({ level, gameNumber }));
  } catch {
    // Ignore
  }
}
