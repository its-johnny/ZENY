/**
 * Property 10: Consistencia de caché ante eventos del canal
 *
 * **Validates: Requirements 10.1, 10.2**
 *
 * Tras aplicar una secuencia de eventos del canal Phoenix
 * (`ticket:invalidated` elimina por hash, `ticket:added` añade entrada),
 * los escaneos posteriores deben reflejar el estado actualizado de la caché.
 *
 * El test reproduce los transforms exactos que aplica `subscribeChannel` en
 * `lib/scanner/store.ts` directamente sobre el state del store mediante
 * `useScanner.setState`. Esto evita simular Phoenix Socket completo y se
 * mantiene fiel a la semántica del handler real.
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
        const [id] = params as string[];
        pendingScans.set(id, { id, params });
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
      if (/COUNT\(\*\)/i.test(sql)) return { count: 0 };
      return null;
    }),
    getAllAsync: jest.fn(async () => []),
  };
  return { openDatabaseAsync: jest.fn(() => Promise.resolve(database)) };
});

import {
  computeTicketHash,
  type DecryptedCache,
  type TicketHashEntry,
} from '@/lib/scanner/cache';
import { useScanner } from '@/lib/scanner/store';
import { clearAll } from '@/lib/scanner/local-log';
import { FIXED_TOTP_SECRET, validTotp } from './__helpers__/scanner-mocks';

const PEPPER = 'channel-pepper';

function buildCache(eventId: string, entries: TicketHashEntry[]): DecryptedCache {
  return {
    eventId,
    eventName: 'Channel Event',
    venueLabel: 'Venue',
    tokenLabel: 'L1',
    tokenPrefix: 'TEST',
    entranceZone: null,
    entries,
    generatedAt: '2025-01-01T00:00:00Z',
    validUntil: '2025-12-31T23:59:59Z',
    schemaVersion: '1',
    pepper: PEPPER,
  };
}

const META = (eventId: string) => ({
  eventId,
  eventName: 'Channel Event',
  tokenLabel: 'L1',
  channelToken: 'ch',
  entranceZone: null,
  activatedAt: '2025-01-01T00:00:00Z',
});

/**
 * Mirror of the `ticketInvalidated` handler in `subscribeChannel`
 * (lib/scanner/store.ts).
 */
function applyTicketInvalidated(hash: string): void {
  const cache = useScanner.getState().cache;
  if (!cache) return;
  useScanner.setState({
    cache: { ...cache, entries: cache.entries.filter((e) => e.hash !== hash) },
  });
}

/**
 * Mirror of the `ticketAdded` handler in `subscribeChannel`
 * (lib/scanner/store.ts).
 */
function applyTicketAdded(entry: TicketHashEntry): void {
  const cache = useScanner.getState().cache;
  if (!cache) return;
  if (cache.entries.some((e) => e.hash === entry.hash)) return;
  useScanner.setState({
    cache: { ...cache, entries: [...cache.entries, entry] },
  });
}

describe('Property 10: Consistencia de caché ante eventos del canal', () => {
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

  it('after ticket:invalidated(hash) → scanning that hash returns not_in_cache', async () => {
    await fc.assert(
      fc.asyncProperty(fc.uuid(), fc.uuid(), async (ticketId, eventId) => {
        await clearAll();
        const hash = computeTicketHash(ticketId, eventId, PEPPER);
        const cache = buildCache(eventId, [
          { hash, totpSecret: FIXED_TOTP_SECRET, tierName: 'GA', holderName: 'Anon', isTransferred: false },
        ]);
        useScanner.setState({ meta: META(eventId), cache, connectivity: 'offline' });

        // Simulate Phoenix Channel event
        applyTicketInvalidated(hash);

        const qr = JSON.stringify({ ticketId, eventId, totp: validTotp() });
        const result = await useScanner.getState().scan(qr);

        expect(result.kind).toBe('not_in_cache');
      }),
      { numRuns: 25 },
    );
  });

  it('after ticket:added(entry) → scanning that hash returns valid', async () => {
    await fc.assert(
      fc.asyncProperty(fc.uuid(), fc.uuid(), async (ticketId, eventId) => {
        await clearAll();
        // Initial cache is empty
        const cache = buildCache(eventId, []);
        useScanner.setState({ meta: META(eventId), cache, connectivity: 'offline' });

        const hash = computeTicketHash(ticketId, eventId, PEPPER);
        applyTicketAdded({
          hash,
          totpSecret: FIXED_TOTP_SECRET,
          tierName: 'GA',
          holderName: 'New Holder',
          isTransferred: false,
        });

        const qr = JSON.stringify({ ticketId, eventId, totp: validTotp() });
        const result = await useScanner.getState().scan(qr);

        expect(result.kind).toBe('valid');
        if (result.kind === 'valid') {
          expect(result.holderName).toBe('New Holder');
          expect(result.offline).toBe(true);
        }
      }),
      { numRuns: 25 },
    );
  });

  it('arbitrary sequences of channel events leave cache consistent with scans', async () => {
    type Event =
      | { type: 'invalidate'; ticketId: string }
      | { type: 'add'; ticketId: string };

    await fc.assert(
      fc.asyncProperty(
        fc.uuid(),
        fc.array(fc.uuid(), { minLength: 1, maxLength: 5 }),
        fc.array(
          fc.tuple(
            fc.constantFrom<'invalidate' | 'add'>('invalidate', 'add'),
            fc.nat({ max: 4 }),
          ),
          { minLength: 0, maxLength: 8 },
        ),
        async (eventId, ticketIds, eventTuples) => {
          await clearAll();
          const initialEntries: TicketHashEntry[] = ticketIds.map((tid) => ({
            hash: computeTicketHash(tid, eventId, PEPPER),
            totpSecret: FIXED_TOTP_SECRET,
            tierName: 'GA',
            holderName: 'Anon',
            isTransferred: false,
          }));
          const cache = buildCache(eventId, initialEntries);
          useScanner.setState({ meta: META(eventId), cache, connectivity: 'offline' });

          // Track expected hash set in cache
          const expectedHashes = new Set<string>(initialEntries.map((e) => e.hash));

          for (const [type, idx] of eventTuples) {
            const ticketId = ticketIds[idx % ticketIds.length];
            const hash = computeTicketHash(ticketId, eventId, PEPPER);
            if (type === 'invalidate') {
              applyTicketInvalidated(hash);
              expectedHashes.delete(hash);
            } else {
              applyTicketAdded({ hash, totpSecret: FIXED_TOTP_SECRET, tierName: 'GA', holderName: 'Anon', isTransferred: false });
              expectedHashes.add(hash);
            }
          }

          // For each ticket, scanning should match expected membership.
          for (const ticketId of ticketIds) {
            const hash = computeTicketHash(ticketId, eventId, PEPPER);
            const qr = JSON.stringify({ ticketId, eventId, totp: validTotp() });
            const result = await useScanner.getState().scan(qr);

            if (expectedHashes.has(hash)) {
              // Was in cache — could be valid (first scan) or already_used (subsequent).
              expect(['valid', 'already_used']).toContain(result.kind);
            } else {
              expect(result.kind).toBe('not_in_cache');
            }
          }
        },
      ),
      { numRuns: 15 },
    );
  });
});
