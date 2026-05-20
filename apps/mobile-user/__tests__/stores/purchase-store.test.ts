import { describe, it, expect, beforeEach, jest, afterEach } from '@jest/globals';

/**
 * Unit tests for Purchase Store (lib/stores/purchase.ts)
 *
 * Validates: Requirements 4.1, 4.3, 4.5, 4.6
 *
 * Tests:
 * - setQuantity: adds/removes items, qty 0 removes entry
 * - initiatePurchase: calls mutation, sets currentOrder with clientSecret
 * - initiatePurchase with no items → throws error
 * - pollStatus: resolves on COMPLETED status
 * - pollStatus: resolves on FAILED status with error message
 * - pollStatus timeout: after 30 attempts throws timeout error
 * - confirmPayment: triggers pollStatus
 * - reset: clears all state
 */

// Mock Apollo client before importing the store
jest.mock('@/lib/apollo/client', () => ({
  apolloClient: {
    query: jest.fn(),
    mutate: jest.fn(),
    resetStore: jest.fn().mockResolvedValue(undefined as never),
  },
}));

import { usePurchaseStore } from '../../lib/stores/purchase';
import { apolloClient } from '../../lib/apollo/client';

type AnyFn = (...args: any[]) => any;
const mockQuery = apolloClient.query as jest.MockedFunction<AnyFn>;
const mockMutate = apolloClient.mutate as jest.MockedFunction<AnyFn>;

describe('Purchase Store', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.clearAllMocks();
    usePurchaseStore.setState({
      currentOrder: null,
      selectedItems: {},
      isProcessing: false,
      error: null,
    });
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  // ─── setQuantity ──────────────────────────────────────────────────────────

  describe('setQuantity()', () => {
    it('adds an item with the specified quantity', () => {
      usePurchaseStore.getState().setQuantity('ticket-type-1', 3);

      const state = usePurchaseStore.getState();
      expect(state.selectedItems['ticket-type-1']).toBe(3);
    });

    it('updates quantity for an existing item', () => {
      usePurchaseStore.getState().setQuantity('ticket-type-1', 2);
      usePurchaseStore.getState().setQuantity('ticket-type-1', 5);

      const state = usePurchaseStore.getState();
      expect(state.selectedItems['ticket-type-1']).toBe(5);
    });

    it('removes entry when quantity is 0', () => {
      usePurchaseStore.getState().setQuantity('ticket-type-1', 3);
      usePurchaseStore.getState().setQuantity('ticket-type-1', 0);

      const state = usePurchaseStore.getState();
      expect(state.selectedItems['ticket-type-1']).toBeUndefined();
      expect(Object.keys(state.selectedItems)).toHaveLength(0);
    });

    it('removes entry when quantity is negative', () => {
      usePurchaseStore.getState().setQuantity('ticket-type-1', 3);
      usePurchaseStore.getState().setQuantity('ticket-type-1', -1);

      const state = usePurchaseStore.getState();
      expect(state.selectedItems['ticket-type-1']).toBeUndefined();
    });

    it('manages multiple ticket types independently', () => {
      usePurchaseStore.getState().setQuantity('type-a', 2);
      usePurchaseStore.getState().setQuantity('type-b', 4);
      usePurchaseStore.getState().setQuantity('type-a', 0);

      const state = usePurchaseStore.getState();
      expect(state.selectedItems['type-a']).toBeUndefined();
      expect(state.selectedItems['type-b']).toBe(4);
    });

    it('clears error when setting quantity', () => {
      usePurchaseStore.setState({ error: 'Previous error' });
      usePurchaseStore.getState().setQuantity('ticket-type-1', 1);

      expect(usePurchaseStore.getState().error).toBeNull();
    });
  });

  // ─── initiatePurchase ─────────────────────────────────────────────────────

  describe('initiatePurchase()', () => {
    it('calls mutation and sets currentOrder with clientSecret', async () => {
      usePurchaseStore.getState().setQuantity('type-1', 2);
      usePurchaseStore.getState().setQuantity('type-2', 1);

      mockMutate.mockResolvedValueOnce({
        data: {
          purchaseTickets: {
            id: 'order-001',
            eventId: 'event-123',
            totalAmount: 7500,
            currency: 'EUR',
            status: 'PENDING',
            clientSecret: 'pi_secret_abc123',
            expiresAt: '2025-01-01T00:15:00Z',
            tickets: [],
          },
        },
      });

      const order = await usePurchaseStore.getState().initiatePurchase('event-123');

      expect(mockMutate).toHaveBeenCalledTimes(1);
      expect(order.id).toBe('order-001');
      expect(order.clientSecret).toBe('pi_secret_abc123');
      expect(order.status).toBe('PENDING');

      const state = usePurchaseStore.getState();
      expect(state.currentOrder?.id).toBe('order-001');
      expect(state.currentOrder?.clientSecret).toBe('pi_secret_abc123');
      expect(state.isProcessing).toBe(false);
      expect(state.error).toBeNull();
    });

    it('throws error when no items are selected', async () => {
      // No items selected (empty selectedItems)
      await expect(
        usePurchaseStore.getState().initiatePurchase('event-123'),
      ).rejects.toThrow('No items selected');

      const state = usePurchaseStore.getState();
      expect(state.error).toBe('No items selected');
      expect(mockMutate).not.toHaveBeenCalled();
    });

    it('sets error state when mutation fails', async () => {
      usePurchaseStore.getState().setQuantity('type-1', 1);

      mockMutate.mockRejectedValueOnce(new Error('Insufficient stock'));

      await expect(
        usePurchaseStore.getState().initiatePurchase('event-123'),
      ).rejects.toThrow('Insufficient stock');

      const state = usePurchaseStore.getState();
      expect(state.error).toBe('Insufficient stock');
      expect(state.isProcessing).toBe(false);
    });
  });

  // ─── pollStatus ───────────────────────────────────────────────────────────

  describe('pollStatus()', () => {
    beforeEach(() => {
      usePurchaseStore.setState({
        currentOrder: {
          id: 'order-123',
          eventId: 'event-456',
          status: 'PENDING',
          totalAmount: 5000,
          currency: 'EUR',
          clientSecret: 'pi_secret',
          items: [],
          createdAt: new Date().toISOString(),
        },
      });
    });

    it('resolves when order status is COMPLETED', async () => {
      mockQuery.mockResolvedValueOnce({
        data: {
          order: {
            id: 'order-123',
            eventId: 'event-456',
            totalAmount: 5000,
            currency: 'EUR',
            status: 'COMPLETED',
            clientSecret: 'pi_secret',
            tickets: [{ id: 'ticket-1', status: 'ACTIVE' }],
          },
        },
      });

      await usePurchaseStore.getState().pollStatus();

      const state = usePurchaseStore.getState();
      expect(state.currentOrder?.status).toBe('COMPLETED');
      expect(state.isProcessing).toBe(false);
      expect(state.error).toBeNull();
      expect(mockQuery).toHaveBeenCalledTimes(1);
    });

    it('resolves on FAILED status with error message', async () => {
      mockQuery.mockResolvedValueOnce({
        data: {
          order: {
            id: 'order-123',
            eventId: 'event-456',
            totalAmount: 5000,
            currency: 'EUR',
            status: 'FAILED',
            clientSecret: 'pi_secret',
            tickets: [],
          },
        },
      });

      await usePurchaseStore.getState().pollStatus();

      const state = usePurchaseStore.getState();
      expect(state.currentOrder?.status).toBe('FAILED');
      expect(state.isProcessing).toBe(false);
      expect(state.error).toBe('Order FAILED');
    });

    it('polls multiple times until terminal status', async () => {
      // First two responses are PENDING, third is COMPLETED
      mockQuery
        .mockResolvedValueOnce({
          data: { order: { id: 'order-123', eventId: 'event-456', totalAmount: 5000, currency: 'EUR', status: 'PENDING', clientSecret: 'pi_secret', tickets: [] } },
        })
        .mockResolvedValueOnce({
          data: { order: { id: 'order-123', eventId: 'event-456', totalAmount: 5000, currency: 'EUR', status: 'PROCESSING', clientSecret: 'pi_secret', tickets: [] } },
        })
        .mockResolvedValueOnce({
          data: { order: { id: 'order-123', eventId: 'event-456', totalAmount: 5000, currency: 'EUR', status: 'COMPLETED', clientSecret: 'pi_secret', tickets: [{ id: 't1' }] } },
        });

      const pollPromise = usePurchaseStore.getState().pollStatus();

      // Advance timers to allow polls
      await jest.advanceTimersByTimeAsync(2000); // after 1st poll
      await jest.advanceTimersByTimeAsync(2000); // after 2nd poll
      await jest.advanceTimersByTimeAsync(2000); // after 3rd poll

      await pollPromise;

      expect(mockQuery).toHaveBeenCalledTimes(3);
      expect(usePurchaseStore.getState().currentOrder?.status).toBe('COMPLETED');
    });

    it('throws timeout error after 30 attempts', async () => {
      // All 30 responses are PENDING
      for (let i = 0; i < 30; i++) {
        mockQuery.mockResolvedValueOnce({
          data: {
            order: {
              id: 'order-123',
              eventId: 'event-456',
              totalAmount: 5000,
              currency: 'EUR',
              status: 'PENDING',
              clientSecret: 'pi_secret',
              tickets: [],
            },
          },
        });
      }

      let errorThrown: Error | null = null;
      const pollPromise = usePurchaseStore.getState().pollStatus().catch((err: Error) => {
        errorThrown = err;
      });

      // Advance timers enough for all 30 polls
      await jest.runAllTimersAsync();
      await pollPromise;

      expect(errorThrown).not.toBeNull();
      expect(errorThrown!.message).toMatch(/timeout/i);
      expect(mockQuery).toHaveBeenCalledTimes(30);
      const state = usePurchaseStore.getState();
      expect(state.isProcessing).toBe(false);
      expect(state.error).toContain('Timeout');
    });

    it('throws error when no active order exists', async () => {
      usePurchaseStore.setState({ currentOrder: null });

      await expect(
        usePurchaseStore.getState().pollStatus(),
      ).rejects.toThrow('No active order to poll');
    });
  });

  // ─── confirmPayment ───────────────────────────────────────────────────────

  describe('confirmPayment()', () => {
    it('triggers pollStatus on success', async () => {
      usePurchaseStore.setState({
        currentOrder: {
          id: 'order-123',
          eventId: 'event-456',
          status: 'PENDING',
          totalAmount: 5000,
          currency: 'EUR',
          clientSecret: 'pi_secret',
          items: [],
          createdAt: new Date().toISOString(),
        },
      });

      mockQuery.mockResolvedValueOnce({
        data: {
          order: {
            id: 'order-123',
            eventId: 'event-456',
            totalAmount: 5000,
            currency: 'EUR',
            status: 'COMPLETED',
            clientSecret: 'pi_secret',
            tickets: [{ id: 'ticket-1' }],
          },
        },
      });

      await usePurchaseStore.getState().confirmPayment();

      expect(mockQuery).toHaveBeenCalledTimes(1);
      expect(usePurchaseStore.getState().currentOrder?.status).toBe('COMPLETED');
    });

    it('sets error when no active order exists', async () => {
      usePurchaseStore.setState({ currentOrder: null });

      await usePurchaseStore.getState().confirmPayment();

      expect(usePurchaseStore.getState().error).toBe('No active order to confirm');
    });
  });

  // ─── reset ────────────────────────────────────────────────────────────────

  describe('reset()', () => {
    it('clears all state', () => {
      usePurchaseStore.setState({
        currentOrder: {
          id: 'order-123',
          eventId: 'event-456',
          status: 'COMPLETED',
          totalAmount: 5000,
          currency: 'EUR',
          clientSecret: 'pi_secret',
          items: [{ ticketTypeId: 'type-1', ticketTypeName: 'VIP', quantity: 2, unitPrice: 2500 }],
          createdAt: new Date().toISOString(),
        },
        selectedItems: { 'type-1': 2 },
        isProcessing: true,
        error: 'Some error',
      });

      usePurchaseStore.getState().reset();

      const state = usePurchaseStore.getState();
      expect(state.currentOrder).toBeNull();
      expect(state.selectedItems).toEqual({});
      expect(state.isProcessing).toBe(false);
      expect(state.error).toBeNull();
    });
  });
});
