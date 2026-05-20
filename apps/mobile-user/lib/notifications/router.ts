/**
 * Notification Routing
 *
 * Pure function that determines the navigation target for a push notification
 * based on its `data.type` field. Used by the notification response handler
 * in `useNotifications` to deep-link the user to the correct screen.
 *
 * @module lib/notifications/router
 */

export type NotificationType = 'purchase_confirmation' | 'event_reminder' | string;

export interface NotificationData {
  type: NotificationType;
  orderId?: string;
  eventId?: string;
  eventTitle?: string;
  [key: string]: unknown;
}

export interface RouteResult {
  screen: string;
  params: Record<string, string>;
}

/**
 * Determines the navigation target for a notification based on its data.type.
 * Returns null for unknown notification types (graceful no-op).
 *
 * @param data - The notification data payload
 * @returns The route to navigate to, or null if the type is unrecognized
 */
export function routeNotification(data: NotificationData): RouteResult | null {
  switch (data.type) {
    case 'purchase_confirmation':
      if (!data.orderId) return null;
      return {
        screen: 'purchase/[orderId]/confirmation',
        params: { orderId: data.orderId },
      };
    case 'event_reminder':
      if (!data.eventId) return null;
      return {
        screen: 'event/[id]/index',
        params: { id: data.eventId },
      };
    default:
      return null;
  }
}
