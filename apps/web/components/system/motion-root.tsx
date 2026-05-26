'use client';

import { type ReactNode } from 'react';
import { MotionConfig } from 'framer-motion';

/**
 * Top-level MotionConfig that opts the entire app into the user's
 * `prefers-reduced-motion` preference. Without this, Motion's default
 * `reducedMotion: "never"` emits a console warning when the OS has reduce
 * motion enabled, and may freeze components in their `initial` state.
 *
 * With `reducedMotion="user"`, Motion respects the system preference by
 * collapsing transitions to zero duration (elements snap to their target
 * state), which keeps content visible while still honouring accessibility.
 */
export function MotionRoot({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
