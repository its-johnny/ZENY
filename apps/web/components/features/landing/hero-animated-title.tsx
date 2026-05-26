'use client';

import {
  motion,
  useMotionValue,
  useSpring,
  useTransform,
} from 'framer-motion';
import { useCallback } from 'react';
import { usePrefersReducedMotion } from '@/lib/hooks/use-prefers-reduced-motion';

interface HeroAnimatedTitleProps {
  title: string;
  className?: string;
}

export function HeroAnimatedTitle({ title, className = '' }: HeroAnimatedTitleProps) {
  const reducedMotion = usePrefersReducedMotion();
  const letters = [...title];

  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const rotateX = useSpring(useTransform(pointerY, [-0.5, 0.5], [4, -4]), {
    stiffness: 140,
    damping: 22,
  });
  const rotateY = useSpring(useTransform(pointerX, [-0.5, 0.5], [-5, 5]), {
    stiffness: 140,
    damping: 22,
  });

  const handlePointerMove = useCallback(
    (event: React.PointerEvent<HTMLSpanElement>) => {
      const rect = event.currentTarget.getBoundingClientRect();
      pointerX.set((event.clientX - rect.left) / rect.width - 0.5);
      pointerY.set((event.clientY - rect.top) / rect.height - 0.5);
    },
    [pointerX, pointerY],
  );

  const resetPointer = useCallback(() => {
    pointerX.set(0);
    pointerY.set(0);
  }, [pointerX, pointerY]);

  if (reducedMotion) {
    return (
      <span className={`hero-title-word hero-title-word--static ${className}`}>{title}</span>
    );
  }

  return (
    <motion.span
      className={`hero-title-stage relative inline-block select-none ${className}`}
      style={{
        rotateX,
        rotateY,
        transformPerspective: 1000,
        transformStyle: 'preserve-3d',
      }}
      onPointerMove={handlePointerMove}
      onPointerLeave={resetPointer}
    >
      <span className="hero-title-word inline-flex justify-center">
        {letters.map((letter, index) => (
          <Letter key={`${letter}-${index}`} letter={letter} index={index} />
        ))}
      </span>
    </motion.span>
  );
}

function Letter({ letter, index }: { letter: string; index: number }) {
  return (
    <motion.span
      className="inline-block align-baseline"
      initial={{ opacity: 0, y: 52, scale: 0.5, filter: 'blur(14px)' }}
      animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
      transition={{
        delay: 0.1 + index * 0.06,
        duration: 0.85,
        ease: [0.16, 1, 0.3, 1],
      }}
    >
      <motion.span
        className="inline-block"
        animate={{ y: [0, -4, 0] }}
        transition={{
          delay: 1.15 + index * 0.07,
          duration: 3.2 + (index % 3) * 0.35,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
      >
        <span className="hero-title-letter-wrap">
          <span className="hero-title-letter-stroke" aria-hidden="true">
            {letter}
          </span>
          <span className="hero-title-letter">{letter}</span>
        </span>
      </motion.span>
    </motion.span>
  );
}
