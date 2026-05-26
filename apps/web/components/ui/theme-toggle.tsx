'use client';

import { useEffect, useState } from 'react';
import { Moon, Sun, Monitor } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useTheme, type Theme } from '@/lib/theme';

const themeOrder: Theme[] = ['dark', 'light', 'system'];

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const t = useTranslations('profile');

  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  const cycleTheme = () => {
    const currentIndex = themeOrder.indexOf(theme);
    const nextIndex = (currentIndex + 1) % themeOrder.length;
    setTheme(themeOrder[nextIndex]);
  };

  const label =
    theme === 'dark'
      ? t('themeDark')
      : theme === 'light'
        ? t('themeLight')
        : t('themeSystem');

  return (
    <button
      type="button"
      onClick={cycleTheme}
      className="inline-flex items-center justify-center gap-2 rounded-md px-2.5 py-2 text-sm text-foreground-secondary hover:text-foreground hover:bg-background-surface transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
      aria-label={mounted ? `${t('themeLabel')}: ${label}` : t('themeLabel')}
      title={mounted ? label : undefined}
      suppressHydrationWarning
    >
      {!mounted && <Moon className="h-5 w-5 shrink-0" aria-hidden="true" />}
      {mounted && theme === 'dark' && <Moon className="h-5 w-5 shrink-0" aria-hidden="true" />}
      {mounted && theme === 'light' && <Sun className="h-5 w-5 shrink-0" aria-hidden="true" />}
      {mounted && theme === 'system' && <Monitor className="h-5 w-5 shrink-0" aria-hidden="true" />}
      <span className="hidden sm:inline font-medium min-w-[4.5rem] text-left" suppressHydrationWarning>
        {mounted ? label : t('themeLabel')}
      </span>
    </button>
  );
}
