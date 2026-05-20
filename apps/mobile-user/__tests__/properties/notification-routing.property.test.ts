/**
 * Property 15: Enrutamiento de notificaciones
 *
 * **Validates: Requirement 17.3**
 *
 * Para notificaciones arbitrarias con campo `data.type`, el sistema debe:
 *   - Enrutar `purchase_confirmation` → pantalla de confirmación de compra
 *   - Enrutar `event_reminder` → pantalla de detalle del evento
 *   - Ignorar tipos desconocidos sin lanzar errores
 *
 * El test verifica la función de routing pura sin depender de expo-notifications.
 */
import { describe, it, expect } from '@jest/globals';
import * as fc from 'fast-check';
import { routeNotification } from '@/lib/notifications/router';

// ─── Property Tests ───────────────────────────────────────────────────────────

describe('Property 15: Enrutamiento de notificaciones', () => {
  it('purchase_confirmation routes to confirmation screen with orderId', () => {
    fc.assert(
      fc.property(fc.uuid(), (orderId) => {
        const result = routeNotification({
          type: 'purchase_confirmation',
          orderId,
          eventTitle: 'Test Event',
          ticketCount: 1,
          totalAmount: '10,00 €',
        });

        expect(result).not.toBeNull();
        expect(result!.screen).toBe('purchase/[orderId]/confirmation');
        expect(result!.params.orderId).toBe(orderId);
      }),
      { numRuns: 100 },
    );
  });

  it('event_reminder routes to event detail screen with eventId', () => {
    fc.assert(
      fc.property(
        fc.uuid(),
        fc.string({ minLength: 1, maxLength: 64 }),
        fc.string({ minLength: 1, maxLength: 32 }),
        (eventId, eventTitle, venueName) => {
          const result = routeNotification({
            type: 'event_reminder',
            eventId,
            eventTitle,
            venueName,
            startDate: '2025-06-15T20:00:00Z',
          });

          expect(result).not.toBeNull();
          expect(result!.screen).toBe('event/[id]/index');
          expect(result!.params.id).toBe(eventId);
        },
      ),
      { numRuns: 100 },
    );
  });

  it('unknown notification types return null (graceful no-op)', () => {
    const unknownTypeArb = fc
      .string({ minLength: 1, maxLength: 32 })
      .filter((s) => s !== 'purchase_confirmation' && s !== 'event_reminder');

    fc.assert(
      fc.property(unknownTypeArb, (type) => {
        const result = routeNotification({ type });
        expect(result).toBeNull();
      }),
      { numRuns: 100 },
    );
  });

  it('purchase_confirmation without orderId returns null', () => {
    const result = routeNotification({
      type: 'purchase_confirmation',
      eventTitle: 'Test',
      ticketCount: 1,
      totalAmount: '5,00 €',
    });
    expect(result).toBeNull();
  });

  it('event_reminder without eventId returns null', () => {
    const result = routeNotification({
      type: 'event_reminder',
      eventTitle: 'Test',
      venueName: 'Venue',
    });
    expect(result).toBeNull();
  });

  it('routing is deterministic for any valid notification data', () => {
    const notificationArb = fc.oneof(
      fc.uuid().map((orderId) => ({
        type: 'purchase_confirmation' as const,
        orderId,
        eventTitle: 'E',
        ticketCount: 1,
        totalAmount: '1€',
      })),
      fc.uuid().map((eventId) => ({
        type: 'event_reminder' as const,
        eventId,
        eventTitle: 'E',
        venueName: 'V',
        startDate: '2025-01-01T00:00:00Z',
      })),
    );

    fc.assert(
      fc.property(notificationArb, (data) => {
        const a = routeNotification(data);
        const b = routeNotification(data);
        expect(a).toEqual(b);
      }),
      { numRuns: 100 },
    );
  });
});
