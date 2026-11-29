/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useMemo, useState } from 'react';
import { Header } from './components/Header';
import { PlayView } from './components/PlayView';
import { RecordsView } from './components/RecordsView';
import { StageSelectView } from './components/StageSelectView';
import { ThemesView } from './components/ThemesView';
import { THEME_MAP } from './data/themes';
import type {
  AppView,
  CompletionRecord,
  SavedGameProgress,
  ThemeId,
} from './types/sudoku';
import {
  loadActiveStage,
  loadProgressMap,
  loadRecords,
  loadSelectedTheme,
  loadSoundEnabled,
  saveActiveStage,
  saveProgressMap,
  saveRecords,
  saveSelectedTheme,
  saveSoundEnabled,
} from './utils/storage';

export default function App() {
  const [activeView, setActiveView] = useState<AppView>('stages');
  const [selectedThemeId, setSelectedThemeId] = useState<ThemeId>(() =>
    loadSelectedTheme(),
  );
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() =>
    loadSoundEnabled(),
  );
  const [records, setRecords] = useState<CompletionRecord[]>(() => loadRecords());
  const [progressMap, setProgressMap] = useState<Record<string, SavedGameProgress>>(
    () => loadProgressMap(),
  );

  const initialStage = useMemo(() => loadActiveStage(), []);
  const [selectedLevel, setSelectedLevel] = useState<number>(initialStage.level);
  const [activeStage, setActiveStage] = useState<{
    level: number;
    gameNumber: number;
  }>(initialStage);

  const activeTheme = THEME_MAP[selectedThemeId];

  const handleSelectTheme = useCallback((themeId: ThemeId) => {
    setSelectedThemeId(themeId);
    saveSelectedTheme(themeId);
  }, []);

  const handleApplyThemeAndPlay = useCallback(
    (themeId: ThemeId) => {
      handleSelectTheme(themeId);
      setActiveView('play');
    },
    [handleSelectTheme],
  );

  const handleToggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      saveSoundEnabled(next);
      return next;
    });
  }, []);

  const handleStartStage = useCallback((level: number, gameNumber: number) => {
    setSelectedLevel(level);
    setActiveStage({ level, gameNumber });
    saveActiveStage(level, gameNumber);
    setActiveView('play');
  }, []);

  const handleSaveProgress = useCallback((progress: SavedGameProgress) => {
    const key = `${progress.level}-${progress.gameNumber}`;
    setProgressMap((prev) => {
      const next = { ...prev, [key]: progress };
      saveProgressMap(next);
      return next;
    });
  }, []);

  const handleClearProgress = useCallback((level: number, gameNumber: number) => {
    const key = `${level}-${gameNumber}`;
    setProgressMap((prev) => {
      if (!(key in prev)) return prev;
      const next = { ...prev };
      delete next[key];
      saveProgressMap(next);
      return next;
    });
  }, []);

  const handleCompleteStage = useCallback(
    (recordData: Omit<CompletionRecord, 'id' | 'completedAt'>) => {
      const newRecord: CompletionRecord = {
        ...recordData,
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        completedAt: new Date().toISOString(),
      };
      setRecords((prev) => {
        const next = [newRecord, ...prev];
        saveRecords(next);
        return next;
      });
    },
    [],
  );

  const handleClearRecords = useCallback(() => {
    setRecords([]);
    saveRecords([]);
  }, []);

  const handleQuickStart = useCallback(() => {
    // If there's an active saved stage in progress, resume it; otherwise find next uncompleted stage
    const activeKey = `${activeStage.level}-${activeStage.gameNumber}`;
    if (progressMap[activeKey]) {
      setActiveView('play');
      return;
    }

    const savedKeys = Object.keys(progressMap);
    if (savedKeys.length > 0) {
      const latest = Object.values(progressMap).sort((a, b) =>
        b.updatedAt.localeCompare(a.updatedAt),
      )[0];
      handleStartStage(latest.level, latest.gameNumber);
      return;
    }

    const solvedSet = new Set(records.map((r) => `${r.level}-${r.gameNumber}`));
    for (let lvl = 1; lvl <= 10; lvl++) {
      for (let g = 1; g <= 10; g++) {
        if (!solvedSet.has(`${lvl}-${g}`)) {
          handleStartStage(lvl, g);
          return;
        }
      }
    }

    handleStartStage(activeStage.level, activeStage.gameNumber);
  }, [activeStage, progressMap, records, handleStartStage]);

  const activeStageKey = `${activeStage.level}-${activeStage.gameNumber}`;
  const bestTimeForActiveStage = useMemo(() => {
    let best: number | undefined;
    for (const r of records) {
      if (r.level === activeStage.level && r.gameNumber === activeStage.gameNumber) {
        if (best === undefined || r.elapsedSeconds < best) {
          best = r.elapsedSeconds;
        }
      }
    }
    return best;
  }, [records, activeStage.level, activeStage.gameNumber]);

  const hasAnyProgress = Object.keys(progressMap).length > 0;

  return (
    <div
      className="min-h-screen flex flex-col transition-colors duration-200"
      style={{
        backgroundColor: activeTheme.palette.canvasBg,
        color: activeTheme.palette.textPrimary,
      }}
    >
      <Header
        activeView={activeView}
        onNavigate={setActiveView}
        onQuickStart={handleQuickStart}
        hasActiveProgress={hasAnyProgress}
        theme={activeTheme}
      />

      <div className="flex-1">
        {activeView === 'stages' && (
          <StageSelectView
            selectedLevel={selectedLevel}
            onSelectLevel={setSelectedLevel}
            onStartGame={handleStartStage}
            records={records}
            progressMap={progressMap}
            activeTheme={activeTheme}
            onSelectTheme={handleSelectTheme}
            onOpenThemes={() => setActiveView('themes')}
          />
        )}

        {activeView === 'play' && (
          <PlayView
            key={activeStageKey}
            level={activeStage.level}
            gameNumber={activeStage.gameNumber}
            activeTheme={activeTheme}
            onSelectTheme={handleSelectTheme}
            savedProgress={progressMap[activeStageKey]}
            bestTimeForStage={bestTimeForActiveStage}
            soundEnabled={soundEnabled}
            onToggleSound={handleToggleSound}
            onSaveProgress={handleSaveProgress}
            onClearProgress={handleClearProgress}
            onCompleteStage={handleCompleteStage}
            onSelectStage={handleStartStage}
            onGoToStages={() => setActiveView('stages')}
            onGoToRecords={() => setActiveView('records')}
          />
        )}

        {activeView === 'records' && (
          <RecordsView
            records={records}
            activeTheme={activeTheme}
            onStartStage={handleStartStage}
            onClearRecords={handleClearRecords}
          />
        )}

        {activeView === 'themes' && (
          <ThemesView
            activeTheme={activeTheme}
            onSelectTheme={handleSelectTheme}
            onApplyAndPlay={handleApplyThemeAndPlay}
          />
        )}
      </div>
    </div>
  );
}
