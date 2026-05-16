/**
 * Purchase Confirmation Notification Stub
 *
 * Sends a local push notification when a ticket purchase is confirmed.
 * In production, this would be triggered by the backend via Expo Push Service.
 * For the TFG demo, we use local notifications.
 *
 * @module lib/notifications/purchase-confirmation
 */
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

export interface PurchaseConfirmationPayload {
  /** The order/purchase ID */
  orderId: string;
  /** Name of the event */
  eventTitle: string;
  /** Number of tickets purchased */
  ticketCount: number;
  /** Total amount paid (formatted string, e.g. "25,00 €") */
  totalAmount: string;
}

/**
 * Schedule a local notification confirming a ticket purchase.
 * Fires immediately (within 1 second) to simulate a push from the backend.
 *
 * @param payload - Purchase details for the notification content
 * @returns The notification identifier (can be used to cancel if needed)
 */
export async function schedulePurchaseConfirmationNotification(
  payload: PurchaseConfirmationPayload,
): Promise<string> {
  const { orderId, eventTitle, ticketCount, totalAmount } = payload;

  const ticketLabel = ticketCount === 1 ? 'entrada' : 'entradas';

  const notificationId = await Notifications.scheduleNotificationAsync({
    content: {
      title: '🎉 ¡Compra confirmada!',
      body: `${ticketCount} ${ticketLabel} para ${eventTitle} — ${totalAmount}`,
      subtitle: Platform.OS === 'ios' ? 'ZENY Tickets' : undefined,
      data: {
        type: 'purchase_confirmation',
        orderId,
        eventTitle,
        ticketCount,
        totalAmount,
      },
      sound: 'default',
      ...(Platform.OS === 'android' && { channelId: 'purchases' }),
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: 1,
    },
  });

  return notificationId;
}
