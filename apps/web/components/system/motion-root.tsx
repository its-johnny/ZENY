'use client';

import { type ReactNode } from 'react';
import { MotionConfig } from 'framer-motion';

/**
 * Top-level MotionConfig that opts the entire app into the user's
 * `prefers-reduced-motion` preference in production only.
 *
 * In development, `reducedMotion="never"` keeps animations enabled so they
 * match what most users see when the OS setting is off. In production,
 * `reducedMotion="user"` respects accessibility and collapses transitions
 * when reduce motion is enabled.
 */
export function MotionRoot({ children }: { children: ReactNode }) {
  const reducedMotion = process.env.NODE_ENV === 'production' ? 'user' : 'never';

  return <MotionConfig reducedMotion={reducedMotion}>{children}</MotionConfig>;
}
