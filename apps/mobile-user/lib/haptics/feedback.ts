/**
 * Centralized Haptic Feedback Module (mobile-user)
 *
 * Provides typed haptic feedback functions for user-facing interactions.
 * Wraps expo-haptics with semantic naming tied to app actions.
 *
 * @module lib/haptics/feedback
 */
import * as Haptics from 'expo-haptics';

/**
 * Success haptic for completed purchases, successful actions.
 */
export async function hapticSuccess(): Promise<void> {
  await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
}

/**
 * Warning haptic for validation errors, failed actions.
 */
export async function hapticWarning(): Promise<void> {
  await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
}

/**
 * Error haptic for critical failures.
 */
export async function hapticError(): Promise<void> {
  await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
}

/**
 * Light impact for button presses and card taps.
 */
export async function hapticButtonPress(): Promise<void> {
  await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
}

/**
 * Medium impact for significant interactions (QR rotation, ticket selection).
 */
export async function hapticMediumImpact(): Promise<void> {
  await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
}

/**
 * Selection haptic for minor UI interactions (tab switches, toggles).
 */
export async function hapticSelection(): Promise<void> {
  await Haptics.selectionAsync();
}

/**
 * Haptic feedback when QR code rotates (TOTP window change).
 * Uses a light impact to subtly signal the refresh.
 */
export async function hapticQRRotation(): Promise<void> {
  await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
}
