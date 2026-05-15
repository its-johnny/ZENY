'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { useTransition } from 'react';
import Cookies from 'js-cookie';
import { type Locale, locales, LOCALE_COOKIE } from '@/i18n/config';

const LOCALE_LABELS: Record<Locale, string> = {
  es: 'Español',
  en: 'English',
};

/**
 * Language switcher component.
 * Toggles between ES and EN locales using a cookie-based approach.
 * On change, sets the NEXT_LOCALE cookie and refreshes the page
 * to load the new translations.
 *
 * Requirements: 29.1, 29.6
 */
export function LanguageSwitcher() {
  const locale = useLocale() as Locale;
  const t = useTranslations('common');
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function handleChange(event: React.ChangeEvent<HTMLSelectElement>) {
    const newLocale = event.target.value as Locale;
    if (newLocale === locale) return;

    // Set cookie for middleware and next-intl to pick up
    Cookies.set(LOCALE_COOKIE, newLocale, {
      path: '/',
      expires: 365,
      sameSite: 'lax',
    });

    // Refresh the page to load new translations
    startTransition(() => {
      router.refresh();
    });
  }

  return (
    <div className="relative inline-block">
      <label htmlFor="language-switcher" className="sr-only">
        {t('language')}
      </label>
      <select
        id="language-switcher"
        value={locale}
        onChange={handleChange}
        disabled={isPending}
        className="appearance-none rounded-md border border-white/10 bg-[#1A1A2E] px-3 py-1.5 text-sm text-white/90 transition-colors hover:border-white/20 focus:border-purple-500 focus:outline-none focus:ring-1 focus:ring-purple-500 disabled:opacity-50"
        aria-label={t('language')}
      >
        {locales.map((loc) => (
          <option key={loc} value={loc}>
            {LOCALE_LABELS[loc]}
          </option>
        ))}
      </select>
      {/* Dropdown arrow */}
      <span className="pointer-events-none absolute inset-y-0 right-2 flex items-center text-white/60">
        <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
          <path d="M3 4.5L6 7.5L9 4.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
    </div>
  );
}
