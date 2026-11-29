import { Check } from 'lucide-react';
import { CUTE_THEMES } from '../data/themes';
import type { CuteTheme, ThemeId } from '../types/sudoku';
import { ThemeArtwork } from './ThemeArtwork';

interface ThemesViewProps {
  activeTheme: CuteTheme;
  onSelectTheme: (themeId: ThemeId) => void;
  onApplyAndPlay: (themeId: ThemeId) => void;
}

export function ThemesView({
  activeTheme,
  onSelectTheme,
  onApplyAndPlay,
}: ThemesViewProps) {
  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <section className="space-y-2">
        <div
          className="text-xs font-semibold"
          style={{ color: activeTheme.palette.accent }}
        >
          5가지 포근한 일러스트 테마
        </div>
        <h1
          className="font-display text-3xl sm:text-4xl"
          style={{ color: activeTheme.palette.textPrimary }}
        >
          내가 좋아하는 이미지를 골라 스도쿠에 적용해보세요
        </h1>
        <p
          className="text-sm sm:text-base max-w-2xl leading-relaxed"
          style={{ color: activeTheme.palette.textSecondary }}
        >
          선택한 귀여운 일러스트와 어울리는 부드러운 색감이 스도쿠 보드와 게임 화면 전체에
          자연스럽게 적용됩니다. 눈이 편안한 색상 대비로 오래 풀어도 부담이 없습니다.
        </p>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {CUTE_THEMES.map((themeItem, idx) => {
          const isSelected = themeItem.id === activeTheme.id;
          return (
            <article
              key={themeItem.id}
              className="rounded-3xl border overflow-hidden flex flex-col justify-between transition-all duration-150"
              style={{
                backgroundColor: themeItem.palette.surfaceBg,
                borderColor: isSelected
                  ? themeItem.palette.accent
                  : activeTheme.palette.borderSubtle,
                boxShadow: isSelected
                  ? `0 10px 24px -10px ${themeItem.palette.accent}40`
                  : undefined,
              }}
            >
              <div>
                <div
                  className="aspect-square w-full overflow-hidden border-b"
                  style={{ borderColor: themeItem.palette.borderSubtle }}
                >
                  <ThemeArtwork
                    theme={themeItem}
                    className="w-full h-full transition-transform duration-300 hover:scale-[1.03]"
                  />
                </div>

                <div className="p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="font-mono-nums text-xs font-semibold"
                      style={{ color: themeItem.palette.accent }}
                    >
                      옵션 0{idx + 1} · {themeItem.companionName}
                    </span>
                    {isSelected && (
                      <span
                        className="inline-flex items-center gap-1 text-xs font-bold"
                        style={{ color: themeItem.palette.accent }}
                      >
                        <Check className="w-3.5 h-3.5" />
                        적용 중
                      </span>
                    )}
                  </div>

                  <div>
                    <h2
                      className="font-display text-xl"
                      style={{ color: themeItem.palette.textPrimary }}
                    >
                      {themeItem.name}
                    </h2>
                    <p
                      className="text-xs mt-0.5"
                      style={{ color: themeItem.palette.textSecondary }}
                    >
                      {themeItem.subtitle}
                    </p>
                  </div>

                  <p
                    className="text-sm leading-relaxed"
                    style={{ color: themeItem.palette.textSecondary }}
                  >
                    “{themeItem.cheerQuote}”
                  </p>

                  {/* Color Palette Preview */}
                  <div className="flex items-center gap-2 pt-1">
                    <span
                      className="text-[11px]"
                      style={{ color: themeItem.palette.textSecondary }}
                    >
                      테마 색감
                    </span>
                    <div className="flex items-center gap-1.5">
                      {[
                        themeItem.palette.canvasBg,
                        themeItem.palette.surfaceSoft,
                        themeItem.palette.cellSelected,
                        themeItem.palette.accent,
                      ].map((hex, sIdx) => (
                        <span
                          key={sIdx}
                          className="w-4 h-4 rounded-full border"
                          style={{
                            backgroundColor: hex,
                            borderColor: themeItem.palette.borderSubtle,
                          }}
                          aria-hidden="true"
                        />
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div
                className="px-5 pb-5 pt-2 flex items-center gap-2.5"
              >
                <button
                  type="button"
                  onClick={() => onSelectTheme(themeItem.id)}
                  className="flex-1 py-2.5 px-3 rounded-xl border text-xs font-semibold cursor-pointer transition-colors duration-150 whitespace-nowrap"
                  style={{
                    backgroundColor: isSelected
                      ? themeItem.palette.accentSoft
                      : themeItem.palette.surfaceSoft,
                    borderColor: themeItem.palette.borderSubtle,
                    color: themeItem.palette.textPrimary,
                  }}
                >
                  {isSelected ? '현재 선택됨' : '이미지만 적용'}
                </button>
                <button
                  type="button"
                  onClick={() => onApplyAndPlay(themeItem.id)}
                  className="flex-1 py-2.5 px-3 rounded-xl text-xs font-semibold cursor-pointer transition-transform duration-150 active:scale-[0.98] whitespace-nowrap"
                  style={{
                    backgroundColor: themeItem.palette.accent,
                    color: themeItem.palette.accentText,
                  }}
                >
                  적용하고 풀기
                </button>
              </div>
            </article>
          );
        })}
      </section>
    </main>
  );
}
