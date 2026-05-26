'use client';

import { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useTheme } from '@/lib/theme';

export function ThemeToggle() {
  const { theme, setTheme, resolvedTheme } = useTheme();
  const t = useTranslations('profile');

  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  const effective = mounted ? (theme === 'system' ? resolvedTheme : theme) : 'dark';
  const isDark = effective === 'dark';

  const toggle = () => {
    setTheme(isDark ? 'light' : 'dark');
  };

  const label = isDark ? t('themeDark') : t('themeLight');

  return (
    <button
      type="button"
      onClick={toggle}
      role="switch"
      aria-checked={!isDark}
      aria-label={`${t('themeLabel')}: ${label}`}
      title={label}
      suppressHydrationWarning
      className="group relative inline-flex h-9 w-[68px] items-center rounded-full border border-glass-border bg-glass-bg p-1 transition-colors duration-300 hover:border-neon-violet/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neon-violet focus-visible:ring-offset-2 focus-visible:ring-offset-background"
    >
      <span className="sr-only">{label}</span>

      <span
        aria-hidden="true"
        className={`pointer-events-none absolute left-1 top-1 flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br shadow-md transition-all duration-500 ease-out ${
          isDark
            ? 'translate-x-0 from-neon-violet/90 to-neon-magenta/80 shadow-[0_0_12px_rgba(123,47,190,0.5)]'
            : 'translate-x-[30px] from-amber-300 to-yellow-500 shadow-[0_0_12px_rgba(251,191,36,0.5)]'
        }`}
      >
        <Moon
          className={`absolute h-4 w-4 text-foreground transition-all duration-300 ${
            isDark ? 'opacity-100 rotate-0 scale-100' : 'opacity-0 -rotate-90 scale-0'
          }`}
        />
        <Sun
          className={`absolute h-4 w-4 text-foreground transition-all duration-300 ${
            isDark ? 'opacity-0 rotate-90 scale-0' : 'opacity-100 rotate-0 scale-100'
          }`}
        />
      </span>

      <Moon
        aria-hidden="true"
        className={`ml-1 h-3.5 w-3.5 transition-opacity duration-300 ${
          isDark ? 'opacity-0' : 'opacity-50 text-foreground-secondary'
        }`}
      />
      <Sun
        aria-hidden="true"
        className={`ml-auto mr-1 h-3.5 w-3.5 transition-opacity duration-300 ${
          isDark ? 'opacity-50 text-foreground-secondary' : 'opacity-0'
        }`}
      />
    </button>
  );
}
