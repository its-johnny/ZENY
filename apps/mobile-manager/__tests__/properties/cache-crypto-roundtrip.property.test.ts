/**
 * Property 4: Integridad criptográfica round-trip
 *
 * **Validates: Requirement 6.2**
 *
 * Cifrar plaintexts JSON arbitrarios con AES-256-GCM (clave derivada vía HKDF-SHA256
 * desde una master key + token) y descifrar con `decryptCache` debe devolver el
 * plaintext original idéntico.
 */
import { describe, it, expect } from '@jest/globals';
import * as fc from 'fast-check';
import { gcm } from '@noble/ciphers/aes.js';
import { hkdf } from '@noble/hashes/hkdf.js';
import { sha256 } from '@noble/hashes/sha2.js';
import { decryptCache, type DecryptedCache } from '@/lib/scanner/cache';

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
  // GCM tag is the last 16 bytes
  const ct = cipherWithTag.slice(0, cipherWithTag.length - 16);
  const tag = cipherWithTag.slice(cipherWithTag.length - 16);
  return JSON.stringify({
    v: '1',
    iv: bytesToBase64(iv),
    ct: bytesToBase64(ct),
    tag: bytesToBase64(tag),
  });
}

const ticketEntryArb = fc.record({
  hash: fc.stringMatching(/^[0-9a-f]{64}$/),
  tierName: fc.string({ minLength: 1, maxLength: 32 }),
  holderName: fc.string({ minLength: 1, maxLength: 64 }),
  isTransferred: fc.boolean(),
});

const decryptedCacheArb: fc.Arbitrary<DecryptedCache> = fc.record({
  eventId: fc.uuid(),
  eventName: fc.string({ minLength: 1, maxLength: 64 }),
  venueLabel: fc.string({ minLength: 1, maxLength: 64 }),
  tokenLabel: fc.string({ minLength: 1, maxLength: 16 }),
  tokenPrefix: fc.string({ minLength: 1, maxLength: 8 }),
  entranceZone: fc.option(fc.string({ minLength: 1, maxLength: 16 }), { nil: null }),
  entries: fc.array(ticketEntryArb, { minLength: 0, maxLength: 8 }),
  generatedAt: fc.constant('2025-01-01T00:00:00Z'),
  validUntil: fc.constant('2025-12-31T23:59:59Z'),
  schemaVersion: fc.constant('1'),
  pepper: fc.stringMatching(/^[0-9a-f]{32,64}$/),
});

const tokenArb = fc.stringMatching(/^[A-Z0-9]{1,8}$/);

describe('Property 4: Integridad criptográfica round-trip', () => {
  it('encrypt(plaintext) → decryptCache returns the same plaintext', () => {
    fc.assert(
      fc.property(decryptedCacheArb, tokenArb, (cache, token) => {
        const masterKey = randomBytes(32);
        const plaintext = JSON.stringify(cache);
        const envelope = encryptEnvelope(plaintext, token, masterKey);
        const decrypted = decryptCache(envelope, token, masterKey);
        expect(decrypted).toEqual(cache);
      }),
      { numRuns: 50 },
    );
  });

  it('round-trip preserves arbitrary JSON-shaped strings', () => {
    fc.assert(
      fc.property(
        fc.dictionary(
          fc.string({ minLength: 1, maxLength: 16 }),
          fc.oneof(
            fc.string({ minLength: 0, maxLength: 32 }),
            fc.integer(),
            fc.boolean(),
          ),
        ),
        tokenArb,
        (obj, token) => {
          const masterKey = randomBytes(32);
          const plaintext = JSON.stringify({
            eventId: '00000000-0000-0000-0000-000000000000',
            eventName: 'evt',
            venueLabel: 'venue',
            tokenLabel: 'lbl',
            tokenPrefix: 'pre',
            entranceZone: null,
            entries: [],
            generatedAt: '2025-01-01T00:00:00Z',
            validUntil: '2025-12-31T23:59:59Z',
            schemaVersion: '1',
            pepper: 'pepper-value',
            extra: obj,
          });
          const envelope = encryptEnvelope(plaintext, token, masterKey);
          const decrypted = decryptCache(envelope, token, masterKey);
          expect(JSON.stringify(decrypted)).toBe(plaintext);
        },
      ),
      { numRuns: 30 },
    );
  });
});
