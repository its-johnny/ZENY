'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Button } from '@zeny/ui';

export default function HomePage() {
  const t = useTranslations('home');
  const tAuth = useTranslations('auth');

  return (
    /* Hero section (43.1) */
    <section
      className="flex min-h-screen flex-col items-center justify-center gap-8 p-8"
      aria-labelledby="hero-heading"
    >
      <div className="text-center">
        <h1 id="hero-heading" className="text-5xl font-bold text-foreground">
          {t('heroTitle')}
        </h1>
        <p className="mt-4 text-xl text-foreground-secondary">
          {t('heroSubtitle')}
        </p>
      </div>
      <nav aria-label={t('getStarted')} className="flex gap-4">
        <Button asChild>
          <Link href="/events">{t('browseEvents')}</Link>
        </Button>
        <Button variant="outline" asChild>
          <Link href="/login">{tAuth('signIn')}</Link>
        </Button>
      </nav>
    </section>
  );
}
