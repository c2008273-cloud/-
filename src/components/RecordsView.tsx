import { useMemo, useState } from 'react';
import { Clock, Play, RotateCcw, Trash2, Trophy } from 'lucide-react';
import { LEVELS_META } from '../data/levels';
import { THEME_MAP } from '../data/themes';
import type { CompletionRecord, CuteTheme } from '../types/sudoku';
import { formatDuration, formatKoreanDate } from '../utils/sudoku';
import { ThemeArtwork } from './ThemeArtwork';

interface RecordsViewProps {
  records: CompletionRecord[];
  activeTheme: CuteTheme;
  onStartStage: (level: number, gameNumber: number) => void;
  onClearRecords: () => void;
}

type SortOrder = 'newest' | 'fastest' | 'level';

export function RecordsView({
  records,
  activeTheme,
  onStartStage,
  onClearRecords,
}: RecordsViewProps) {
  const [filterLevel, setFilterLevel] = useState<number>(0); // 0 = All
  const [sortOrder, setSortOrder] = useState<SortOrder>('newest');
  const [confirmReset, setConfirmReset] = useState(false);

  const stats = useMemo(() => {
    const uniqueStages = new Set<string>();
    const bestByStage = new Map<string, number>();
    const bestByLevel = new Map<number, number>();
    const solvedStagesByLevel = new Map<number, Set<number>>();

    let totalTime = 0;
    let fastestTime: number | null = null;
    let highestLevel = 0;

    for (const r of records) {
      const key = `${r.level}-${r.gameNumber}`;
      uniqueStages.add(key);

      totalTime += r.elapsedSeconds;
      if (fastestTime === null || r.elapsedSeconds < fastestTime) {
        fastestTime = r.elapsedSeconds;
      }
      if (r.level > highestLevel) {
        highestLevel = r.level;
      }

      const prevStageBest = bestByStage.get(key);
      if (prevStageBest === undefined || r.elapsedSeconds < prevStageBest) {
        bestByStage.set(key, r.elapsedSeconds);
      }

      const prevLvlBest = bestByLevel.get(r.level);
      if (prevLvlBest === undefined || r.elapsedSeconds < prevLvlBest) {
        bestByLevel.set(r.level, r.elapsedSeconds);
      }

      if (!solvedStagesByLevel.has(r.level)) {
        solvedStagesByLevel.set(r.level, new Set());
      }
      solvedStagesByLevel.get(r.level)!.add(r.gameNumber);
    }

    const avgSeconds = records.length > 0 ? Math.round(totalTime / records.length) : null;

    return {
      totalCompletions: records.length,
      uniqueStagesCount: uniqueStages.size,
      avgSeconds,
      fastestTime,
      highestLevel,
      bestByLevel,
      solvedStagesByLevel,
    };
  }, [records]);

  const filteredRecords = useMemo(() => {
    const list =
      filterLevel === 0
        ? [...records]
        : records.filter((r) => r.level === filterLevel);

    if (sortOrder === 'newest') {
      list.sort((a, b) => b.completedAt.localeCompare(a.completedAt));
    } else if (sortOrder === 'fastest') {
      list.sort((a, b) => a.elapsedSeconds - b.elapsedSeconds);
    } else {
      list.sort((a, b) =>
        a.level !== b.level
          ? a.level - b.level
          : a.gameNumber - b.gameNumber || a.elapsedSeconds - b.elapsedSeconds,
      );
    }
    return list;
  }, [records, filterLevel, sortOrder]);

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Header */}
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <div
            className="text-xs font-semibold"
            style={{ color: activeTheme.palette.accent }}
          >
            두뇌 활동 타임 트래커
          </div>
          <h1
            className="font-display text-3xl sm:text-4xl"
            style={{ color: activeTheme.palette.textPrimary }}
          >
            완성 시간 기록 메뉴
          </h1>
          <p
            className="text-sm sm:text-base"
            style={{ color: activeTheme.palette.textSecondary }}
          >
            단계별로 퍼즐을 완성한 시간과 최고 기록을 한눈에 확인할 수 있습니다.
          </p>
        </div>

        {records.length > 0 && (
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-semibold cursor-pointer transition-colors"
              style={{
                backgroundColor: activeTheme.palette.surfaceBg,
                borderColor: activeTheme.palette.borderSubtle,
                color: activeTheme.palette.textSecondary,
              }}
            >
              <Trash2 className="w-3.5 h-3.5" />
              기록 초기화
            </button>
          </div>
        )}
      </section>

      {/* Summary 4-Column Metric Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: '완료한 스테이지',
            value: `${stats.uniqueStagesCount} / 100`,
            sub: `총 ${stats.totalCompletions}회 클리어`,
          },
          {
            label: '최단 완성 기록',
            value: stats.fastestTime !== null ? formatDuration(stats.fastestTime) : '--:--',
            sub: '전체 단계 기준',
          },
          {
            label: '평균 완성 시간',
            value: stats.avgSeconds !== null ? formatDuration(stats.avgSeconds) : '--:--',
            sub: '완주 게임 평균',
          },
          {
            label: '최고 달성 난이도',
            value: stats.highestLevel > 0 ? `LEVEL ${stats.highestLevel}` : '도전 전',
            sub: 'LEVEL 1 ~ 10',
          },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-2xl border p-5 space-y-1.5"
            style={{
              backgroundColor: activeTheme.palette.surfaceBg,
              borderColor: activeTheme.palette.borderSubtle,
            }}
          >
            <div
              className="text-xs font-medium"
              style={{ color: activeTheme.palette.textSecondary }}
            >
              {item.label}
            </div>
            <div
              className="font-mono-nums text-2xl sm:text-3xl font-bold"
              style={{ color: activeTheme.palette.textPrimary }}
            >
              {item.value}
            </div>
            <div
              className="text-xs font-mono-nums"
              style={{ color: activeTheme.palette.textSecondary }}
            >
              {item.sub}
            </div>
          </div>
        ))}
      </section>

      {/* Level 1 ~ 10 Progress Matrix */}
      <section
        className="rounded-3xl border p-6 space-y-4"
        style={{
          backgroundColor: activeTheme.palette.surfaceBg,
          borderColor: activeTheme.palette.borderSubtle,
        }}
      >
        <div className="flex items-center justify-between">
          <h2
            className="font-display text-xl"
            style={{ color: activeTheme.palette.textPrimary }}
          >
            단계별 최고 기록 현황
          </h2>
          <span
            className="text-xs font-mono-nums"
            style={{ color: activeTheme.palette.textSecondary }}
          >
            LEVEL 1 ~ 10
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {LEVELS_META.map((lvl) => {
            const solvedSet = stats.solvedStagesByLevel.get(lvl.level);
            const solvedCount = solvedSet ? solvedSet.size : 0;
            const bestSec = stats.bestByLevel.get(lvl.level);
            return (
              <button
                key={lvl.level}
                type="button"
                onClick={() =>
                  setFilterLevel((prev) => (prev === lvl.level ? 0 : lvl.level))
                }
                className="p-3.5 rounded-2xl border text-left transition-colors cursor-pointer"
                style={{
                  backgroundColor:
                    filterLevel === lvl.level
                      ? activeTheme.palette.accentSoft
                      : activeTheme.palette.surfaceSoft,
                  borderColor:
                    filterLevel === lvl.level
                      ? activeTheme.palette.accent
                      : activeTheme.palette.borderSubtle,
                }}
              >
                <div className="flex items-center justify-between">
                  <span
                    className="font-mono-nums text-xs font-bold"
                    style={{ color: activeTheme.palette.accent }}
                  >
                    LEVEL {lvl.level}
                  </span>
                  <span
                    className="font-mono-nums text-xs font-semibold"
                    style={{ color: activeTheme.palette.textSecondary }}
                  >
                    {solvedCount}/10
                  </span>
                </div>
                <div
                  className="text-xs font-semibold mt-1 truncate"
                  style={{ color: activeTheme.palette.textPrimary }}
                >
                  {lvl.title}
                </div>
                <div
                  className="font-mono-nums text-xs mt-2"
                  style={{ color: activeTheme.palette.textSecondary }}
                >
                  최고 {bestSec !== undefined ? formatDuration(bestSec) : '--:--'}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Detailed Completion Table */}
      <section
        className="rounded-3xl border p-6 space-y-5"
        style={{
          backgroundColor: activeTheme.palette.surfaceBg,
          borderColor: activeTheme.palette.borderSubtle,
        }}
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <h2
            className="font-display text-xl"
            style={{ color: activeTheme.palette.textPrimary }}
          >
            상세 완성 시간 기록
          </h2>

          <div className="flex flex-wrap items-center gap-2">
            {/* Level filter select */}
            <label className="sr-only" htmlFor="record-level-filter">
              단계 필터
            </label>
            <select
              id="record-level-filter"
              value={filterLevel}
              onChange={(e) => setFilterLevel(Number(e.target.value))}
              className="px-3 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer"
              style={{
                backgroundColor: activeTheme.palette.surfaceSoft,
                borderColor: activeTheme.palette.borderSubtle,
                color: activeTheme.palette.textPrimary,
              }}
            >
              <option value={0}>전체 단계 (LEVEL 1~10)</option>
              {LEVELS_META.map((lvl) => (
                <option key={lvl.level} value={lvl.level}>
                  LEVEL {lvl.level} · {lvl.title}
                </option>
              ))}
            </select>

            {/* Sort buttons */}
            <div
              className="inline-flex items-center p-1 rounded-xl border"
              style={{
                backgroundColor: activeTheme.palette.surfaceSoft,
                borderColor: activeTheme.palette.borderSubtle,
              }}
            >
              {(
                [
                  { id: 'newest', label: '최신순' },
                  { id: 'fastest', label: '최단 시간순' },
                  { id: 'level', label: '단계순' },
                ] as { id: SortOrder; label: string }[]
              ).map((opt) => {
                const active = sortOrder === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setSortOrder(opt.id)}
                    className="px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap"
                    style={{
                      backgroundColor: active
                        ? activeTheme.palette.surfaceBg
                        : 'transparent',
                      color: active
                        ? activeTheme.palette.accent
                        : activeTheme.palette.textSecondary,
                    }}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {filteredRecords.length === 0 ? (
          <div
            className="rounded-2xl border border-dashed py-12 px-6 text-center space-y-4"
            style={{
              backgroundColor: activeTheme.palette.surfaceSoft,
              borderColor: activeTheme.palette.borderSubtle,
            }}
          >
            <div className="flex justify-center">
              <ThemeArtwork
                theme={activeTheme}
                className="w-24 h-24 rounded-2xl"
              />
            </div>
            <div className="space-y-1">
              <p
                className="font-display text-lg"
                style={{ color: activeTheme.palette.textPrimary }}
              >
                {filterLevel === 0
                  ? '아직 완성한 스도쿠 기록이 없어요'
                  : `LEVEL ${filterLevel} 완성 기록이 아직 없어요`}
              </p>
              <p
                className="text-sm"
                style={{ color: activeTheme.palette.textSecondary }}
              >
                퍼즐을 끝까지 풀면 걸린 시간과 선택한 테마가 이곳에 자동으로 저장됩니다.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onStartStage(filterLevel || 1, 1)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold cursor-pointer"
              style={{
                backgroundColor: activeTheme.palette.accent,
                color: activeTheme.palette.accentText,
              }}
            >
              <Play className="w-4 h-4 fill-current" />
              {filterLevel === 0 ? 'LEVEL 1 시작하기' : `LEVEL ${filterLevel} 시작하기`}
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr
                  className="border-b text-xs font-semibold"
                  style={{
                    borderColor: activeTheme.palette.borderSubtle,
                    color: activeTheme.palette.textSecondary,
                  }}
                >
                  <th className="py-3 pr-4 whitespace-nowrap">단계 / 게임</th>
                  <th className="py-3 px-4 whitespace-nowrap">완성 시간</th>
                  <th className="py-3 px-4 whitespace-nowrap">함께한 테마</th>
                  <th className="py-3 px-4 whitespace-nowrap">실수 · 힌트</th>
                  <th className="py-3 px-4 whitespace-nowrap">완료 일시</th>
                  <th className="py-3 pl-4 text-right whitespace-nowrap">다시 풀기</th>
                </tr>
              </thead>
              <tbody className="divide-y" style={{ borderColor: activeTheme.palette.borderSubtle }}>
                {filteredRecords.map((rec) => {
                  const recTheme = THEME_MAP[rec.themeId] ?? activeTheme;
                  return (
                    <tr
                      key={rec.id}
                      className="text-sm"
                      style={{
                        borderColor: activeTheme.palette.borderSubtle,
                        color: activeTheme.palette.textPrimary,
                      }}
                    >
                      <td className="py-3.5 pr-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <Trophy
                            className="w-4 h-4 shrink-0"
                            style={{ color: activeTheme.palette.accent }}
                          />
                          <span className="font-mono-nums font-bold">
                            LEVEL {rec.level} · GAME {String(rec.gameNumber).padStart(2, '0')}
                          </span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5 font-mono-nums font-bold">
                          <Clock
                            className="w-3.5 h-3.5"
                            style={{ color: activeTheme.palette.textSecondary }}
                          />
                          <span>{formatDuration(rec.elapsedSeconds)}</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <ThemeArtwork
                            theme={recTheme}
                            className="w-7 h-7 rounded-lg shrink-0"
                          />
                          <span className="text-xs font-medium">{recTheme.name}</span>
                        </div>
                      </td>
                      <td
                        className="py-3.5 px-4 whitespace-nowrap font-mono-nums text-xs"
                        style={{ color: activeTheme.palette.textSecondary }}
                      >
                        실수 {rec.mistakes}회 · 힌트 {rec.hintsUsed}회
                      </td>
                      <td
                        className="py-3.5 px-4 whitespace-nowrap text-xs font-mono-nums"
                        style={{ color: activeTheme.palette.textSecondary }}
                      >
                        {formatKoreanDate(rec.completedAt)}
                      </td>
                      <td className="py-3.5 pl-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onStartStage(rec.level, rec.gameNumber)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
                          style={{
                            backgroundColor: activeTheme.palette.accentSoft,
                            color: activeTheme.palette.accent,
                          }}
                        >
                          <RotateCcw className="w-3 h-3" />
                          도전
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Inline Confirmation Modal for Resetting Records */}
      {confirmReset && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-records-title"
        >
          <div
            className="w-full max-w-sm rounded-3xl border p-6 space-y-4 shadow-xl"
            style={{
              backgroundColor: activeTheme.palette.surfaceBg,
              borderColor: activeTheme.palette.borderSubtle,
            }}
          >
            <h3
              id="reset-records-title"
              className="font-display text-xl"
              style={{ color: activeTheme.palette.textPrimary }}
            >
              완성 기록을 모두 삭제할까요?
            </h3>
            <p
              className="text-sm leading-relaxed"
              style={{ color: activeTheme.palette.textSecondary }}
            >
              지금까지 저장된 모든 단계별 클리어 시간 기록이 초기화되며 복구할 수 없습니다.
            </p>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-4 py-2 rounded-xl border text-xs font-semibold cursor-pointer"
                style={{
                  backgroundColor: activeTheme.palette.surfaceSoft,
                  borderColor: activeTheme.palette.borderSubtle,
                  color: activeTheme.palette.textPrimary,
                }}
              >
                취소
              </button>
              <button
                type="button"
                onClick={() => {
                  onClearRecords();
                  setConfirmReset(false);
                }}
                className="px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer bg-rose-600 text-white hover:bg-rose-700"
              >
                모두 삭제
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
