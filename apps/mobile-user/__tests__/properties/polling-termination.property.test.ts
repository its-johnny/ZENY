import { describe, it, expect, beforeEach, jest, afterEach } from '@jest/globals';
import * as fc from 'fast-check';

/**
 * Property 12: Terminación del polling de orden
 *
 * Validates: Requirement 4.3
 *
 * Verifica que el polling SIEMPRE termina:
 * - Cuando el status es terminal (COMPLETED/FAILED/paid/failed/cancelled/expired)
 * - O después de 30 intentos (timeout)
 * - El polling NUNCA continúa indefinidamente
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

// All possible order statuses
const terminalStatuses = ['COMPLETED', 'FAILED', 'CANCELLED', 'paid', 'failed', 'cancelled', 'expired'] as const;
const nonTerminalStatuses = ['PENDING', 'PROCESSING', 'pending', 'processing'] as const;
const allStatuses = [...terminalStatuses, ...nonTerminalStatuses] as const;

function resetStoreWithOrder() {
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
    selectedItems: {},
    isProcessing: false,
    error: null,
  });
}

function makeOrderResponse(status: string) {
  return {
    data: {
      order: {
        id: 'order-123',
        eventId: 'event-456',
        totalAmount: 5000,
        currency: 'EUR',
        status,
        clientSecret: 'pi_secret',
        tickets: [],
      },
    },
  };
}

describe('Property 12: Terminación del polling de orden', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.clearAllMocks();
    resetStoreWithOrder();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('polling terminates when a terminal status is received at any position in the sequence', async () => {
    // Generate test cases synchronously, then run them async
    const testCases = fc.sample(
      fc.tuple(
        fc.array(fc.constantFrom(...nonTerminalStatuses), { minLength: 0, maxLength: 29 }),
        fc.constantFrom(...terminalStatuses),
      ),
      50,
    );

    for (const [nonTerminalResponses, terminalStatus] of testCases) {
      jest.clearAllMocks();
      resetStoreWithOrder();

      // Set up mock responses: non-terminal statuses then terminal
      const responses = [...nonTerminalResponses, terminalStatus];
      responses.forEach((status) => {
        mockQuery.mockResolvedValueOnce(makeOrderResponse(status));
      });

      let resolved = false;
      let rejected = false;

      const pollPromise = usePurchaseStore.getState().pollStatus();
      pollPromise.then(() => { resolved = true; }).catch(() => { rejected = true; });

      // Advance timers enough for all polls
      await jest.runAllTimersAsync();

      // Polling must have terminated (either resolved or rejected)
      expect(resolved || rejected).toBe(true);
      // Total queries should equal responses.length (terminates at terminal status)
      expect(mockQuery).toHaveBeenCalledTimes(responses.length);
    }
  });

  it('polling terminates after exactly 30 attempts when no terminal status is received', async () => {
    const testCases = fc.sample(
      fc.array(fc.constantFrom(...nonTerminalStatuses), { minLength: 30, maxLength: 40 }),
      20,
    );

    for (const statusSequence of testCases) {
      jest.clearAllMocks();
      resetStoreWithOrder();

      // Set up 30 non-terminal responses
      for (let i = 0; i < 30; i++) {
        mockQuery.mockResolvedValueOnce(makeOrderResponse(statusSequence[i]));
      }

      let rejected = false;
      let errorMessage = '';

      const pollPromise = usePurchaseStore.getState().pollStatus();
      pollPromise.catch((err: Error) => {
        rejected = true;
        errorMessage = err.message;
      });

      // Advance timers for all 30 polls
      await jest.runAllTimersAsync();

      // Must have thrown timeout error
      expect(rejected).toBe(true);
      expect(errorMessage).toContain('timeout');
      // Exactly 30 queries made
      expect(mockQuery).toHaveBeenCalledTimes(30);
    }
  });

  it('polling never exceeds 30 query attempts regardless of response pattern', async () => {
    const testCases = fc.sample(
      fc.array(fc.constantFrom(...allStatuses), { minLength: 1, maxLength: 50 }),
      50,
    );

    for (const statusSequence of testCases) {
      jest.clearAllMocks();
      resetStoreWithOrder();

      statusSequence.forEach((status) => {
        mockQuery.mockResolvedValueOnce(makeOrderResponse(status));
      });

      const pollPromise = usePurchaseStore.getState().pollStatus();
      pollPromise.then(() => {}).catch(() => {});

      await jest.runAllTimersAsync();

      // Never more than 30 queries
      const callCount = mockQuery.mock.calls.length;
      expect(callCount).toBeLessThanOrEqual(30);
      // Must have made at least 1 query
      expect(callCount).toBeGreaterThanOrEqual(1);
    }
  });
});
