import { BookOpen, FlaskConical, Lock, Moon, Sun } from 'lucide-react';
import type { ThemeMode } from '../utils/storage';

interface HeaderProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  onGoHome: () => void;
  onOpenSamples: () => void;
  onOpenInfo: (tab?: 'pillars' | 'architecture' | 'integrity' | 'team') => void;
  hasActiveAnalysis: boolean;
}

export function Header({
  theme,
  onToggleTheme,
  onGoHome,
  onOpenSamples,
  onOpenInfo,
  hasActiveAnalysis,
}: HeaderProps) {
  return (
    <header
      className="sticky top-0 z-30 border-b backdrop-blur-md"
      style={{
        backgroundColor: 'color-mix(in srgb, var(--bg) 88%, transparent)',
        borderColor: 'var(--border)',
      }}
    >
      <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onGoHome}
            className="focus-ring flex items-center gap-2.5 rounded-lg text-left"
            title={hasActiveAnalysis ? 'Return to input' : 'BriefReady home'}
          >
            <svg
              width="26"
              height="26"
              viewBox="0 0 32 32"
              fill="none"
              aria-hidden="true"
              className="shrink-0"
            >
              <rect width="32" height="32" rx="8" fill="var(--ink)" />
              <path
                d="M9 9.5H19.5M9 15.5H23M9 21.5H15.5"
                stroke="var(--bg)"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
              <circle cx="22.5" cy="21.5" r="3" fill="#2F9E66" />
            </svg>
            <span className="font-serif-editorial text-xl font-semibold tracking-tight">
              BriefReady
            </span>
          </button>

          <span
            className="hidden items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium md:inline-flex"
            style={{
              backgroundColor: 'var(--surface)',
              borderColor: 'var(--border)',
              color: 'var(--ink-secondary)',
            }}
          >
            <Lock className="h-3 w-3" style={{ color: 'var(--confirmed-fg)' }} />
            <span>Local rules · No AI</span>
          </span>
        </div>

        <nav aria-label="Primary actions" className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={onOpenSamples}
            aria-label="Open 15 synthetic test samples"
            title="Test samples"
            className="focus-ring inline-flex h-8 items-center gap-1.5 rounded-lg border px-2 text-xs font-medium transition-colors sm:h-9 sm:px-3 sm:text-sm"
            style={{
              backgroundColor: 'var(--surface)',
              borderColor: 'var(--border)',
              color: 'var(--ink)',
            }}
          >
            <FlaskConical className="h-4 w-4 shrink-0" style={{ color: 'var(--ink-muted)' }} />
            <span className="hidden sm:inline">Test samples</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenInfo('pillars')}
            aria-label="How it works and disclosures"
            title="How it works"
            className="focus-ring inline-flex h-8 items-center gap-1.5 rounded-lg border px-2 text-xs font-medium transition-colors sm:h-9 sm:px-3 sm:text-sm"
            style={{
              backgroundColor: 'var(--surface)',
              borderColor: 'var(--border)',
              color: 'var(--ink)',
            }}
          >
            <BookOpen className="h-4 w-4 shrink-0" style={{ color: 'var(--ink-muted)' }} />
            <span className="hidden sm:inline">How it works</span>
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            className="focus-ring inline-flex h-8 w-8 items-center justify-center rounded-lg border transition-colors sm:h-9 sm:w-9"
            style={{
              backgroundColor: 'var(--surface)',
              borderColor: 'var(--border)',
              color: 'var(--ink)',
            }}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </nav>
      </div>
    </header>
  );
}
