/**
 * Local SQLite store for offline scans.
 *
 * Two responsibilities:
 *   1. Record every successful offline scan so that a re-scan during the
 *      same offline window returns ALREADY_USED instead of VALID.
 *   2. Queue pending scans for `/api/scanner/sync` once we're back online.
 *
 * See SCANNER_BEHAVIOUR.md §4 and §6.
 */
import * as SQLite from 'expo-sqlite';

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

function db(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = SQLite.openDatabaseAsync('zeny_scanner.db').then(async (database) => {
      await database.execAsync(`
        CREATE TABLE IF NOT EXISTS used_tickets (
          hash TEXT PRIMARY KEY,
          ticket_id TEXT NOT NULL,
          event_id TEXT NOT NULL,
          scanned_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS pending_scans (
          id TEXT PRIMARY KEY,
          hash TEXT NOT NULL,
          ticket_id TEXT NOT NULL,
          event_id TEXT NOT NULL,
          token_id TEXT,
          device_id TEXT NOT NULL,
          scanned_at TEXT NOT NULL,
          result TEXT NOT NULL,
          synced INTEGER NOT NULL DEFAULT 0
        );

        CREATE TABLE IF NOT EXISTS scanner_cache (
          id TEXT PRIMARY KEY,
          payload TEXT NOT NULL
        );
      `);
      return database;
    });
  }
  return dbPromise;
}

export interface UsedTicket {
  hash: string;
  ticketId: string;
  eventId: string;
  scannedAt: string;
}

export interface PendingScan {
  id: string;
  hash: string;
  ticketId: string;
  eventId: string;
  tokenId: string | null;
  deviceId: string;
  scannedAt: string;
  result: 'valid' | 'already_used' | 'not_in_cache';
  synced: boolean;
}

// ---------------------------------------------------------------------------
// Used tickets
// ---------------------------------------------------------------------------

export async function recordUsed(entry: UsedTicket): Promise<void> {
  const database = await db();
  await database.runAsync(
    `INSERT OR IGNORE INTO used_tickets (hash, ticket_id, event_id, scanned_at) VALUES (?, ?, ?, ?)`,
    [entry.hash, entry.ticketId, entry.eventId, entry.scannedAt],
  );
}

export async function findUsed(hash: string): Promise<UsedTicket | null> {
  const database = await db();
  const row = await database.getFirstAsync<UsedTicket>(
    `SELECT hash, ticket_id as ticketId, event_id as eventId, scanned_at as scannedAt
     FROM used_tickets WHERE hash = ?`,
    [hash],
  );
  return row ?? null;
}

export async function clearUsed(): Promise<void> {
  const database = await db();
  await database.execAsync(`DELETE FROM used_tickets`);
}

// ---------------------------------------------------------------------------
// Pending scan queue
// ---------------------------------------------------------------------------

export async function enqueueScan(scan: PendingScan): Promise<void> {
  const database = await db();
  await database.runAsync(
    `INSERT OR REPLACE INTO pending_scans
     (id, hash, ticket_id, event_id, token_id, device_id, scanned_at, result, synced)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      scan.id,
      scan.hash,
      scan.ticketId,
      scan.eventId,
      scan.tokenId,
      scan.deviceId,
      scan.scannedAt,
      scan.result,
      scan.synced ? 1 : 0,
    ],
  );
}

export async function getUnsyncedScans(): Promise<PendingScan[]> {
  const database = await db();
  const rows = await database.getAllAsync<{
    id: string;
    hash: string;
    ticketId: string;
    eventId: string;
    tokenId: string | null;
    deviceId: string;
    scannedAt: string;
    result: PendingScan['result'];
    synced: number;
  }>(
    `SELECT id, hash, ticket_id as ticketId, event_id as eventId, token_id as tokenId,
            device_id as deviceId, scanned_at as scannedAt, result, synced
     FROM pending_scans WHERE synced = 0 ORDER BY scanned_at ASC`,
  );
  return rows.map((row) => ({ ...row, synced: row.synced === 1 }));
}

export async function markSynced(ids: string[]): Promise<void> {
  if (ids.length === 0) return;
  const database = await db();
  const placeholders = ids.map(() => '?').join(',');
  await database.runAsync(
    `UPDATE pending_scans SET synced = 1 WHERE id IN (${placeholders})`,
    ids,
  );
}

export async function unsyncedCount(): Promise<number> {
  const database = await db();
  const row = await database.getFirstAsync<{ count: number }>(
    `SELECT COUNT(*) as count FROM pending_scans WHERE synced = 0`,
  );
  return row?.count ?? 0;
}

export async function clearAll(): Promise<void> {
  const database = await db();
  await database.execAsync(`DELETE FROM used_tickets; DELETE FROM pending_scans;`);
}

// ---------------------------------------------------------------------------
// Encrypted scanner cache blob
//
// The activation response includes the AES-256-GCM encrypted hash cache, which
// can be several KB for large events. SecureStore (Android KeyStore) caps
// values at ~2KB, so the already-encrypted blob is stored here in SQLite
// instead. The decryption key never lives here — it is derived from the raw
// scanner token kept in SecureStore.
// ---------------------------------------------------------------------------

export async function saveCacheBlob(payload: string): Promise<void> {
  const database = await db();
  await database.runAsync(
    `INSERT OR REPLACE INTO scanner_cache (id, payload) VALUES ('cache', ?)`,
    [payload],
  );
}

export async function getCacheBlob(): Promise<string | null> {
  const database = await db();
  const row = await database.getFirstAsync<{ payload: string }>(
    `SELECT payload FROM scanner_cache WHERE id = 'cache'`,
  );
  return row?.payload ?? null;
}

export async function clearCacheBlob(): Promise<void> {
  const database = await db();
  await database.execAsync(`DELETE FROM scanner_cache`);
}
