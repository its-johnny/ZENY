/**
 * Scanner hash cache types and utilities.
 *
 * The hash cache is downloaded on scanner activation and used for offline
 * ticket validation. Each entry contains a SHA-256 hash that can be matched
 * against a scanned ticket's computed hash.
 *
 * See SCANNER_BEHAVIOUR.md §3 for full specification.
 */

export interface TicketHashEntry {
  hash: string;
  /**
   * Base32 TOTP secret used by offline scanners to reject stale screenshots.
   * It must only be distributed through the encrypted scanner cache/channel.
   */
  totpSecret?: string;
  tierName: string;
  holderName: string;
  seat?: string;
  isTransferred: boolean;
}

export interface ScannerHashCache {
  eventId: string;
  eventName: string;
  venueLabel: string;
  tokenLabel: string;
  tokenPrefix: string;
  entranceZone?: string;
  entries: TicketHashEntry[];
  generatedAt: Date;
  validUntil: Date;
  schemaVersion: string;
}

/**
 * Looks up a ticket hash in the local cache.
 *
 * @param cache - The scanner hash cache
 * @param hash - The computed hash to look up
 * @returns The matching entry or undefined
 */
export function lookupHash(
  cache: ScannerHashCache,
  hash: string
): TicketHashEntry | undefined {
  return cache.entries.find((entry) => entry.hash === hash);
}

/**
 * Checks if the cache is still valid (not expired).
 */
export function isCacheValid(cache: ScannerHashCache): boolean {
  const now = new Date();
  const validUntil =
    cache.validUntil instanceof Date
      ? cache.validUntil
      : new Date(cache.validUntil);
  return now < validUntil;
}

/**
 * Computes a ticket hash for offline validation.
 *
 * hash = SHA-256(ticketId + eventId + pepper)
 *
 * Note: The pepper is embedded in the encrypted cache blob and only
 * available on the scanner device after activation.
 */
export async function computeTicketHash(
  ticketId: string,
  eventId: string,
  pepper: string
): Promise<string> {
  const data = `${ticketId}${eventId}${pepper}`;
  const encoder = new TextEncoder();
  const hashBuffer = await crypto.subtle.digest('SHA-256', encoder.encode(data));
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Applies a delta update to the cache (new/invalidated tickets).
 */
export function applyCacheDelta(
  cache: ScannerHashCache,
  delta: TicketHashEntry[]
): ScannerHashCache {
  // Build a set of existing hashes for quick lookup
  const existingHashes = new Set(cache.entries.map((e) => e.hash));

  // Add new entries that don't already exist
  const newEntries = delta.filter((e) => !existingHashes.has(e.hash));

  return {
    ...cache,
    entries: [...cache.entries, ...newEntries],
  };
}

/**
 * Removes an invalidated ticket from the cache.
 */
export function invalidateFromCache(
  cache: ScannerHashCache,
  hash: string
): ScannerHashCache {
  return {
    ...cache,
    entries: cache.entries.filter((e) => e.hash !== hash),
  };
}
