/**
 * Hook to initialize push notifications and listen for incoming notifications.
 *
 * Usage: Call in the root layout to set up notification handling on app start.
 *
 * NOTE: All expo-notifications APIs are imported and called dynamically so
 * that running inside Expo Go (SDK 53+) does not throw during module load.
 */
import { useEffect, useRef, useState } from 'react';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import { router } from 'expo-router';
import { routeNotification, type NotificationData } from '@/lib/notifications/router';

export interface UseNotificationsResult {
  /** The Expo push token, or null if not yet registered */
  expoPushToken: string | null;
  /** The last notification received while the app was foregrounded */
  lastNotification: unknown | null;
}

const IS_EXPO_GO =
  Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

export function useNotifications(): UseNotificationsResult {
  const [expoPushToken, setExpoPushToken] = useState<string | null>(null);
  const [lastNotification, setLastNotification] = useState<unknown | null>(null);

  const notificationListener = useRef<{ remove: () => void } | null>(null);
  const responseListener = useRef<{ remove: () => void } | null>(null);

  useEffect(() => {
    // In Expo Go (SDK 53+) push notifications are unavailable on Android and
    // the native module throws on access. Skip the entire setup there.
    if (IS_EXPO_GO) {
      console.warn(
        '[Notifications] Running inside Expo Go — push notifications disabled. ' +
          'Use a development build to enable them.',
      );
      return;
    }

    let cancelled = false;

    (async () => {
      try {
        const Notifications = await import('expo-notifications');
        const { configureNotifications, registerForPushNotifications } = await import(
          '@/lib/notifications'
        );

        if (cancelled) return;

        try {
          configureNotifications();
        } catch (error) {
          console.warn('[Notifications] configure failed:', error);
        }

        try {
          const token = await registerForPushNotifications();
          if (token && !cancelled) setExpoPushToken(token);
        } catch (error) {
          console.warn('[Notifications] register failed:', error);
        }

        if (cancelled) return;

        try {
          notificationListener.current =
            Notifications.addNotificationReceivedListener((notification) => {
              setLastNotification(notification);
            });

          responseListener.current =
            Notifications.addNotificationResponseReceivedListener((response) => {
              const data = response.notification.request.content.data as NotificationData | undefined;
              if (data?.type) {
                const route = routeNotification(data);
                if (route) {
                  const path = route.screen
                    .replace('[orderId]', route.params.orderId ?? '')
                    .replace('[id]', route.params.id ?? '');
                  router.push(path as never);
                }
              }
            });
        } catch (error) {
          console.warn('[Notifications] listener setup failed:', error);
        }
      } catch (error) {
        console.warn('[Notifications] dynamic import failed:', error);
      }
    })();

    return () => {
      cancelled = true;
      try {
        notificationListener.current?.remove();
        responseListener.current?.remove();
      } catch {
        // best-effort cleanup
      }
    };
  }, []);

  return { expoPushToken, lastNotification };
}
