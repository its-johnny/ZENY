'use client';

import { useRouter } from 'next/navigation';
import { useState, useSyncExternalStore } from 'react';
import { useTranslations } from 'next-intl';
import { Search, Sparkles, ArrowRight, Ticket, Users, Globe2 } from 'lucide-react';
import { motion, type Variants } from 'framer-motion';
import { Button, Input } from '@zeny/ui';
import Link from 'next/link';
import { AnimatedOrbs } from './animated-orbs';

function subscribeToReducedMotion(onStoreChange: () => void) {
  const media = window.matchMedia('(prefers-reduced-motion: reduce)');
  media.addEventListener('change', onStoreChange);
  return () => media.removeEventListener('change', onStoreChange);
}

function getReducedMotionSnapshot() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function getReducedMotionServerSnapshot() {
  return false;
}

function useReducedMotion() {
  return useSyncExternalStore(
    subscribeToReducedMotion,
    getReducedMotionSnapshot,
    getReducedMotionServerSnapshot,
  );
}

const containerVariants: Variants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.08, delayChildren: 0.1 } },
};

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 24, filter: 'blur(8px)' },
  visible: {
    opacity: 1,
    y: 0,
    filter: 'blur(0px)',
    transition: { duration: 0.7, ease: [0.16, 1, 0.3, 1] },
  },
};

const wordVariants: Variants = {
  hidden: { opacity: 0, y: 40, filter: 'blur(10px)' },
  visible: {
    opacity: 1,
    y: 0,
    filter: 'blur(0px)',
    transition: { duration: 0.9, ease: [0.16, 1, 0.3, 1] },
  },
};

export function HeroSection() {
  const t = useTranslations('home');
  const tAuth = useTranslations('auth');
  const router = useRouter();
  const reducedMotion = useReducedMotion();
  const [searchQuery, setSearchQuery] = useState('');

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/events?search=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  const titleWords = t('heroTitle').split(' ');

  const stats = [
    { icon: Ticket, value: '+50k', label: 'entradas emitidas' },
    { icon: Users, value: '+200', label: 'productoras' },
    { icon: Globe2, value: '24/7', label: 'soporte global' },
  ];

  const MotionWrapper = reducedMotion ? 'div' : motion.div;
  const motionProps = reducedMotion
    ? {}
    : { initial: 'hidden', animate: 'visible', variants: containerVariants };

  return (
    <section
      className="relative flex min-h-[92vh] flex-col items-center justify-center px-4 py-24 overflow-hidden"
      aria-labelledby="hero-heading"
    >
      <AnimatedOrbs variant="hero" />

      <MotionWrapper
        className="relative mx-auto max-w-5xl text-center space-y-10"
        {...motionProps}
      >
        {/* Live badge */}
        {reducedMotion ? (
          <div className="flex justify-center">
            <LiveBadge label="Plataforma en vivo · Fraud-resistant" />
          </div>
        ) : (
          <motion.div className="flex justify-center" variants={itemVariants}>
            <LiveBadge label="Plataforma en vivo · Fraud-resistant" />
          </motion.div>
        )}

        {/* Logo chip */}
        {reducedMotion ? (
          <div className="flex justify-center">
            <LogoChip />
          </div>
        ) : (
          <motion.div className="flex justify-center" variants={itemVariants}>
            <LogoChip />
          </motion.div>
        )}

        {/* Title with per-word reveal */}
        <div className="space-y-5">
          <h1
            id="hero-heading"
            className="text-6xl font-extrabold tracking-tight sm:text-7xl md:text-8xl"
          >
            {reducedMotion ? (
              <span className="bg-gradient-to-r from-primary via-violet to-magenta bg-clip-text text-transparent">
                {t('heroTitle')}
              </span>
            ) : (
              <span className="inline-block bg-gradient-to-r from-primary via-magenta to-neon-cyan bg-clip-text text-transparent text-shimmer">
                {titleWords.map((word, index) => (
                  <motion.span
                    key={`${word}-${index}`}
                    variants={wordVariants}
                    className="inline-block mr-3 last:mr-0"
                  >
                    {word}
                  </motion.span>
                ))}
              </span>
            )}
          </h1>

          {reducedMotion ? (
            <p className="text-xl text-foreground-secondary sm:text-2xl md:text-3xl font-light">
              {t('heroSubtitle')}
            </p>
          ) : (
            <motion.p
              variants={itemVariants}
              className="text-xl text-foreground-secondary sm:text-2xl md:text-3xl font-light"
            >
              {t('heroSubtitle')}
            </motion.p>
          )}

          {reducedMotion ? (
            <p className="text-base text-foreground-secondary/80 max-w-2xl mx-auto">
              {t('heroDescription')}
            </p>
          ) : (
            <motion.p
              variants={itemVariants}
              className="text-base text-foreground-secondary/80 max-w-2xl mx-auto"
            >
              {t('heroDescription')}
            </motion.p>
          )}
        </div>

        {/* Search bar with liquid glass effect */}
        {reducedMotion ? (
          <form
            onSubmit={handleSearch}
            className="mx-auto max-w-2xl"
            role="search"
            aria-label={t('searchPlaceholder')}
          >
            <SearchField
              value={searchQuery}
              onChange={setSearchQuery}
              placeholder={t('searchPlaceholder')}
            />
          </form>
        ) : (
          <motion.form
            variants={itemVariants}
            onSubmit={handleSearch}
            className="mx-auto max-w-2xl"
            role="search"
            aria-label={t('searchPlaceholder')}
          >
            <SearchField
              value={searchQuery}
              onChange={setSearchQuery}
              placeholder={t('searchPlaceholder')}
            />
          </motion.form>
        )}

        {/* CTA buttons */}
        {reducedMotion ? (
          <nav
            aria-label={t('getStarted')}
            className="flex flex-wrap items-center justify-center gap-4"
          >
            <HeroPrimaryCta label={t('browseEvents')} />
            <HeroSecondaryCta label={tAuth('signIn')} />
          </nav>
        ) : (
          <motion.nav
            variants={itemVariants}
            aria-label={t('getStarted')}
            className="flex flex-wrap items-center justify-center gap-4"
          >
            <HeroPrimaryCta label={t('browseEvents')} />
            <HeroSecondaryCta label={tAuth('signIn')} />
          </motion.nav>
        )}

        {/* Stats strip */}
        {reducedMotion ? (
          <div className="pt-6">
            <StatsStrip stats={stats} />
          </div>
        ) : (
          <motion.div variants={itemVariants} className="pt-6">
            <StatsStrip stats={stats} />
          </motion.div>
        )}
      </MotionWrapper>
    </section>
  );
}

function LiveBadge({ label }: { label: string }) {
  return (
    <div className="inline-flex items-center gap-2.5 rounded-full px-4 py-1.5 glass-panel border border-glass-border text-xs font-semibold tracking-wider uppercase text-foreground-secondary">
      <span className="relative flex h-2 w-2">
        <span className="absolute inset-0 rounded-full bg-success animate-pulse-glow" />
        <span className="relative inline-flex h-2 w-2 rounded-full bg-success" />
      </span>
      <Sparkles className="h-3.5 w-3.5 text-neon-cyan" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}

function LogoChip() {
  return (
    <div className="relative animate-float-y">
      <div
        aria-hidden="true"
        className="absolute -inset-3 rounded-3xl bg-gradient-to-br from-primary/50 via-magenta/40 to-neon-cyan/40 blur-2xl opacity-70"
      />
      <div className="relative h-20 w-20 overflow-hidden rounded-3xl liquid-glass gradient-border flex items-center justify-center">
        <img src="/zenylogo.png" alt="ZENY" className="relative z-10 h-12 w-12 object-contain" />
      </div>
    </div>
  );
}

function SearchField({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
}) {
  return (
    <div className="relative group">
      <div
        aria-hidden="true"
        className="absolute -inset-0.5 rounded-full bg-gradient-to-r from-primary/40 via-magenta/40 to-neon-cyan/40 opacity-60 blur-md transition-opacity duration-500 group-focus-within:opacity-100 group-hover:opacity-90"
      />
      <div className="relative liquid-glass rounded-full">
        <Search
          className="absolute left-5 top-1/2 -translate-y-1/2 h-5 w-5 text-foreground-secondary z-10"
          aria-hidden="true"
        />
        <Input
          type="search"
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="h-16 pl-14 pr-32 text-base bg-transparent border-0 rounded-full placeholder:text-foreground-secondary/60 focus-visible:ring-0 relative z-10"
          aria-label={placeholder}
        />
        <Button
          type="submit"
          size="sm"
          className="absolute right-2 top-1/2 -translate-y-1/2 z-10 rounded-full px-5 h-12 bg-gradient-to-r from-primary to-magenta text-white font-semibold border-0 hover:shadow-[0_0_30px_rgba(192,38,211,0.45)] transition-shadow duration-300"
        >
          <span className="hidden sm:inline">Buscar</span>
          <ArrowRight className="h-4 w-4 sm:ml-1.5" aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
}

function HeroPrimaryCta({ label }: { label: string }) {
  return (
    <Button
      asChild
      size="lg"
      className="rounded-full px-8 text-base bg-gradient-to-r from-primary via-violet to-magenta border-0 text-white font-semibold shadow-[0_10px_40px_-12px_rgba(123,47,190,0.6)] hover:shadow-[0_18px_60px_-12px_rgba(192,38,211,0.7)] transition-shadow duration-300 button-sweep"
    >
      <Link href="/events" className="flex items-center gap-2">
        <span>{label}</span>
        <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </Link>
    </Button>
  );
}

function HeroSecondaryCta({ label }: { label: string }) {
  return (
    <Button
      asChild
      variant="outline"
      size="lg"
      className="rounded-full px-8 text-base liquid-glass border-glass-border hover:border-neon-violet/60 text-foreground hover:text-foreground transition-colors duration-300"
    >
      <Link href="/login">{label}</Link>
    </Button>
  );
}

function StatsStrip({
  stats,
}: {
  stats: Array<{ icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>; value: string; label: string }>;
}) {
  return (
    <ul className="grid grid-cols-3 gap-3 sm:gap-6 max-w-2xl mx-auto list-none">
      {stats.map(({ icon: Icon, value, label }) => (
        <li key={label}>
          <div className="liquid-glass rounded-2xl px-3 py-4 sm:px-5 sm:py-5 flex flex-col items-center gap-1.5 sm:gap-2">
            <Icon className="h-4 w-4 sm:h-5 sm:w-5 text-neon-cyan" aria-hidden />
            <div className="text-xl sm:text-2xl font-bold text-foreground tracking-tight">
              {value}
            </div>
            <div className="text-[10px] sm:text-xs uppercase tracking-wider text-foreground-secondary/80 text-center">
              {label}
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}
