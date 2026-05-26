'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Search, ArrowRight, Ticket, Users, Globe2 } from 'lucide-react';
import { motion, type Variants } from 'framer-motion';
import { Button, Input } from '@zeny/ui';
import Link from 'next/link';
import { usePrefersReducedMotion } from '@/lib/hooks/use-prefers-reduced-motion';
import { AnimatedOrbs } from './animated-orbs';
import { HeroAnimatedTitle } from './hero-animated-title';
import { HeroTicketField } from './hero-ticket-field';

const containerVariants: Variants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.08, delayChildren: 0.2 } },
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

export function HeroSection() {
  const t = useTranslations('home');
  const tAuth = useTranslations('auth');
  const router = useRouter();
  const reducedMotion = usePrefersReducedMotion();
  const [searchQuery, setSearchQuery] = useState('');

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/events?search=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  const stats = [
    { icon: Ticket, value: '+50k', label: t('statTicketsIssued') },
    { icon: Users, value: '+200', label: t('statProducers') },
    { icon: Globe2, value: '24/7', label: t('statGlobalSupport') },
  ];

  const MotionWrapper = reducedMotion ? 'div' : motion.div;
  const motionProps = reducedMotion
    ? {}
    : { initial: 'hidden', animate: 'visible', variants: containerVariants };

  return (
    <section
      className="relative flex min-h-[92vh] flex-col items-center justify-center overflow-hidden px-4 py-24"
      aria-labelledby="hero-heading"
    >
      <AnimatedOrbs variant="hero" />

      <div className="pointer-events-none absolute inset-0 z-0">
        <HeroTicketField />
      </div>

      <MotionWrapper
        className="relative z-10 mx-auto w-full max-w-5xl text-center space-y-8"
        {...motionProps}
      >
        <div className="relative isolate flex flex-col items-center gap-6">
          {reducedMotion ? (
            <LogoChip />
          ) : (
            <motion.div variants={itemVariants}>
              <LogoChip />
            </motion.div>
          )}

          <h1
            id="hero-heading"
            className="relative z-10 text-6xl font-extrabold tracking-tight sm:text-7xl md:text-8xl leading-none"
          >
            <HeroAnimatedTitle title={t('heroTitle')} />
          </h1>
        </div>

        <div className="relative z-10 space-y-5">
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

        {reducedMotion ? (
          <form
            onSubmit={handleSearch}
            className="relative z-10 mx-auto max-w-2xl"
            role="search"
            aria-label={t('searchPlaceholder')}
          >
            <SearchField
              value={searchQuery}
              onChange={setSearchQuery}
              placeholder={t('searchPlaceholder')}
              submitLabel={t('searchSubmit')}
            />
          </form>
        ) : (
          <motion.form
            variants={itemVariants}
            onSubmit={handleSearch}
            className="relative z-10 mx-auto max-w-2xl"
            role="search"
            aria-label={t('searchPlaceholder')}
          >
            <SearchField
              value={searchQuery}
              onChange={setSearchQuery}
              placeholder={t('searchPlaceholder')}
              submitLabel={t('searchSubmit')}
            />
          </motion.form>
        )}

        {reducedMotion ? (
          <nav
            aria-label={t('getStarted')}
            className="relative z-10 flex flex-wrap items-center justify-center gap-4"
          >
            <HeroPrimaryCta label={t('browseEvents')} />
            <HeroSecondaryCta label={tAuth('signIn')} />
          </nav>
        ) : (
          <motion.nav
            variants={itemVariants}
            aria-label={t('getStarted')}
            className="relative z-10 flex flex-wrap items-center justify-center gap-4"
          >
            <HeroPrimaryCta label={t('browseEvents')} />
            <HeroSecondaryCta label={tAuth('signIn')} />
          </motion.nav>
        )}

        {reducedMotion ? (
          <div className="relative z-10 pt-4">
            <StatsStrip stats={stats} />
          </div>
        ) : (
          <motion.div variants={itemVariants} className="relative z-10 pt-4">
            <StatsStrip stats={stats} />
          </motion.div>
        )}
      </MotionWrapper>
    </section>
  );
}

function LogoChip() {
  const reducedMotion = usePrefersReducedMotion();
  const Wrapper = reducedMotion ? 'div' : motion.div;
  const motionProps = reducedMotion
    ? { className: 'relative' }
    : {
        className: 'relative',
        animate: { y: [0, -8, 0] },
        transition: { duration: 4.5, repeat: Infinity, ease: 'easeInOut' as const },
      };

  return (
    <Wrapper {...motionProps}>
      <div
        aria-hidden="true"
        className="absolute -inset-5 rounded-3xl bg-gradient-to-br from-primary/50 via-magenta/40 to-neon-cyan/40 blur-2xl opacity-70"
      />
      <div className="relative flex h-24 w-24 sm:h-28 sm:w-28 items-center justify-center overflow-hidden rounded-3xl liquid-glass gradient-border p-2 sm:p-2.5">
        <img
          src="/zenylogo.png"
          alt="ZENY"
          className="relative z-10 h-full w-full object-contain"
        />
      </div>
    </Wrapper>
  );
}

function SearchField({
  value,
  onChange,
  placeholder,
  submitLabel,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  submitLabel: string;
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
          className="absolute right-2 top-1/2 -translate-y-1/2 z-10 rounded-full px-5 h-12 min-w-12 bg-gradient-to-r from-primary to-magenta text-white font-semibold border border-white/20 shadow-md hover:shadow-[0_0_30px_rgba(192,38,211,0.45)] hover:brightness-110 transition-all duration-300 focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span className="hidden sm:inline">{submitLabel}</span>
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
      className="min-h-12 rounded-full px-8 text-base bg-gradient-to-r from-primary via-violet to-magenta border-0 text-white font-semibold shadow-[0_10px_40px_-12px_rgba(123,47,190,0.6)] hover:shadow-[0_18px_60px_-12px_rgba(192,38,211,0.7)] hover:brightness-110 transition-all duration-300 button-sweep focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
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
      className="min-h-12 rounded-full px-8 text-base liquid-glass border-2 border-glass-border hover:border-primary/60 hover:bg-primary/10 text-foreground transition-colors duration-300 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
    >
      <Link href="/login">{label}</Link>
    </Button>
  );
}

function StatsStrip({
  stats,
}: {
  stats: Array<{
    icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
    value: string;
    label: string;
  }>;
}) {
  return (
    <ul className="grid grid-cols-3 gap-3 sm:gap-6 max-w-2xl mx-auto list-none">
      {stats.map(({ icon: Icon, value, label }) => (
        <li key={label}>
          <div className="liquid-glass rounded-2xl px-3 py-4 sm:px-5 sm:py-5 flex flex-col items-center gap-1.5 sm:gap-2">
            <Icon className="h-4 w-4 sm:h-5 sm:w-5 text-neon-cyan" aria-hidden />
            <div className="text-xl sm:text-2xl font-bold text-foreground tracking-tight">{value}</div>
            <div className="text-[10px] sm:text-xs uppercase tracking-wider text-foreground-secondary/80 text-center">
              {label}
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}
