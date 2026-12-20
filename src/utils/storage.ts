// Theme preference only — pasted client requests are NEVER persisted to localStorage or cookies.
const THEME_KEY = 'briefready_theme';

export type ThemeMode = 'light' | 'dark';

export function getInitialTheme(): ThemeMode {
  try {
    const stored = window.localStorage.getItem(THEME_KEY);
    if (stored === 'light' || stored === 'dark') return stored;
  } catch {
    // Ignore storage errors (private browsing, sandboxed iframe, etc.)
  }
  return 'light';
}

export function persistTheme(theme: ThemeMode): void {
  try {
    window.localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Ignore storage errors
  }
}
