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

/**
 * Matches MotionRoot: in development, motion is always enabled so local
 * checks stay aligned with `MotionConfig reducedMotion="never"`.
 */
export function usePrefersReducedMotion(): boolean {
  const prefersReducedMotion = useSyncExternalStore(
    subscribeToReducedMotion,
    getReducedMotionSnapshot,
    getReducedMotionServerSnapshot,
  );

  if (process.env.NODE_ENV !== 'production') {
    return false;
  }

  return prefersReducedMotion;
}
