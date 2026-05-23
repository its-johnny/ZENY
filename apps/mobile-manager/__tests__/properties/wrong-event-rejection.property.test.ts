/**
 * Property 9: Rechazo de evento incorrecto
 *
 * **Validates: Requirement 7.5**
 *
 * Para QR payloads donde el `eventId` difiere del `meta.eventId` activo,
 * `scan()` debe retornar `{ kind: 'invalid', reason: 'wrong_event' }`
 * SIN realizar ninguna llamada de red (verifyScan no debe ser invocado).
 */
import { describe, it, expect, beforeEach, jest } from '@jest/globals';
import * as fc from 'fast-check';

jest.mock('expo-secure-store', () => {
  const store = new Map<string, string>();
  return {
    getItemAsync: jest.fn((key: string) => Promise.resolve(store.get(key) ?? null)),
    setItemAsync: jest.fn((key: string, value: string) => {
      store.set(key, value);
      return Promise.resolve();
    }),
    deleteItemAsync: jest.fn((key: string) => {
      store.delete(key);
      return Promise.resolve();
    }),
  };
});

jest.mock('expo-crypto', () => ({
  randomUUID: () => 'test-uuid-' + Math.random().toString(36).slice(2),
}));

const mockVerifyScan = jest.fn();
const mockActivateScanner = jest.fn();
const mockSyncScans = jest.fn();
const mockRefreshCache = jest.fn();

jest.mock('@/lib/scanner/api', () => ({
  ScannerApiError: class ScannerApiError extends Error {
    status: number;
    constructor(status: number, msg: string) {
      super(msg);
      this.status = status;
    }
  },
  activateScanner: (...args: unknown[]) => mockActivateScanner(...args),
  verifyScan: (...args: unknown[]) => mockVerifyScan(...args),
  syncScans: (...args: unknown[]) => mockSyncScans(...args),
  refreshCache: (...args: unknown[]) => mockRefreshCache(...args),
}));

jest.mock('@/lib/scanner/master-key', () => ({
  getMasterKey: jest.fn(() => new Uint8Array(32).fill(7)),
}));

jest.mock('@/lib/scanner/channel', () => ({
  connectScannerChannel: jest.fn(() => ({ disconnect: jest.fn() })),
}));

jest.mock('expo-sqlite', () => {
  const usedTickets = new Map<string, Record<string, unknown>>();
  const pendingScans = new Map<string, Record<string, unknown>>();
  const database = {
    execAsync: jest.fn(async () => undefined),
    runAsync: jest.fn(async () => undefined),
    getFirstAsync: jest.fn(async () => null),
    getAllAsync: jest.fn(async () => []),
  };
  return {
    openDatabaseAsync: jest.fn(() => Promise.resolve(database)),
  };
});

import type { DecryptedCache } from '@/lib/scanner/cache';
import { useScanner } from '@/lib/scanner/store';

const SAMPLE_CACHE = (eventId: string): DecryptedCache => ({
  eventId,
  eventName: 'Active Event',
  venueLabel: 'Venue',
  tokenLabel: 'L1',
  tokenPrefix: 'TEST',
  entranceZone: null,
  entries: [],
  generatedAt: '2025-01-01T00:00:00Z',
  validUntil: '2025-12-31T23:59:59Z',
  schemaVersion: '1',
  pepper: 'pepper',
});

describe('Property 9: Rechazo de evento incorrecto', () => {
  beforeEach(() => {
    mockVerifyScan.mockReset();
    mockActivateScanner.mockReset();
    mockSyncScans.mockReset();
    mockRefreshCache.mockReset();

    useScanner.setState({
      meta: null,
      cache: null,
      lastResult: { kind: 'idle' },
      connectivity: 'online',
      pendingCount: 0,
      initialising: false,
      channel: null,
      scannedCount: 0,
    });
  });

  it('returns invalid/wrong_event without calling verifyScan when eventIds differ', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.uuid(),
        fc.uuid(),
        fc.uuid(),
        async (activeEventId, otherEventId, ticketId) => {
          fc.pre(activeEventId !== otherEventId);
          mockVerifyScan.mockReset();

          useScanner.setState({
            meta: {
              eventId: activeEventId,
              eventName: 'Active Event',
              tokenLabel: 'L1',
              channelToken: 'ch',
              entranceZone: null,
              activatedAt: '2025-01-01T00:00:00Z',
            },
            cache: SAMPLE_CACHE(activeEventId),
            connectivity: 'online',
          });

          const qr = JSON.stringify({ ticketId, eventId: otherEventId, totp: '123456' });
          const result = await useScanner.getState().scan(qr);

          expect(result).toEqual({ kind: 'invalid', reason: 'wrong_event' });
          expect(mockVerifyScan).not.toHaveBeenCalled();
        },
      ),
      { numRuns: 30 },
    );
  });

  it('does not contact the network in offline mode either when wrong event', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.uuid(),
        fc.uuid(),
        fc.uuid(),
        async (activeEventId, otherEventId, ticketId) => {
          fc.pre(activeEventId !== otherEventId);
          mockVerifyScan.mockReset();

          useScanner.setState({
            meta: {
              eventId: activeEventId,
              eventName: 'Active Event',
              tokenLabel: 'L1',
              channelToken: 'ch',
              entranceZone: null,
              activatedAt: '2025-01-01T00:00:00Z',
            },
            cache: SAMPLE_CACHE(activeEventId),
            connectivity: 'offline',
          });

          const qr = JSON.stringify({ ticketId, eventId: otherEventId, totp: '123456' });
          const result = await useScanner.getState().scan(qr);

          expect(result.kind).toBe('invalid');
          if (result.kind === 'invalid') {
            expect(result.reason).toBe('wrong_event');
          }
          expect(mockVerifyScan).not.toHaveBeenCalled();
        },
      ),
      { numRuns: 30 },
    );
  });
});
