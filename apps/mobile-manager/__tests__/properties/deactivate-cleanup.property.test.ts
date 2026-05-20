/**
 * Property 16: Limpieza completa al desactivar escáner
 *
 * **Validates: Requirement 14.5**
 *
 * Tras llamar a `deactivate()` desde estados arbitrarios del escáner
 * (con caché en memoria, used_tickets y pending_scans en SQLite, datos en
 * SecureStore), el sistema debe quedar completamente limpio:
 *   - store.cache === null
 *   - store.meta === null
 *   - SecureStore: claves del escáner eliminadas
 *   - SQLite: tablas used_tickets y pending_scans vacías
 */
import { describe, it, expect, beforeEach, jest } from '@jest/globals';
import * as fc from 'fast-check';

// SecureStore mock that exposes its internal store via __getStore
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
    __store: store,
  };
});

jest.mock('expo-crypto', () => ({
  randomUUID: () => 'test-uuid-' + Math.random().toString(36).slice(2),
}));

jest.mock('@/lib/scanner/api', () => ({
  ScannerApiError: class ScannerApiError extends Error {
    status: number;
    constructor(status: number, msg: string) {
      super(msg);
      this.status = status;
    }
  },
  activateScanner: jest.fn(),
  verifyScan: jest.fn(),
  syncScans: jest.fn(),
  refreshCache: jest.fn(),
}));

jest.mock('@/lib/scanner/master-key', () => ({
  getMasterKey: jest.fn(() => new Uint8Array(32).fill(7)),
}));

jest.mock('@/lib/scanner/channel', () => ({
  connectScannerChannel: jest.fn(() => ({ disconnect: jest.fn() })),
}));

// SQLite mock that exposes its internal Maps via __used and __pending
jest.mock('expo-sqlite', () => {
  const usedTickets = new Map<string, Record<string, unknown>>();
  const pendingScans = new Map<string, Record<string, unknown>>();
  const database = {
    execAsync: jest.fn(async (sql: string) => {
      if (/DELETE FROM used_tickets/i.test(sql)) usedTickets.clear();
      if (/DELETE FROM pending_scans/i.test(sql)) pendingScans.clear();
    }),
    runAsync: jest.fn(async (sql: string, params: unknown[] = []) => {
      if (/INSERT OR IGNORE INTO used_tickets/i.test(sql)) {
        const [hash, ticket_id, event_id, scanned_at] = params as string[];
        if (!usedTickets.has(hash)) usedTickets.set(hash, { hash, ticket_id, event_id, scanned_at });
      } else if (/INSERT OR REPLACE INTO pending_scans/i.test(sql)) {
        const [id, hash, ticket_id, event_id, token_id, device_id, scanned_at, result, synced] = params as unknown[];
        pendingScans.set(id as string, {
          id, hash, ticket_id, event_id, token_id, device_id, scanned_at, result, synced,
        });
      }
    }),
    getFirstAsync: jest.fn(async (sql: string, params: unknown[] = []) => {
      if (/FROM used_tickets WHERE hash/i.test(sql)) {
        const [hash] = params as string[];
        const row = usedTickets.get(hash);
        return row
          ? { hash: row.hash, ticketId: row.ticket_id, eventId: row.event_id, scannedAt: row.scanned_at }
          : null;
      }
      if (/COUNT\(\*\)/i.test(sql)) {
        let count = 0;
        for (const r of pendingScans.values()) if (r.synced === 0) count++;
        return { count };
      }
      return null;
    }),
    getAllAsync: jest.fn(async () => []),
  };
  return {
    openDatabaseAsync: jest.fn(() => Promise.resolve(database)),
    __used: usedTickets,
    __pending: pendingScans,
  };
});

import * as SecureStore from 'expo-secure-store';
import * as SQLite from 'expo-sqlite';
import {
  computeTicketHash,
  saveActivation,
  type DecryptedCache,
  type ScannerMeta,
} from '@/lib/scanner/cache';
import { useScanner } from '@/lib/scanner/store';
import { recordUsed, enqueueScan } from '@/lib/scanner/local-log';

const SECURE_STORE_INTERNAL = (SecureStore as unknown as { __store: Map<string, string> }).__store;
const SQLITE_USED = (SQLite as unknown as { __used: Map<string, unknown> }).__used;
const SQLITE_PENDING = (SQLite as unknown as { __pending: Map<string, unknown> }).__pending;

const SCANNER_KEYS = [
  'zeny_scanner_token_v1',
  'zeny_scanner_cache_v1',
  'zeny_scanner_meta_v1',
];

function buildCache(eventId: string, entries: number): DecryptedCache {
  return {
    eventId,
    eventName: 'Test Event',
    venueLabel: 'Venue',
    tokenLabel: 'L1',
    tokenPrefix: 'TEST',
    entranceZone: null,
    entries: Array.from({ length: entries }).map((_, i) => ({
      hash: computeTicketHash(`ticket-${i}`, eventId, 'pepper'),
      tierName: 'GA',
      holderName: `Holder ${i}`,
      isTransferred: false,
    })),
    generatedAt: '2025-01-01T00:00:00Z',
    validUntil: '2025-12-31T23:59:59Z',
    schemaVersion: '1',
    pepper: 'pepper',
  };
}

const META = (eventId: string): ScannerMeta => ({
  eventId,
  eventName: 'Test Event',
  tokenLabel: 'L1',
  channelToken: 'channel-token',
  entranceZone: null,
  activatedAt: '2025-01-01T00:00:00Z',
});

describe('Property 16: Limpieza completa al desactivar escáner', () => {
  beforeEach(() => {
    SECURE_STORE_INTERNAL.clear();
    SQLITE_USED.clear();
    SQLITE_PENDING.clear();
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

  it('clears store, SecureStore and SQLite state for arbitrary scanner states', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.uuid(),
        fc.integer({ min: 0, max: 5 }), // entries in cache
        fc.integer({ min: 0, max: 5 }), // used_tickets count
        fc.integer({ min: 0, max: 5 }), // pending_scans count
        async (eventId, entriesCount, usedCount, pendingCount) => {
          // Reset state per run
          SECURE_STORE_INTERNAL.clear();
          SQLITE_USED.clear();
          SQLITE_PENDING.clear();

          // Pre-populate scanner state
          const cache = buildCache(eventId, entriesCount);
          const meta = META(eventId);
          await saveActivation('TOKEN1', JSON.stringify({ v: '1', iv: '', ct: '', tag: '' }), meta);

          for (let i = 0; i < usedCount; i++) {
            await recordUsed({
              hash: computeTicketHash(`used-${i}`, eventId, 'pepper'),
              ticketId: `used-${i}`,
              eventId,
              scannedAt: '2025-01-01T10:00:00Z',
            });
          }
          for (let i = 0; i < pendingCount; i++) {
            await enqueueScan({
              id: `pending-${i}`,
              hash: computeTicketHash(`pend-${i}`, eventId, 'pepper'),
              ticketId: `pend-${i}`,
              eventId,
              tokenId: 'L1',
              deviceId: 'dev',
              scannedAt: '2025-01-01T10:00:00Z',
              result: 'valid',
              synced: false,
            });
          }

          useScanner.setState({
            meta,
            cache,
            connectivity: 'online',
            pendingCount,
            scannedCount: 0,
            channel: { disconnect: jest.fn() },
          });

          // Sanity: state pre-deactivate is non-empty
          expect(useScanner.getState().cache).not.toBeNull();
          expect(useScanner.getState().meta).not.toBeNull();

          // Act
          await useScanner.getState().deactivate();

          // Store cleaned
          const state = useScanner.getState();
          expect(state.cache).toBeNull();
          expect(state.meta).toBeNull();
          expect(state.channel).toBeNull();
          expect(state.pendingCount).toBe(0);
          expect(state.scannedCount).toBe(0);
          expect(state.lastResult).toEqual({ kind: 'idle' });

          // SecureStore cleaned
          for (const key of SCANNER_KEYS) {
            expect(SECURE_STORE_INTERNAL.get(key)).toBeUndefined();
          }

          // SQLite cleaned
          expect(SQLITE_USED.size).toBe(0);
          expect(SQLITE_PENDING.size).toBe(0);
        },
      ),
      { numRuns: 20 },
    );
  });
});
