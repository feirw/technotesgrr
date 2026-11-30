import React, { useEffect, useState } from 'react';
import { Moon, Sun, SlidersHorizontal } from 'lucide-react';
import Section from '@/components/account/Section';
import { AUTH_STRINGS } from '@/data/authStrings';
import { THEME_EVENT, getPreferredTheme, setTheme, type Theme } from '@/utils/theme';

const A = AUTH_STRINGS.account;
const S = A.preferences;

const OPTIONS: { value: Theme; label: string; icon: typeof Sun }[] = [
  { value: 'light', label: S.light, icon: Sun },
  { value: 'dark', label: S.dark, icon: Moon },
];

const PreferencesSection: React.FC = () => {
  const [theme, setThemeState] = useState<Theme>(() => getPreferredTheme());

  // Το κουμπί του navbar αλλάζει κι αυτό το θέμα: μένουμε συγχρονισμένοι.
  useEffect(() => {
    const onTheme = (event: Event) => setThemeState((event as CustomEvent<Theme>).detail);
    window.addEventListener(THEME_EVENT, onTheme);
    return () => window.removeEventListener(THEME_EVENT, onTheme);
  }, []);

  return (
    <Section
      id="preferences"
      title={A.sections.preferences}
      description={S.description}
      icon={SlidersHorizontal}
    >
      <div>
        <p id="theme-label" className="mb-2 text-sm font-bold text-gray-800 dark:text-gray-100">
          {S.themeLabel}
        </p>
        <div
          role="radiogroup"
          aria-labelledby="theme-label"
          className="grid grid-cols-2 gap-3 sm:max-w-sm"
        >
          {OPTIONS.map(({ value, label, icon: Icon }) => {
            const selected = theme === value;
            return (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => setThemeState(setTheme(value))}
                className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl border-2 px-4 py-3 font-extrabold transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f07f97] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#3a2658] ${
                  selected
                    ? 'border-[#e06d88] bg-coral-wash text-[#c2506b] dark:bg-white/10 dark:text-coral-light'
                    : 'border-gray-200 bg-white text-gray-800 hover:border-[#f07f97]/60 dark:border-white/15 dark:bg-transparent dark:text-gray-100'
                }`}
              >
                <Icon className="h-5 w-5" aria-hidden />
                {label}
              </button>
            );
          })}
        </div>
      </div>
    </Section>
  );
};

export default PreferencesSection;
