'use client';

import { useSyncExternalStore } from 'react';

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

export type OrbVariant = 'hero' | 'soft' | 'cta';

interface AnimatedOrbsProps {
  variant?: OrbVariant;
  className?: string;
}

/**
 * Decorative animated gradient orbs used as section backgrounds for the
 * liquid-glass aesthetic. Honours prefers-reduced-motion.
 */
export function AnimatedOrbs({ variant = 'hero', className = '' }: AnimatedOrbsProps) {
  const reducedMotion = useReducedMotion();
  const animClass = (cls: string) => (reducedMotion ? '' : cls);

  if (variant === 'soft') {
    return (
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 -z-10 overflow-hidden ${className}`}
      >
        <div
          className={`absolute top-1/4 left-1/3 h-72 w-72 rounded-full bg-primary/15 blur-[110px] ${animClass('animate-float-orb')}`}
        />
        <div
          className={`absolute bottom-1/3 right-1/4 h-80 w-80 rounded-full bg-magenta/12 blur-[120px] ${animClass('animate-float-orb-reverse')}`}
          style={{ animationDelay: '-4s' }}
        />
      </div>
    );
  }

  if (variant === 'cta') {
    return (
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 -z-10 overflow-hidden ${className}`}
      >
        <div className="absolute inset-0 mesh-gradient opacity-90" />
        <div
          className={`absolute -top-24 left-1/4 h-72 w-72 rounded-full bg-violet/25 blur-[110px] ${animClass('animate-float-orb')}`}
        />
        <div
          className={`absolute -bottom-24 right-1/4 h-72 w-72 rounded-full bg-magenta/25 blur-[110px] ${animClass('animate-float-orb-reverse')}`}
          style={{ animationDelay: '-3s' }}
        />
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 -z-10 overflow-hidden ${className}`}
    >
      <div className="absolute inset-0 mesh-gradient" />
      <div
        className={`absolute top-[12%] left-[8%] h-[28rem] w-[28rem] rounded-full bg-primary/25 blur-[120px] ${animClass('animate-float-orb')}`}
      />
      <div
        className={`absolute top-[18%] right-[6%] h-[24rem] w-[24rem] rounded-full bg-magenta/22 blur-[110px] ${animClass('animate-float-orb-reverse')}`}
        style={{ animationDelay: '-6s' }}
      />
      <div
        className={`absolute bottom-[8%] left-1/2 -translate-x-1/2 h-[22rem] w-[22rem] rounded-full bg-neon-cyan/15 blur-[110px] ${animClass('animate-float-orb')}`}
        style={{ animationDelay: '-9s' }}
      />
      {/* subtle grid overlay */}
      <div
        className="absolute inset-0 opacity-[0.04]"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(255,255,255,0.6) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.6) 1px, transparent 1px)',
          backgroundSize: '56px 56px',
          maskImage: 'radial-gradient(ellipse at center, black 35%, transparent 75%)',
          WebkitMaskImage:
            'radial-gradient(ellipse at center, black 35%, transparent 75%)',
        }}
      />
    </div>
  );
}
