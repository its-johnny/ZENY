/**
 * Property 3: Árbol de decisión offline
 *
 * **Validates: Requirements 8.2, 8.3, 8.4**
 *
 * Para estados de caché y QR payloads arbitrarios, en modo offline:
 *   - hash en caché + no usado → kind: 'valid' (offline: true)
 *   - hash en caché + en used_tickets → kind: 'already_used'
 *   - hash en caché + TOTP caducado → kind: 'invalid' / stale_totp
 *   - hash NO en caché → kind: 'not_in_cache'
 * No es posible ningún otro resultado en este modo cuando el QR es vigente.
 */
import { describe, it, expect, beforeEach, jest } from '@jest/globals';
import * as fc from 'fast-check';

// ---------------------------------------------------------------------------
// Mocks (same as scan-idempotency)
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
        pendingScans.set(id as string, { id, hash, ticket_id, event_id, token_id, device_id, scanned_at, result, synced });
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
        for (const r of pendingScans.values()) if (r.synced === 0) count++;
        return { count };
      }
      return null;
    }),
    getAllAsync: jest.fn(async () => []),
  };
  return {
    openDatabaseAsync: jest.fn(() => Promise.resolve(database)),
  };
});

// ---------------------------------------------------------------------------
import { computeTicketHash, type DecryptedCache } from '@/lib/scanner/cache';
import { useScanner } from '@/lib/scanner/store';
import { clearAll, recordUsed } from '@/lib/scanner/local-log';
import { FIXED_TOTP_SECRET, validTotp } from './__helpers__/scanner-mocks';

const FIXED_PEPPER = 'test-pepper-tree';

function buildCache(eventId: string, entries: { ticketId: string; tierName: string; holderName: string }[]): DecryptedCache {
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

const META = (eventId: string) => ({
  eventId,
  eventName: 'Test Event',
  tokenLabel: 'L1',
  channelToken: 'ch',
  entranceZone: null,
  activatedAt: '2025-01-01T00:00:00Z',
});

describe('Property 3: Árbol de decisión offline', () => {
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

  it('hash in cache + not used → valid (offline)', async () => {
    await fc.assert(
      fc.asyncProperty(fc.uuid(), fc.uuid(), async (ticketId, eventId) => {
        await clearAll();
        const cache = buildCache(eventId, [{ ticketId, tierName: 'GA', holderName: 'Anon' }]);
        useScanner.setState({ meta: META(eventId), cache, connectivity: 'offline' });

        const qr = JSON.stringify({ ticketId, eventId, totp: validTotp() });
        const result = await useScanner.getState().scan(qr);

        expect(result.kind).toBe('valid');
        if (result.kind === 'valid') {
          expect(result.offline).toBe(true);
        }
      }),
      { numRuns: 20 },
    );
  });

  it('hash in cache + in used_tickets → already_used', async () => {
    await fc.assert(
      fc.asyncProperty(fc.uuid(), fc.uuid(), async (ticketId, eventId) => {
        await clearAll();
        const cache = buildCache(eventId, [{ ticketId, tierName: 'GA', holderName: 'Anon' }]);
        const hash = computeTicketHash(ticketId, eventId, FIXED_PEPPER);
        await recordUsed({ hash, ticketId, eventId, scannedAt: '2025-01-01T10:00:00Z' });

        useScanner.setState({ meta: META(eventId), cache, connectivity: 'offline' });

        const qr = JSON.stringify({ ticketId, eventId, totp: validTotp() });
        const result = await useScanner.getState().scan(qr);

        expect(result.kind).toBe('already_used');
      }),
      { numRuns: 20 },
    );
  });

  it('hash NOT in cache → not_in_cache', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.uuid(),
        fc.uuid(),
        fc.uuid(),
        async (ticketIdInCache, ticketIdNotInCache, eventId) => {
          fc.pre(ticketIdInCache !== ticketIdNotInCache);
          await clearAll();
          const cache = buildCache(eventId, [{ ticketId: ticketIdInCache, tierName: 'GA', holderName: 'Anon' }]);
          useScanner.setState({ meta: META(eventId), cache, connectivity: 'offline' });

          const qr = JSON.stringify({ ticketId: ticketIdNotInCache, eventId, totp: validTotp() });
          const result = await useScanner.getState().scan(qr);

          expect(result.kind).toBe('not_in_cache');
        },
      ),
      { numRuns: 20 },
    );
  });

  it('only the three documented results are possible offline', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.uuid(),
        fc.array(fc.uuid(), { minLength: 0, maxLength: 5 }),
        fc.uuid(),
        fc.boolean(),
        async (eventId, cachedTicketIds, scannedTicketId, markUsed) => {
          await clearAll();
          const entries = cachedTicketIds.map((id) => ({ ticketId: id, tierName: 'GA', holderName: 'Anon' }));
          const cache = buildCache(eventId, entries);

          if (markUsed && cachedTicketIds.includes(scannedTicketId)) {
            const hash = computeTicketHash(scannedTicketId, eventId, FIXED_PEPPER);
            await recordUsed({ hash, ticketId: scannedTicketId, eventId, scannedAt: '2025-01-01T10:00:00Z' });
          }

          useScanner.setState({ meta: META(eventId), cache, connectivity: 'offline' });

          const qr = JSON.stringify({ ticketId: scannedTicketId, eventId, totp: validTotp() });
          const result = await useScanner.getState().scan(qr);

          expect(['valid', 'already_used', 'not_in_cache']).toContain(result.kind);
        },
      ),
      { numRuns: 30 },
    );
  });

  it('hash in cache + stale TOTP → invalid/stale_totp', async () => {
    await fc.assert(
      fc.asyncProperty(fc.uuid(), fc.uuid(), async (ticketId, eventId) => {
        await clearAll();
        const cache = buildCache(eventId, [{ ticketId, tierName: 'GA', holderName: 'Anon' }]);
        useScanner.setState({ meta: META(eventId), cache, connectivity: 'offline' });

        const qr = JSON.stringify({ ticketId, eventId, totp: '000000' });
        const result = await useScanner.getState().scan(qr);

        expect(result).toEqual({ kind: 'invalid', reason: 'stale_totp' });
      }),
      { numRuns: 20 },
    );
  });

  it('legacy QR without TOTP is rejected before offline validation', async () => {
    await fc.assert(
      fc.asyncProperty(fc.uuid(), fc.uuid(), async (ticketId, eventId) => {
        await clearAll();
        const cache = buildCache(eventId, [{ ticketId, tierName: 'GA', holderName: 'Anon' }]);
        useScanner.setState({ meta: META(eventId), cache, connectivity: 'offline' });

        const qr = JSON.stringify({ ticketId, eventId });
        const result = await useScanner.getState().scan(qr);

        expect(result).toEqual({ kind: 'invalid', reason: 'malformed_qr' });
      }),
      { numRuns: 20 },
    );
  });
});
