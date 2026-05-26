'use client';

import { useRef, useSyncExternalStore, type ComponentType } from 'react';
import { useTranslations } from 'next-intl';
import { ShieldCheck, Zap, WifiOff } from 'lucide-react';
import { motion } from 'framer-motion';

interface FeatureDefinition {
  icon: ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
  titleKey: 'featureSecure' | 'featureInstant' | 'featureOffline';
  descKey: 'featureSecureDesc' | 'featureInstantDesc' | 'featureOfflineDesc';
  accent: 'violet' | 'magenta' | 'cyan';
}

const features: FeatureDefinition[] = [
  { icon: ShieldCheck, titleKey: 'featureSecure', descKey: 'featureSecureDesc', accent: 'violet' },
  { icon: Zap, titleKey: 'featureInstant', descKey: 'featureInstantDesc', accent: 'magenta' },
  { icon: WifiOff, titleKey: 'featureOffline', descKey: 'featureOfflineDesc', accent: 'cyan' },
];

const accentMap = {
  violet: {
    gradient: 'from-primary/40 via-primary/10 to-transparent',
    iconBg: 'from-primary/30 to-violet/20',
    icon: 'text-primary',
    glow: 'rgba(123, 47, 190, 0.35)',
  },
  magenta: {
    gradient: 'from-magenta/40 via-magenta/10 to-transparent',
    iconBg: 'from-magenta/30 to-primary/20',
    icon: 'text-magenta',
    glow: 'rgba(192, 38, 211, 0.35)',
  },
  cyan: {
    gradient: 'from-neon-cyan/40 via-neon-cyan/10 to-transparent',
    iconBg: 'from-neon-cyan/25 to-violet/20',
    icon: 'text-neon-cyan',
    glow: 'rgba(0, 229, 255, 0.3)',
  },
} as const;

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

export function FeaturesSection() {
  const t = useTranslations('home');

  return (
    <section className="relative px-4 py-24" aria-labelledby="features-heading">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute top-1/3 left-1/4 h-72 w-72 rounded-full bg-primary/8 blur-[120px]" />
        <div className="absolute bottom-1/4 right-1/4 h-72 w-72 rounded-full bg-magenta/8 blur-[120px]" />
      </div>

      <div className="mx-auto max-w-7xl">
        <div className="text-center mb-14 space-y-3">
          <div className="inline-flex items-center gap-2 rounded-full px-3.5 py-1 glass-panel border border-glass-border text-[11px] font-semibold tracking-widest uppercase text-foreground-secondary">
            <span className="h-1.5 w-1.5 rounded-full bg-neon-cyan" />
            Por qué elegir ZENY
          </div>
          <h2
            id="features-heading"
            className="text-3xl font-bold text-foreground sm:text-5xl tracking-tight"
          >
            <span className="bg-gradient-to-r from-foreground via-foreground to-foreground-secondary bg-clip-text text-transparent">
              {t('whyZeny')}
            </span>
          </h2>
          <p className="max-w-2xl mx-auto text-foreground-secondary text-base sm:text-lg">
            Una experiencia premium con la confianza de un sistema diseñado para escalar.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {features.map((feature, index) => (
            <FeatureCard
              key={feature.titleKey}
              feature={feature}
              title={t(feature.titleKey)}
              description={t(feature.descKey)}
              index={index}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

interface FeatureCardProps {
  feature: FeatureDefinition;
  title: string;
  description: string;
  index: number;
}

function FeatureCard({ feature, title, description, index }: FeatureCardProps) {
  const reducedMotion = useReducedMotion();
  const cardRef = useRef<HTMLDivElement>(null);
  const accent = accentMap[feature.accent];
  const Icon = feature.icon;

  const handleMove = (event: React.MouseEvent<HTMLDivElement>) => {
    if (reducedMotion) return;
    const target = cardRef.current;
    if (!target) return;
    const rect = target.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 100;
    const y = ((event.clientY - rect.top) / rect.height) * 100;
    target.style.setProperty('--mx', `${x}%`);
    target.style.setProperty('--my', `${y}%`);
  };

  const handleLeave = () => {
    const target = cardRef.current;
    if (!target) return;
    target.style.setProperty('--mx', '50%');
    target.style.setProperty('--my', '50%');
  };

  const Wrapper = reducedMotion ? 'div' : motion.div;
  const motionProps = reducedMotion
    ? {}
    : {
        initial: { opacity: 0, y: 28 },
        whileInView: { opacity: 1, y: 0 },
        viewport: { once: true, amount: 0.2 },
        transition: { duration: 0.6, delay: index * 0.08, ease: [0.16, 1, 0.3, 1] as const },
      };

  return (
    <Wrapper {...motionProps}>
      <div
        ref={cardRef}
        onMouseMove={handleMove}
        onMouseLeave={handleLeave}
        className="group relative h-full rounded-3xl liquid-glass liquid-glass-hover p-7 overflow-hidden"
        style={{ ['--mx' as string]: '50%', ['--my' as string]: '50%' }}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500"
          style={{
            background: `radial-gradient(420px circle at var(--mx) var(--my), ${accent.glow}, transparent 60%)`,
          }}
        />

        <div className={`absolute -top-20 -right-20 h-48 w-48 rounded-full bg-gradient-to-br ${accent.gradient} blur-2xl opacity-60 transition-opacity duration-500 group-hover:opacity-100`} />

        <div className="relative z-10 space-y-5">
          <div
            className={`flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br ${accent.iconBg} border border-glass-border shadow-inner transition-transform duration-500 group-hover:scale-110 group-hover:rotate-3`}
          >
            <Icon className={`h-7 w-7 ${accent.icon}`} aria-hidden />
          </div>

          <div className="space-y-2.5">
            <h3 className="text-xl font-semibold text-foreground tracking-tight">
              {title}
            </h3>
            <p className="text-sm text-foreground-secondary/90 leading-relaxed">
              {description}
            </p>
          </div>

          <div className="pt-2 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-widest text-foreground-secondary/60 transition-colors duration-300 group-hover:text-neon-cyan">
            <span className="h-px w-6 bg-current opacity-60" />
            <span>{['Seguridad', 'Rendimiento', 'Disponibilidad'][index]}</span>
          </div>
        </div>
      </div>
    </Wrapper>
  );
}
