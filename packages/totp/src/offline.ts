/**
 * Offline scan queue management.
 *
 * When the scanner is offline, scans are queued locally and synced
 * to the server when connectivity is restored.
 *
 * See SCANNER_BEHAVIOUR.md §6 for sync queue specification.
 */

export interface PendingScan {
  id: string;
  hash: string;
  ticketId: string;
  eventId: string;
  tokenId: string;
  deviceId: string;
  scannedAt: Date;
  result: 'valid' | 'already_used' | 'not_in_cache';
  synced: boolean;
}

export interface SyncResult {
  id: string;
  result: 'confirmed' | 'conflict' | 'rejected';
}

export interface ConflictEvent {
  id: string;
  ticketId: string;
  conflictingTokenId: string;
  conflictingTimestamp: Date;
}

/**
 * Creates a new pending scan entry.
 */
export function createPendingScan(params: {
  hash: string;
  ticketId: string;
  eventId: string;
  tokenId: string;
  deviceId: string;
  result: PendingScan['result'];
}): PendingScan {
  return {
    id: generateUUID(),
    hash: params.hash,
    ticketId: params.ticketId,
    eventId: params.eventId,
    tokenId: params.tokenId,
    deviceId: params.deviceId,
    scannedAt: new Date(),
    result: params.result,
    synced: false,
  };
}

/**
 * Checks if a ticket hash has already been scanned locally.
 *
 * Used for offline deduplication before the sync happens.
 */
export function isAlreadyScannedLocally(
  queue: PendingScan[],
  hash: string
): PendingScan | undefined {
  return queue.find(
    (scan) => scan.hash === hash && scan.result === 'valid'
  );
}

/**
 * Gets all unsynced scans from the queue.
 */
export function getUnsyncedScans(queue: PendingScan[]): PendingScan[] {
  return queue.filter((scan) => !scan.synced);
}

/**
 * Marks scans as synced after successful server sync.
 */
export function markAsSynced(
  queue: PendingScan[],
  syncedIds: string[]
): PendingScan[] {
  const syncedSet = new Set(syncedIds);
  return queue.map((scan) =>
    syncedSet.has(scan.id) ? { ...scan, synced: true } : scan
  );
}

/**
 * Generates a UUID v4.
 */
function generateUUID(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;

  const hex = Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');

  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    hex.slice(12, 16),
    hex.slice(16, 20),
    hex.slice(20, 32),
  ].join('-');
}
