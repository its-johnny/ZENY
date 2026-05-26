/**
 * Scanner hash-cache storage and decryption.
 *
 * The raw scanner token (the decryption secret) and the small activation meta
 * live in expo-secure-store. The potentially large AES-256-GCM encrypted cache
 * envelope is stored in SQLite instead, because SecureStore (Android KeyStore)
 * caps values at ~2KB. The blob is only ever decrypted in-memory when a scan is
 * being validated.
 *
 * See SCANNER_BEHAVIOUR.md §3 and §10.
 */
import * as SecureStore from 'expo-secure-store';
import { gcm } from '@noble/ciphers/aes.js';
import { hkdf } from '@noble/hashes/hkdf.js';
import { sha256 } from '@noble/hashes/sha2.js';
import { clearCacheBlob, getCacheBlob, saveCacheBlob } from '@/lib/scanner/local-log';

// Legacy SecureStore key, kept only so older installs get cleaned up on logout.
const LEGACY_CACHE_KEY = 'zeny_scanner_cache_v1';
const TOKEN_KEY = 'zeny_scanner_token_v1';
const META_KEY = 'zeny_scanner_meta_v1';

export interface TicketHashEntry {
  hash: string;
  /**
   * Base32 TOTP secret from the encrypted cache. Offline validation checks the
   * scanned QR against this secret so screenshots expire after rotation.
   */
  totpSecret?: string;
  tierName: string;
  holderName: string;
  seat?: string;
  isTransferred: boolean;
}

export interface DecryptedCache {
  eventId: string;
  eventName: string;
  venueLabel: string;
  tokenLabel: string;
  tokenPrefix: string;
  entranceZone?: string | null;
  entries: TicketHashEntry[];
  generatedAt: string;
  validUntil: string;
  schemaVersion: string;
  pepper: string;
}

export interface ScannerMeta {
  eventId: string;
  eventName: string;
  tokenLabel: string;
  channelToken: string;
  entranceZone?: string | null;
  activatedAt: string;
}

// ---------------------------------------------------------------------------
// Persistence
// ---------------------------------------------------------------------------

export async function saveActivation(
  rawToken: string,
  encryptedCache: string,
  meta: ScannerMeta,
): Promise<void> {
  await SecureStore.setItemAsync(TOKEN_KEY, rawToken);
  await saveCacheBlob(encryptedCache);
  await SecureStore.setItemAsync(META_KEY, JSON.stringify(meta));
}

export async function clearActivation(): Promise<void> {
  await SecureStore.deleteItemAsync(TOKEN_KEY);
  await SecureStore.deleteItemAsync(META_KEY);
  await clearCacheBlob();
  // Best-effort cleanup of the pre-SQLite cache location.
  await SecureStore.deleteItemAsync(LEGACY_CACHE_KEY).catch(() => undefined);
}

export async function getRawToken(): Promise<string | null> {
  return SecureStore.getItemAsync(TOKEN_KEY);
}

export async function getEncryptedCache(): Promise<string | null> {
  return getCacheBlob();
}

export async function getScannerMeta(): Promise<ScannerMeta | null> {
  const raw = await SecureStore.getItemAsync(META_KEY);
  return raw ? (JSON.parse(raw) as ScannerMeta) : null;
}

// ---------------------------------------------------------------------------
// Crypto — must mirror Zeny.Tickets.CacheCrypto on the server.
// ---------------------------------------------------------------------------

const AAD_BYTES = new TextEncoder().encode('zeny-scanner-cache-v1');
const SALT_BYTES = new TextEncoder().encode('zeny-scanner-cache-salt');

interface Envelope {
  v: string;
  iv: string;
  ct: string;
  tag: string;
}

function base64ToBytes(s: string): Uint8Array {
  const binary = globalThis.atob(s);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function bytesToString(bytes: Uint8Array): string {
  return new TextDecoder().decode(bytes);
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

/**
 * Decrypts the cache envelope using AES-256-GCM. The key is derived via
 * HKDF-SHA256 from the raw scanner token and the shared master key,
 * mirroring Zeny.Tickets.CacheCrypto.derive_cache_key/2 on the server.
 *
 * The pepper is carried inside the encrypted payload and is only readable
 * after successful authenticated decryption.
 */
export function decryptCache(
  envelopeJson: string,
  rawToken: string,
  masterKey: Uint8Array,
): DecryptedCache {
  const envelope: Envelope = JSON.parse(envelopeJson);
  if (envelope.v !== '1') throw new Error('Unsupported cache schema version');

  const iv = base64ToBytes(envelope.iv);
  const ct = base64ToBytes(envelope.ct);
  const tag = base64ToBytes(envelope.tag);

  const key = deriveCacheKey(rawToken, masterKey);

  // @noble/ciphers expects ct||tag concatenated.
  const cipherWithTag = new Uint8Array(ct.length + tag.length);
  cipherWithTag.set(ct);
  cipherWithTag.set(tag, ct.length);

  const aead = gcm(key, iv, AAD_BYTES);
  const plaintext = aead.decrypt(cipherWithTag);

  return JSON.parse(bytesToString(plaintext)) as DecryptedCache;
}

/**
 * HKDF-SHA256(master_key, salt="zeny-scanner-cache-salt", info=normalized_token, 32 bytes).
 */
function deriveCacheKey(rawToken: string, masterKey: Uint8Array): Uint8Array {
  const info = new TextEncoder().encode(rawToken.trim().toUpperCase());
  return hkdf(sha256, masterKey, SALT_BYTES, info, 32);
}

/**
 * Computes SHA-256(ticketId + eventId + pepper). Mirrors
 * Zeny.Tickets.compute_ticket_hash/2 on the server.
 */
export function computeTicketHash(
  ticketId: string,
  eventId: string,
  pepper: string,
): string {
  const data = new TextEncoder().encode(`${ticketId}${eventId}${pepper}`);
  return bytesToHex(sha256(data));
}
