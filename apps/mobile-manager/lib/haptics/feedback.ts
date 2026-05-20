/**
 * Centralized Haptic Feedback Module (mobile-manager)
 *
 * Provides typed haptic feedback functions for scanner interactions.
 * Wraps expo-haptics with semantic naming tied to scanner actions.
 *
 * @module lib/haptics/feedback
 */
import * as Haptics from 'expo-haptics';
import type { ScanResult } from '@/lib/scanner/store';

/**
 * Trigger haptic feedback when the camera detects a QR code (before validation).
 * Uses a medium impact to signal "code detected, processing..."
 */
export async function hapticCodeDetected(): Promise<void> {
  await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
}

/**
 * Trigger haptic feedback based on the scan result.
 * - valid → success notification
 * - already_used / not_in_cache → warning notification
 * - invalid → error notification
 */
export async function hapticScanResult(result: ScanResult): Promise<void> {
  switch (result.kind) {
    case 'valid':
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      break;
    case 'already_used':
    case 'not_in_cache':
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      break;
    case 'invalid':
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      break;
    default:
      break;
  }
}

/**
 * Light haptic for button presses (torch toggle, sync, exit).
 */
export async function hapticButtonPress(): Promise<void> {
  await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
}

/**
 * Heavy haptic for critical actions (deactivate scanner).
 */
export async function hapticCriticalAction(): Promise<void> {
  await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
}

/**
 * Selection haptic for minor UI interactions (tab switches, toggles).
 */
export async function hapticSelection(): Promise<void> {
  await Haptics.selectionAsync();
}
