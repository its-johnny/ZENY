/**
 * Scanner Animations (Reanimated)
 *
 * Shared animated values and worklet-based animations for the scanner UI.
 * Provides pulse, flash, and scale feedback for scan results.
 *
 * Respects `useReducedMotion()` — when enabled, animations are replaced
 * with instant state changes (no interpolation).
 *
 * @module lib/animations/scanner
 */
import {
  useSharedValue,
  withTiming,
  withSequence,
  withSpring,
  useAnimatedStyle,
  useReducedMotion,
  Easing,
  type SharedValue,
} from 'react-native-reanimated';
import { useCallback } from 'react';
import type { ScanResult } from '@/lib/scanner/store';

// ─── Constants ────────────────────────────────────────────────────────────────

const FLASH_DURATION = 200;
const PULSE_DURATION = 300;
const SCALE_SPRING = { damping: 12, stiffness: 180 };

// ─── Result Colors ────────────────────────────────────────────────────────────

export function getResultColor(result: ScanResult): string {
  switch (result.kind) {
    case 'valid':
      return '#10b981';
    case 'already_used':
    case 'not_in_cache':
      return '#f59e0b';
    case 'invalid':
      return '#ef4444';
    default:
      return 'transparent';
  }
}

// ─── Hook: useScannerAnimations ───────────────────────────────────────────────

export interface ScannerAnimations {
  /** Animated opacity for the result overlay flash */
  overlayOpacity: SharedValue<number>;
  /** Animated scale for the result icon */
  iconScale: SharedValue<number>;
  /** Animated opacity for the reticle pulse */
  reticlePulse: SharedValue<number>;
  /** Trigger flash + scale animation on scan result */
  animateResult: (result: ScanResult) => void;
  /** Trigger reticle pulse (called when camera detects a code) */
  animateReticlePulse: () => void;
  /** Animated style for the overlay */
  overlayAnimatedStyle: { opacity: number };
  /** Animated style for the result icon */
  iconAnimatedStyle: { transform: { scale: number }[] };
  /** Animated style for the reticle */
  reticleAnimatedStyle: { opacity: number };
}

export function useScannerAnimations(): ScannerAnimations {
  const reducedMotion = useReducedMotion();

  const overlayOpacity = useSharedValue(0);
  const iconScale = useSharedValue(0);
  const reticlePulse = useSharedValue(1);

  const animateResult = useCallback(
    (result: ScanResult) => {
      if (result.kind === 'idle') {
        overlayOpacity.value = 0;
        iconScale.value = 0;
        return;
      }

      if (reducedMotion) {
        overlayOpacity.value = 1;
        iconScale.value = 1;
        return;
      }

      overlayOpacity.value = withTiming(1, {
        duration: FLASH_DURATION,
        easing: Easing.out(Easing.cubic),
      });
      iconScale.value = withSpring(1, SCALE_SPRING);
    },
    [reducedMotion, overlayOpacity, iconScale],
  );

  const animateReticlePulse = useCallback(() => {
    if (reducedMotion) return;

    reticlePulse.value = withSequence(
      withTiming(0.6, { duration: PULSE_DURATION / 2 }),
      withTiming(1, { duration: PULSE_DURATION / 2 }),
    );
  }, [reducedMotion, reticlePulse]);

  const overlayAnimatedStyle = useAnimatedStyle(() => ({
    opacity: overlayOpacity.value,
  }));

  const iconAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: iconScale.value }],
  }));

  const reticleAnimatedStyle = useAnimatedStyle(() => ({
    opacity: reticlePulse.value,
  }));

  return {
    overlayOpacity,
    iconScale,
    reticlePulse,
    animateResult,
    animateReticlePulse,
    overlayAnimatedStyle,
    iconAnimatedStyle,
    reticleAnimatedStyle,
  };
}
