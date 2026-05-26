'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Button } from '@zeny/ui';
import {
  type CookieConsentChoice,
  getCookieConsent,
  setCookieConsent,
} from '@/lib/cookies/consent-storage';

export function CookieConsentBanner() {
  const t = useTranslations('cookieConsent');
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    setVisible(getCookieConsent() === null);
  }, []);

  const save = (choice: CookieConsentChoice) => {
    setCookieConsent(choice);
    setVisible(false);
  };

  if (!visible) {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-labelledby="cookie-consent-title"
      aria-describedby="cookie-consent-description"
      className="fixed inset-x-0 bottom-0 z-[100] p-4 sm:p-6"
    >
      <div className="mx-auto flex max-w-4xl flex-col gap-4 rounded-2xl border border-glass-border bg-background/95 p-5 shadow-2xl backdrop-blur-md sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2 text-sm text-foreground-secondary">
          <h2 id="cookie-consent-title" className="text-base font-semibold text-foreground">
            {t('title')}
          </h2>
          <p id="cookie-consent-description">{t('description')}</p>
          <p>
            <Link
              href="/docs"
              className="font-medium text-primary underline-offset-4 hover:underline"
            >
              {t('learnMore')}
            </Link>
          </p>
        </div>

        <div className="flex w-full shrink-0 flex-col gap-3 sm:w-auto sm:flex-row sm:items-center">
          <Button
            type="button"
            variant="outline"
            size="lg"
            className="min-h-11 w-full cursor-pointer rounded-full border-2 border-glass-border bg-background px-6 text-sm font-semibold text-foreground shadow-sm transition-all duration-200 hover:border-primary/60 hover:bg-primary/10 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 sm:w-auto"
            onClick={() => save('essential-only')}
          >
            {t('essentialOnly')}
          </Button>
          <Button
            type="button"
            size="lg"
            className="min-h-11 w-full cursor-pointer rounded-full border-0 bg-gradient-to-r from-primary via-violet to-magenta px-6 text-sm font-semibold text-white shadow-md transition-all duration-200 hover:brightness-110 hover:shadow-[0_8px_28px_-8px_rgba(192,38,211,0.65)] focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 sm:w-auto"
            onClick={() => save('accepted')}
          >
            {t('acceptAll')}
          </Button>
        </div>
      </div>
    </div>
  );
}
