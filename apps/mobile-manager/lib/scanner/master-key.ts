/**
 * Scanner cache master key.
 *
 * Mirrors `Zeny.Tickets.CacheCrypto.master_key/0` on the server. In production
 * the master key is read from an EAS-injected env var; in development we
 * fall back to the same deterministic dev value the API uses when
 * SCANNER_CACHE_MASTER_KEY is unset, so local activation/decryption works
 * end-to-end without coordination.
 */
import Constants from 'expo-constants';
import { sha256 } from '@noble/hashes/sha2.js';

function base64ToBytes(s: string): Uint8Array {
  const binary = globalThis.atob(s);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

const DEV_MASTER_KEY_INPUT = 'zeny-dev-cache-master-key-only-not-for-prod';

let cached: Uint8Array | null = null;

export function getMasterKey(): Uint8Array {
  if (cached) return cached;

  const fromEnv =
    process.env.EXPO_PUBLIC_SCANNER_CACHE_MASTER_KEY ??
    (Constants.expoConfig?.extra?.scannerCacheMasterKey as string | undefined);

  if (fromEnv && fromEnv.length > 0) {
    const decoded = tryBase64(fromEnv);
    if (decoded && decoded.length === 32) {
      cached = decoded;
      return cached;
    }
    // Fallback: hash whatever was provided so we always get 32 bytes,
    // matching the server's `:scanner_cache_master_key` coercion.
    const hashed = sha256(new TextEncoder().encode(fromEnv));
    cached = hashed;
    return cached;
  }

  // Development default — must match the server fallback.
  const devKey = sha256(new TextEncoder().encode(DEV_MASTER_KEY_INPUT));
  cached = devKey;
  return cached;
}

function tryBase64(s: string): Uint8Array | null {
  try {
    return base64ToBytes(s);
  } catch {
    return null;
  }
}
