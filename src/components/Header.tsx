import type { AppView, CuteTheme } from '../types/sudoku';

interface HeaderProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  onQuickStart: () => void;
  hasActiveProgress: boolean;
  theme: CuteTheme;
}

const NAV_ITEMS: { id: AppView; label: string }[] = [
  { id: 'stages', label: '게임 선택' },
  { id: 'play', label: '지금 플레이' },
  { id: 'records', label: '완성 기록' },
  { id: 'themes', label: '테마 꾸미기' },
];

export function Header({
  activeView,
  onNavigate,
  onQuickStart,
  hasActiveProgress,
  theme,
}: HeaderProps) {
  return (
    <header
      className="w-full border-b transition-colors duration-200"
      style={{
        backgroundColor: theme.palette.surfaceBg,
        borderColor: theme.palette.borderSubtle,
      }}
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 sm:gap-8">
        {/* Zone 1: Single-line brand wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('stages')}
          className="font-display text-2xl tracking-tight whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 rounded"
          style={{ color: theme.palette.textPrimary }}
        >
          포근 스도쿠
        </button>

        {/* Zone 2: Clean single-line text navigation links */}
        <nav
          aria-label="주 메뉴"
          className="hidden md:flex items-center gap-6 text-[15px] font-medium"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className="relative py-2 whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-4 rounded"
                style={{
                  color: isActive ? theme.palette.accent : theme.palette.textSecondary,
                  fontWeight: isActive ? 700 : 500,
                }}
              >
                {item.label}
                {isActive && (
                  <span
                    className="absolute left-0 right-0 bottom-0 h-0.5 rounded-full"
                    style={{ backgroundColor: theme.palette.accent }}
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action button */}
        <div className="shrink-0">
          <button
            type="button"
            onClick={onQuickStart}
            className="px-4 py-2 rounded-xl text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-transform duration-150 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2"
            style={{
              backgroundColor: theme.palette.accent,
              color: theme.palette.accentText,
            }}
          >
            {hasActiveProgress ? '이어서 풀기' : '빠른 시작'}
          </button>
        </div>
      </div>

      {/* Mobile navigation row */}
      <nav
        aria-label="모바일 메뉴"
        className="flex md:hidden items-center justify-around border-t px-2 py-1.5"
        style={{ borderColor: theme.palette.borderSubtle }}
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className="px-2.5 py-2 text-xs font-medium whitespace-nowrap shrink-0 rounded-lg cursor-pointer"
              style={{
                color: isActive ? theme.palette.accent : theme.palette.textSecondary,
                backgroundColor: isActive ? theme.palette.accentSoft : 'transparent',
                fontWeight: isActive ? 700 : 500,
              }}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
