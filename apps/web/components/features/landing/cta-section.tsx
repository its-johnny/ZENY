'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Button } from '@zeny/ui';
import { LandingPulseButton } from './landing-motion';

export function CtaSection() {
  const t = useTranslations('home');

  return (
    <section
      className="relative px-4 py-24 overflow-hidden"
      aria-labelledby="cta-heading"
    >
      {/* Gradient background */}
      <div className="absolute inset-0 -z-10" aria-hidden="true">
        <div className="absolute inset-0 bg-gradient-to-r from-primary/10 via-violet/10 to-magenta/10" />
        <div className="absolute bottom-0 left-1/3 h-64 w-64 rounded-full bg-primary/10 blur-3xl" />
        <div className="absolute top-0 right-1/3 h-64 w-64 rounded-full bg-violet/10 blur-3xl" />
      </div>

      <div className="mx-auto max-w-3xl text-center space-y-6">
        <h2
          id="cta-heading"
          className="text-3xl font-bold text-foreground sm:text-4xl md:text-5xl"
        >
          {t('ctaTitle')}
        </h2>
        <p className="text-lg text-foreground-secondary">
          {t('ctaSubtitle')}
        </p>
        <LandingPulseButton className="inline-flex justify-center">
          <Button asChild size="lg" className="rounded-full px-10 text-base">
            <Link href="/register">{t('ctaButton')}</Link>
          </Button>
        </LandingPulseButton>
      </div>
    </section>
  );
}
