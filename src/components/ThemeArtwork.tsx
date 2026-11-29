import { useState } from 'react';
import { Sparkles } from 'lucide-react';
import type { CuteTheme } from '../types/sudoku';

interface ThemeArtworkProps {
  theme: CuteTheme;
  className?: string;
}

export function ThemeArtwork({ theme, className = '' }: ThemeArtworkProps) {
  const [hasError, setHasError] = useState(false);

  if (hasError) {
    return (
      <div
        className={`flex flex-col items-center justify-center gap-2 p-4 text-center ${className}`}
        style={{
          background: `linear-gradient(135deg, ${theme.palette.surfaceSoft} 0%, ${theme.palette.accentSoft} 100%)`,
          color: theme.palette.textPrimary,
        }}
      >
        <Sparkles className="w-8 h-8" style={{ color: theme.palette.accent }} />
        <span className="font-display text-base">{theme.name}</span>
      </div>
    );
  }

  return (
    <img
      src={theme.imageUrl}
      alt={theme.imageAlt}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={`object-cover ${className}`}
    />
  );
}
