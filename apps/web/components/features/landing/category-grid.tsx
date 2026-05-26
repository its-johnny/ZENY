'use client';

import Link from 'next/link';
import { useSyncExternalStore, type ComponentType } from 'react';
import { useTranslations } from 'next-intl';
import {
  Music,
  Trophy,
  Palette,
  UtensilsCrossed,
  Cpu,
  Briefcase,
  Sparkles,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { AnimatedOrbs } from './animated-orbs';

type IconComponent = ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
type CategoryTranslationKey =
  | 'categoryMusic'
  | 'categorySports'
  | 'categoryArts'
  | 'categoryFood'
  | 'categoryTechnology'
  | 'categoryBusiness'
  | 'categoryOther';

interface CategoryDefinition {
  key: string;
  icon: IconComponent;
  translationKey: CategoryTranslationKey;
  gradient: string;
  iconColor: string;
  shadow: string;
}

const categories: CategoryDefinition[] = [
  {
    key: 'Music',
    icon: Music,
    translationKey: 'categoryMusic',
    gradient: 'from-primary/30 to-magenta/20',
    iconColor: 'text-magenta',
    shadow: 'rgba(192,38,211,0.35)',
  },
  {
    key: 'Sports',
    icon: Trophy,
    translationKey: 'categorySports',
    gradient: 'from-neon-cyan/30 to-primary/15',
    iconColor: 'text-neon-cyan',
    shadow: 'rgba(0,229,255,0.3)',
  },
  {
    key: 'Arts',
    icon: Palette,
    translationKey: 'categoryArts',
    gradient: 'from-magenta/30 to-violet/20',
    iconColor: 'text-magenta',
    shadow: 'rgba(192,38,211,0.3)',
  },
  {
    key: 'Food',
    icon: UtensilsCrossed,
    translationKey: 'categoryFood',
    gradient: 'from-primary/25 to-magenta/15',
    iconColor: 'text-primary',
    shadow: 'rgba(123,47,190,0.3)',
  },
  {
    key: 'Technology',
    icon: Cpu,
    translationKey: 'categoryTechnology',
    gradient: 'from-neon-cyan/25 to-violet/20',
    iconColor: 'text-neon-cyan',
    shadow: 'rgba(0,229,255,0.3)',
  },
  {
    key: 'Business',
    icon: Briefcase,
    translationKey: 'categoryBusiness',
    gradient: 'from-violet/30 to-primary/15',
    iconColor: 'text-violet',
    shadow: 'rgba(123,47,190,0.3)',
  },
  {
    key: 'Other',
    icon: Sparkles,
    translationKey: 'categoryOther',
    gradient: 'from-magenta/25 to-neon-cyan/20',
    iconColor: 'text-magenta',
    shadow: 'rgba(192,38,211,0.3)',
  },
];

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

export function CategoryGrid() {
  const t = useTranslations('home');
  const reducedMotion = useReducedMotion();

  return (
    <section
      className="relative px-4 py-24 overflow-hidden"
      aria-labelledby="categories-heading"
    >
      <AnimatedOrbs variant="soft" />

      <div className="mx-auto max-w-7xl">
        <div className="text-center mb-14 space-y-3">
          <div className="inline-flex items-center gap-2 rounded-full px-3.5 py-1 glass-panel border border-glass-border text-[11px] font-semibold tracking-widest uppercase text-foreground-secondary">
            <span className="h-1.5 w-1.5 rounded-full bg-magenta" />
            Catálogo
          </div>
          <h2
            id="categories-heading"
            className="text-3xl font-bold text-foreground sm:text-5xl tracking-tight"
          >
            {t('categories')}
          </h2>
          <p className="mt-2 text-foreground-secondary text-base sm:text-lg max-w-xl mx-auto">
            {t('categoriesSubtitle')}
          </p>
        </div>

        <ul className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 list-none p-0">
          {categories.map((category, index) => (
            <CategoryCard
              key={category.key}
              category={category}
              label={t(category.translationKey)}
              index={index}
              reducedMotion={reducedMotion}
            />
          ))}
        </ul>
      </div>
    </section>
  );
}

interface CategoryCardProps {
  category: CategoryDefinition;
  label: string;
  index: number;
  reducedMotion: boolean;
}

function CategoryCard({ category, label, index, reducedMotion }: CategoryCardProps) {
  const Icon = category.icon;
  const Wrapper = reducedMotion ? 'li' : motion.li;
  const motionProps = reducedMotion
    ? {}
    : {
        initial: { opacity: 0, y: 24, scale: 0.96 },
        whileInView: { opacity: 1, y: 0, scale: 1 },
        viewport: { once: true, amount: 0.2 },
        transition: {
          duration: 0.55,
          delay: index * 0.06,
          ease: [0.16, 1, 0.3, 1] as const,
        },
      };

  return (
    <Wrapper {...motionProps}>
      <Link
        href={`/events?category=${category.key}`}
        className="block group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background rounded-2xl"
        aria-label={label}
      >
        <div
          className="relative h-full rounded-2xl liquid-glass liquid-glass-hover overflow-hidden"
          style={{ ['--category-shadow' as string]: category.shadow }}
        >
          <div
            aria-hidden="true"
            className={`absolute -top-12 -right-12 h-32 w-32 rounded-full bg-gradient-to-br ${category.gradient} blur-2xl opacity-50 transition-opacity duration-500 group-hover:opacity-100`}
          />

          <div className="relative z-10 flex flex-col items-center justify-center gap-3 p-6 text-center">
            <div
              className={`flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br ${category.gradient} border border-glass-border transition-all duration-500 group-hover:scale-110 group-hover:-rotate-6`}
              style={{
                boxShadow: `0 8px 32px -8px ${category.shadow}`,
              }}
            >
              <Icon className={`h-6 w-6 ${category.iconColor}`} aria-hidden />
            </div>
            <span className="text-sm font-semibold text-foreground transition-colors duration-300 group-hover:text-foreground">
              {label}
            </span>
            <span className="text-[10px] uppercase tracking-widest text-foreground-secondary/60">
              Explorar
            </span>
          </div>
        </div>
      </Link>
    </Wrapper>
  );
}
