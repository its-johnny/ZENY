/**
 * Property 1: Idempotencia de escaneo
 *
 * **Validates: Requirements 8.6, 8.3**
 *
 * Para tickets arbitrarios pre-poblados en la caché, dos escaneos consecutivos
 * del mismo QR (en modo offline) deben producir:
 *   1) primer scan → kind: 'valid'
 *   2) segundo scan → kind: 'already_used'
 */
import { describe, it, expect, beforeEach, jest } from '@jest/globals';
import * as fc from 'fast-check';

// ---------------------------------------------------------------------------
// Mocks
// ---------------------------------------------------------------------------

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
    __reset: () => store.clear(),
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

// In-memory SQLite mock
jest.mock('expo-sqlite', () => {
  const usedTickets = new Map<string, { hash: string; ticket_id: string; event_id: string; scanned_at: string }>();
  const pendingScans = new Map<string, Record<string, unknown>>();

  const database = {
    execAsync: jest.fn(async (sql: string) => {
      if (/DELETE FROM used_tickets/i.test(sql)) usedTickets.clear();
      if (/DELETE FROM pending_scans/i.test(sql)) pendingScans.clear();
    }),
    runAsync: jest.fn(async (sql: string, params: unknown[] = []) => {
      if (/INSERT OR IGNORE INTO used_tickets/i.test(sql)) {
        const [hash, ticket_id, event_id, scanned_at] = params as string[];
        if (!usedTickets.has(hash)) {
          usedTickets.set(hash, { hash, ticket_id, event_id, scanned_at });
        }
      } else if (/INSERT OR REPLACE INTO pending_scans/i.test(sql)) {
        const [id, hash, ticket_id, event_id, token_id, device_id, scanned_at, result, synced] = params as unknown[];
        pendingScans.set(id as string, { id, hash, ticket_id, event_id, token_id, device_id, scanned_at, result, synced });
      } else if (/UPDATE pending_scans SET synced = 1/i.test(sql)) {
        for (const id of params as string[]) {
          const row = pendingScans.get(id);
          if (row) row.synced = 1;
        }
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
      if (/COUNT\(\*\) as count FROM pending_scans/i.test(sql)) {
        let count = 0;
        for (const row of pendingScans.values()) if (row.synced === 0) count++;
        return { count };
      }
      return null;
    }),
    getAllAsync: jest.fn(async () => {
      const out: Record<string, unknown>[] = [];
      for (const row of pendingScans.values()) {
        if (row.synced === 0) {
          out.push({
            id: row.id,
            hash: row.hash,
            ticketId: row.ticket_id,
            eventId: row.event_id,
            tokenId: row.token_id,
            deviceId: row.device_id,
            scannedAt: row.scanned_at,
            result: row.result,
            synced: row.synced,
          });
        }
      }
      return out;
    }),
  };

  return {
    openDatabaseAsync: jest.fn(() => Promise.resolve(database)),
    __reset: () => {
      usedTickets.clear();
      pendingScans.clear();
    },
    __database: database,
  };
});

// ---------------------------------------------------------------------------
// Imports after mocks
// ---------------------------------------------------------------------------
import { computeTicketHash, type DecryptedCache } from '@/lib/scanner/cache';
import { useScanner } from '@/lib/scanner/store';
import { clearAll } from '@/lib/scanner/local-log';
import { FIXED_TOTP_SECRET, validTotp } from './__helpers__/scanner-mocks';

const FIXED_PEPPER = 'test-pepper-123';

function makeCache(eventId: string, entries: { ticketId: string; tierName: string; holderName: string }[]): DecryptedCache {
  return {
    eventId,
    eventName: 'Test Event',
    venueLabel: 'Venue',
    tokenLabel: 'L1',
    tokenPrefix: 'TEST',
    entranceZone: null,
    entries: entries.map((t) => ({
      hash: computeTicketHash(t.ticketId, eventId, FIXED_PEPPER),
      totpSecret: FIXED_TOTP_SECRET,
      tierName: t.tierName,
      holderName: t.holderName,
      isTransferred: false,
    })),
    generatedAt: '2025-01-01T00:00:00Z',
    validUntil: '2025-12-31T23:59:59Z',
    schemaVersion: '1',
    pepper: FIXED_PEPPER,
  };
}

describe('Property 1: Idempotencia de escaneo (offline)', () => {
  beforeEach(async () => {
    await clearAll();
    useScanner.setState({
      meta: null,
      cache: null,
      lastResult: { kind: 'idle' },
      connectivity: 'offline',
      pendingCount: 0,
      initialising: false,
      channel: null,
      scannedCount: 0,
    });
  });

  it('first scan returns valid; second scan with same QR returns already_used', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.uuid(),
        fc.uuid(),
        fc.string({ minLength: 1, maxLength: 16 }),
        fc.string({ minLength: 1, maxLength: 32 }),
        async (ticketId, eventId, tierName, holderName) => {
          await clearAll();
          const cache = makeCache(eventId, [{ ticketId, tierName, holderName }]);
          useScanner.setState({
            meta: {
              eventId,
              eventName: 'Test Event',
              tokenLabel: 'L1',
              channelToken: 'channel-token',
              entranceZone: null,
              activatedAt: '2025-01-01T00:00:00Z',
            },
            cache,
            connectivity: 'offline',
            lastResult: { kind: 'idle' },
            scannedCount: 0,
            pendingCount: 0,
          });

          const qr = JSON.stringify({ ticketId, eventId, totp: validTotp() });
          const first = await useScanner.getState().scan(qr);
          const second = await useScanner.getState().scan(qr);

          expect(first.kind).toBe('valid');
          expect(second.kind).toBe('already_used');
        },
      ),
      { numRuns: 25 },
    );
  });
});
