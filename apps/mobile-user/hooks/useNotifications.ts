/**
 * Hook to initialize push notifications and listen for incoming notifications.
 *
 * Usage: Call in the root layout to set up notification handling on app start.
 */
import { useEffect, useRef, useState } from 'react';
import * as Notifications from 'expo-notifications';
import {
  configureNotifications,
  registerForPushNotifications,
} from '@/lib/notifications';

export interface UseNotificationsResult {
  /** The Expo push token, or null if not yet registered */
  expoPushToken: string | null;
  /** The last notification received while the app was foregrounded */
  lastNotification: Notifications.Notification | null;
}

/**
 * Initializes notification configuration, requests permissions,
 * and listens for incoming notifications.
 */
export function useNotifications(): UseNotificationsResult {
  const [expoPushToken, setExpoPushToken] = useState<string | null>(null);
  const [lastNotification, setLastNotification] =
    useState<Notifications.Notification | null>(null);

  const notificationListener = useRef<Notifications.EventSubscription | null>(null);
  const responseListener = useRef<Notifications.EventSubscription | null>(null);

  useEffect(() => {
    // Configure notification handler (how to display when app is foregrounded)
    configureNotifications();

    // Register for push and get token
    registerForPushNotifications().then((token) => {
      if (token) {
        setExpoPushToken(token);
        // TODO: Send token to backend for storage
        // e.g., mutation updatePushToken({ token })
      }
    });

    // Listen for notifications received while app is foregrounded
    notificationListener.current =
      Notifications.addNotificationReceivedListener((notification) => {
        setLastNotification(notification);
      });

    // Listen for user interaction with notifications (tap)
    responseListener.current =
      Notifications.addNotificationResponseReceivedListener((response) => {
        const data = response.notification.request.content.data;

        // TODO: Navigate based on notification type
        // e.g., if data.type === 'purchase_confirmation', navigate to order
        // e.g., if data.type === 'event_reminder', navigate to event
        console.log('[Notifications] User tapped notification:', data);
      });

    return () => {
      if (notificationListener.current) {
        Notifications.removeNotificationSubscription(notificationListener.current);
      }
      if (responseListener.current) {
        Notifications.removeNotificationSubscription(responseListener.current);
      }
    };
  }, []);

  return { expoPushToken, lastNotification };
}
