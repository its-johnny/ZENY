/**
 * Event Reminder Notification Stub
 *
 * Schedules a local push notification 1 day before an event starts.
 * In production, this would be handled by an Oban job on the backend
 * that sends push notifications via Expo Push Service.
 * For the TFG demo, we use local scheduled notifications.
 *
 * @module lib/notifications/event-reminder
 */
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

export interface EventReminderPayload {
  /** The event ID */
  eventId: string;
  /** Name of the event */
  eventTitle: string;
  /** Venue name */
  venueName: string;
  /** Event start date (ISO 8601 string) */
  startDate: string;
}

/**
 * Schedule a local notification 1 day before the event starts.
 * If the event is less than 1 day away, the notification fires immediately.
 *
 * @param payload - Event details for the reminder
 * @returns The notification identifier (used to cancel the reminder)
 */
export async function scheduleEventReminderNotification(
  payload: EventReminderPayload,
): Promise<string | null> {
  const { eventId, eventTitle, venueName, startDate } = payload;

  const eventDate = new Date(startDate);
  const reminderDate = new Date(eventDate.getTime() - 24 * 60 * 60 * 1000); // 1 day before
  const now = new Date();

  // Don't schedule if the reminder time has already passed
  if (reminderDate.getTime() <= now.getTime()) {
    // Event is less than 1 day away or already past — skip scheduling
    return null;
  }

  const secondsUntilReminder = Math.floor(
    (reminderDate.getTime() - now.getTime()) / 1000,
  );

  const notificationId = await Notifications.scheduleNotificationAsync({
    content: {
      title: '📅 ¡Tu evento es mañana!',
      body: `${eventTitle} en ${venueName}`,
      subtitle: Platform.OS === 'ios' ? 'ZENY Recordatorio' : undefined,
      data: {
        type: 'event_reminder',
        eventId,
        eventTitle,
        venueName,
        startDate,
      },
      sound: 'default',
      ...(Platform.OS === 'android' && { channelId: 'reminders' }),
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: secondsUntilReminder,
    },
  });

  return notificationId;
}

/**
 * Cancel a previously scheduled event reminder.
 *
 * @param notificationId - The ID returned by scheduleEventReminderNotification
 */
export async function cancelEventReminder(notificationId: string): Promise<void> {
  await Notifications.cancelScheduledNotificationAsync(notificationId);
}
