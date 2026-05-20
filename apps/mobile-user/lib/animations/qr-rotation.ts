/**
 * QR Rotation Animation (Reanimated)
 *
 * Provides a crossfade animation for the rotating QR code display.
 * When the TOTP window changes (every 30s), the old QR fades out
 * and the new one fades in, giving visual feedback that the code refreshed.
 *
 * Respects `useReducedMotion()` — when enabled, the QR swaps instantly.
 *
 * @module lib/animations/qr-rotation
 */
import { useEffect, useRef } from 'react';
import {
  useSharedValue,
  withTiming,
  withSequence,
  useAnimatedStyle,
  useReducedMotion,
  Easing,
} from 'react-native-reanimated';

// ─── Constants ────────────────────────────────────────────────────────────────

const CROSSFADE_DURATION = 250;

// ─── Hook: useQRRotationAnimation ────────────────────────────────────────────

export interface QRRotationAnimation {
  /** Animated style to apply to the QR container */
  qrAnimatedStyle: { opacity: number; transform: { scale: number }[] };
  /** Call when the QR data changes to trigger the crossfade */
  triggerRotation: () => void;
}

export function useQRRotationAnimation(qrData: string): QRRotationAnimation {
  const reducedMotion = useReducedMotion();
  const opacity = useSharedValue(1);
  const scale = useSharedValue(1);
  const prevQrRef = useRef(qrData);

  useEffect(() => {
    if (prevQrRef.current === qrData) return;
    prevQrRef.current = qrData;

    if (reducedMotion) {
      // Instant swap — no animation
      opacity.value = 1;
      scale.value = 1;
      return;
    }

    // Crossfade: fade out → fade in with subtle scale pulse
    opacity.value = withSequence(
      withTiming(0, { duration: CROSSFADE_DURATION / 2, easing: Easing.in(Easing.ease) }),
      withTiming(1, { duration: CROSSFADE_DURATION / 2, easing: Easing.out(Easing.ease) }),
    );
    scale.value = withSequence(
      withTiming(0.95, { duration: CROSSFADE_DURATION / 2 }),
      withTiming(1, { duration: CROSSFADE_DURATION / 2 }),
    );
  }, [qrData, reducedMotion, opacity, scale]);

  const triggerRotation = () => {
    if (reducedMotion) return;
    opacity.value = withSequence(
      withTiming(0, { duration: CROSSFADE_DURATION / 2 }),
      withTiming(1, { duration: CROSSFADE_DURATION / 2 }),
    );
    scale.value = withSequence(
      withTiming(0.95, { duration: CROSSFADE_DURATION / 2 }),
      withTiming(1, { duration: CROSSFADE_DURATION / 2 }),
    );
  };

  const qrAnimatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scale: scale.value }],
  }));

  return { qrAnimatedStyle, triggerRotation };
}
