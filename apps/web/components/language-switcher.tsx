'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, useTransition } from 'react';
import Cookies from 'js-cookie';
import { Globe, Check } from 'lucide-react';
import { type Locale, locales, LOCALE_COOKIE } from '@/i18n/config';

const LOCALE_LABELS: Record<Locale, string> = {
  es: 'Español',
  en: 'English',
};

const LOCALE_FLAGS: Record<Locale, string> = {
  es: '🇪🇸',
  en: '🇬🇧',
};

/**
 * Language switcher component (custom dropdown).
 *
 * Native <select> has inconsistent styling across OS — this custom version
 * uses a button + popover for a polished look that matches the brand.
 * On change, sets the NEXT_LOCALE cookie and refreshes the page.
 *
 * Requirements: 29.1, 29.6
 */
export function LanguageSwitcher() {
  const locale = useLocale() as Locale;
  const t = useTranslations('common');
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  // Close popover on outside click
  useEffect(() => {
    if (!open) return;
    const handleClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleClick);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClick);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  function selectLocale(newLocale: Locale) {
    setOpen(false);
    if (newLocale === locale) return;

    Cookies.set(LOCALE_COOKIE, newLocale, {
      path: '/',
      expires: 365,
      sameSite: 'lax',
    });

    startTransition(() => {
      router.refresh();
    });
  }

  return (
    <div ref={ref} className="relative inline-block">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        disabled={isPending}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={t('language')}
        className="inline-flex items-center gap-2 rounded-md border border-border bg-background-card px-3 py-1.5 text-sm font-medium text-foreground transition-colors hover:bg-background-surface hover:border-primary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:opacity-50"
      >
        <Globe className="h-4 w-4 text-foreground-secondary" aria-hidden="true" />
        <span>{LOCALE_LABELS[locale]}</span>
        <svg
          className={`h-3 w-3 text-foreground-secondary transition-transform ${open ? 'rotate-180' : ''}`}
          viewBox="0 0 12 12"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M3 4.5L6 7.5L9 4.5"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>

      {open && (
        <ul
          role="listbox"
          aria-label={t('language')}
          className="absolute right-0 top-full z-50 mt-2 min-w-[10rem] overflow-hidden rounded-md border border-border bg-background-card shadow-lg shadow-black/40"
        >
          {locales.map((loc) => {
            const isActive = loc === locale;
            return (
              <li key={loc} role="option" aria-selected={isActive}>
                <button
                  type="button"
                  onClick={() => selectLocale(loc)}
                  className={`flex w-full items-center justify-between gap-3 px-3 py-2 text-sm transition-colors hover:bg-background-surface focus-visible:outline-none focus-visible:bg-background-surface ${
                    isActive ? 'text-foreground font-medium' : 'text-foreground-secondary'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <span aria-hidden="true">{LOCALE_FLAGS[loc]}</span>
                    <span>{LOCALE_LABELS[loc]}</span>
                  </span>
                  {isActive && <Check className="h-4 w-4 text-primary" aria-hidden="true" />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
