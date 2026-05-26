'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { ArrowRight, Sparkles } from 'lucide-react';
import { Button } from '@zeny/ui';
import { LandingPulseButton } from './landing-motion';
import { AnimatedOrbs } from './animated-orbs';

export function CtaSection() {
  const t = useTranslations('home');

  return (
    <section
      className="relative px-4 py-28 overflow-hidden"
      aria-labelledby="cta-heading"
    >
      <AnimatedOrbs variant="cta" />

      <div className="relative mx-auto max-w-4xl">
        <div className="relative rounded-[2.5rem] liquid-glass gradient-border p-10 sm:p-14 text-center overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-32 left-1/2 -translate-x-1/2 h-72 w-72 rounded-full bg-magenta/30 blur-[120px]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-32 left-1/2 -translate-x-1/2 h-72 w-72 rounded-full bg-primary/30 blur-[120px]"
          />

          <div className="relative z-10 space-y-7">
            <div className="flex justify-center">
              <div className="inline-flex items-center gap-2 rounded-full px-4 py-1.5 glass-panel border border-glass-border text-[11px] font-semibold tracking-widest uppercase text-foreground-secondary">
                <Sparkles className="h-3.5 w-3.5 text-magenta animate-pulse-glow" aria-hidden />
                Lanza tu próximo evento
              </div>
            </div>

            <h2
              id="cta-heading"
              className="text-4xl sm:text-5xl md:text-6xl font-extrabold tracking-tight"
            >
              <span className="bg-gradient-to-r from-foreground via-magenta to-neon-cyan bg-clip-text text-transparent text-shimmer">
                {t('ctaTitle')}
              </span>
            </h2>

            <p className="text-base sm:text-lg text-foreground-secondary max-w-2xl mx-auto leading-relaxed">
              {t('ctaSubtitle')}
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              <LandingPulseButton className="inline-flex justify-center">
                <Button
                  asChild
                  size="lg"
                  className="rounded-full px-10 text-base bg-gradient-to-r from-primary via-violet to-magenta border-0 text-white font-semibold shadow-[0_18px_60px_-16px_rgba(192,38,211,0.7)] hover:shadow-[0_24px_80px_-16px_rgba(192,38,211,0.95)] transition-shadow duration-300 button-sweep"
                >
                  <Link href="/register" className="flex items-center gap-2">
                    <span>{t('ctaButton')}</span>
                    <ArrowRight className="h-4 w-4" aria-hidden />
                  </Link>
                </Button>
              </LandingPulseButton>

              <Button
                asChild
                variant="outline"
                size="lg"
                className="rounded-full px-8 text-base liquid-glass border-glass-border hover:border-neon-violet/60 text-foreground hover:text-foreground"
              >
                <Link href="/events">{t('browseEvents')}</Link>
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
