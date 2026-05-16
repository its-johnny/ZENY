/**
 * @zeny/totp — Scanner crypto helpers for ZENY ticket validation.
 *
 * This package provides:
 * - TOTP generation and verification for rotating QR codes
 * - Hash cache management for offline ticket validation
 * - Offline scan queue management and sync utilities
 *
 * See SCANNER_BEHAVIOUR.md for the full scanner specification.
 */

export { generateTOTP, generateQRPayload } from './generate';
export { verifyTOTP, verifyQRPayload } from './verify';
export type { VerifyResult } from './verify';

export {
  lookupHash,
  isCacheValid,
  computeTicketHash,
  applyCacheDelta,
  invalidateFromCache,
} from './hash-cache';
export type { TicketHashEntry, ScannerHashCache } from './hash-cache';

export {
  createPendingScan,
  isAlreadyScannedLocally,
  getUnsyncedScans,
  markAsSynced,
} from './offline';
export type { PendingScan, SyncResult, ConflictEvent } from './offline';

export { base32Decode, base32Encode, hmacSha1 } from './crypto-utils';
