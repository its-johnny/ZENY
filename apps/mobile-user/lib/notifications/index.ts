/**
 * Push Notification Service
 *
 * Configures expo-notifications, handles permission requests,
 * and provides utilities for scheduling local notifications.
 *
 * @module lib/notifications
 */
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import { Platform } from 'react-native';

export { schedulePurchaseConfirmationNotification } from './purchase-confirmation';
export { scheduleEventReminderNotification, cancelEventReminder } from './event-reminder';
export { routeNotification, type NotificationData, type RouteResult } from './router';

/**
 * Whether we're running inside Expo Go. Remote push (getExpoPushTokenAsync,
 * notification listeners) was removed from Expo Go in SDK 53 and throws on
 * Android, so we must skip those calls. Local notifications still work.
 */
const IS_EXPO_GO =
  Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

/**
 * Configure default notification behavior.
 * Called once at app startup.
 */
export function configureNotifications(): void {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldPlaySound: true,
      shouldSetBadge: true,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
}

/**
 * Request notification permissions from the user.
 * On Android 13+, this triggers the runtime permission dialog.
 *
 * @returns Whether permission was granted
 */
export async function requestNotificationPermissions(): Promise<boolean> {
  if (!Device.isDevice) {
    // Notifications only work on physical devices
    console.warn('[Notifications] Must use physical device for push notifications');
    return false;
  }

  try {
    const { status: existingStatus } = await Notifications.getPermissionsAsync();

    if (existingStatus === 'granted') {
      return true;
    }

    const { status } = await Notifications.requestPermissionsAsync();
    return status === 'granted';
  } catch (error) {
    console.warn('[Notifications] Permission check failed:', error);
    return false;
  }
}

/**
 * Register for push notifications and retrieve the Expo push token.
 * This token is used by the backend to send targeted push notifications.
 *
 * DISABLED: Push notifications require Firebase configuration (google-services.json).
 * Re-enable once FCM credentials are set up following:
 * https://docs.expo.dev/push-notifications/fcm-credentials/
 *
 * @returns null (push notifications disabled)
 */
export async function registerForPushNotifications(): Promise<string | null> {
  console.info(
    '[Notifications] Remote push notifications are disabled. ' +
      'Configure Firebase (google-services.json) to enable them.',
  );
  return null;
}

/**
 * Cancel all scheduled notifications.
 */
export async function cancelAllScheduledNotifications(): Promise<void> {
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
  } catch (error) {
    console.warn('[Notifications] Cancel all failed:', error);
  }
}

/**
 * Get the current notification permission status.
 */
export async function getNotificationPermissionStatus(): Promise<Notifications.PermissionStatus> {
  const { status } = await Notifications.getPermissionsAsync();
  return status;
}
