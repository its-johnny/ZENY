/**
 * Property 5: Rechazo criptográfico con clave incorrecta
 *
 * **Validates: Requirement 6.5**
 *
 * Cifrar con un token A y descifrar con un token B distinto debe lanzar
 * un error de autenticación GCM. Nunca devuelve datos parciales.
 */
import { describe, it, expect } from '@jest/globals';
import * as fc from 'fast-check';
import { gcm } from '@noble/ciphers/aes.js';
import { hkdf } from '@noble/hashes/hkdf.js';
import { sha256 } from '@noble/hashes/sha2.js';
import { decryptCache } from '@/lib/scanner/cache';

const AAD_BYTES = new TextEncoder().encode('zeny-scanner-cache-v1');
const SALT_BYTES = new TextEncoder().encode('zeny-scanner-cache-salt');

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return globalThis.btoa(binary);
}

function deriveKey(rawToken: string, masterKey: Uint8Array): Uint8Array {
  const info = new TextEncoder().encode(rawToken.trim().toUpperCase());
  return hkdf(sha256, masterKey, SALT_BYTES, info, 32);
}

function randomBytes(length: number): Uint8Array {
  const bytes = new Uint8Array(length);
  globalThis.crypto.getRandomValues(bytes);
  return bytes;
}

function encryptEnvelope(
  plaintext: string,
  rawToken: string,
  masterKey: Uint8Array,
): string {
  const iv = randomBytes(12);
  const key = deriveKey(rawToken, masterKey);
  const aead = gcm(key, iv, AAD_BYTES);
  const cipherWithTag = aead.encrypt(new TextEncoder().encode(plaintext));
  const ct = cipherWithTag.slice(0, cipherWithTag.length - 16);
  const tag = cipherWithTag.slice(cipherWithTag.length - 16);
  return JSON.stringify({
    v: '1',
    iv: bytesToBase64(iv),
    ct: bytesToBase64(ct),
    tag: bytesToBase64(tag),
  });
}

const SAMPLE_PLAINTEXT = JSON.stringify({
  eventId: 'evt-123',
  eventName: 'Test Event',
  venueLabel: 'Venue',
  tokenLabel: 'L1',
  tokenPrefix: 'ABC',
  entranceZone: null,
  entries: [{ hash: 'a'.repeat(64), tierName: 'GA', holderName: 'Anon', isTransferred: false }],
  generatedAt: '2025-01-01T00:00:00Z',
  validUntil: '2025-12-31T23:59:59Z',
  schemaVersion: '1',
  pepper: 'pepper-value',
});

// Generate a pair of distinct tokens (they must differ even after trim+uppercase
// normalization, otherwise the derived key would be the same).
const distinctTokenPairArb = fc
  .tuple(
    fc.stringMatching(/^[A-Za-z0-9]{1,8}$/),
    fc.stringMatching(/^[A-Za-z0-9]{1,8}$/),
  )
  .filter(([a, b]) => a.trim().toUpperCase() !== b.trim().toUpperCase());

describe('Property 5: Rechazo criptográfico con clave incorrecta', () => {
  it('throws when decrypted with a different token (key mismatch)', () => {
    fc.assert(
      fc.property(distinctTokenPairArb, ([tokenA, tokenB]) => {
        const masterKey = randomBytes(32);
        const envelope = encryptEnvelope(SAMPLE_PLAINTEXT, tokenA, masterKey);
        expect(() => decryptCache(envelope, tokenB, masterKey)).toThrow();
      }),
      { numRuns: 50 },
    );
  });

  it('throws when decrypted with a different master key', () => {
    fc.assert(
      fc.property(fc.stringMatching(/^[A-Z0-9]{1,8}$/), (token) => {
        const masterKeyA = randomBytes(32);
        const masterKeyB = randomBytes(32);
        const envelope = encryptEnvelope(SAMPLE_PLAINTEXT, token, masterKeyA);
        expect(() => decryptCache(envelope, token, masterKeyB)).toThrow();
      }),
      { numRuns: 30 },
    );
  });

  it('does not return partial data when authentication fails', () => {
    fc.assert(
      fc.property(distinctTokenPairArb, ([tokenA, tokenB]) => {
        const masterKey = randomBytes(32);
        const envelope = encryptEnvelope(SAMPLE_PLAINTEXT, tokenA, masterKey);
        let result: unknown = null;
        try {
          result = decryptCache(envelope, tokenB, masterKey);
        } catch {
          // Expected
        }
        expect(result).toBeNull();
      }),
      { numRuns: 30 },
    );
  });
});
