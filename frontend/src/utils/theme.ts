const THEME_KEY = 'theme';

export type Theme = 'light' | 'dark';

export function getPreferredTheme(): Theme {
  const stored = localStorage.getItem(THEME_KEY) as Theme | null;
  if (stored === 'light' || stored === 'dark') return stored;
  // First visit defaults to light theme for predictable UX.
  return 'light';
}

export function applyTheme(theme: Theme) {
  const root = document.documentElement;
  if (theme === 'dark') {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
}

export function initTheme() {
  try {
    const t = getPreferredTheme();
    applyTheme(t);
  } catch {
    // no-op
  }
}

export function toggleTheme(): Theme {
  const current = getPreferredTheme();
  const next: Theme = current === 'dark' ? 'light' : 'dark';
  localStorage.setItem(THEME_KEY, next);
  applyTheme(next);
  return next;
}

export const THEME_EVENT = 'technotes:theme';

/** Ορίζει ρητά το θέμα και ενημερώνει όσα components το ακούν (π.χ. το κουμπί του navbar). */
export function setTheme(theme: Theme): Theme {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // storage unavailable
  }
  applyTheme(theme);
  window.dispatchEvent(new CustomEvent<Theme>(THEME_EVENT, { detail: theme }));
  return theme;
}
