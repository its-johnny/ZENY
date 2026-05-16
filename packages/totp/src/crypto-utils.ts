/**
 * Cryptographic utility functions for TOTP generation.
 *
 * Uses Web Crypto API (available in both Node.js and React Native via polyfills).
 * Falls back to manual implementation for environments without SubtleCrypto.
 */

const BASE32_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

/**
 * Decodes a Base32-encoded string to a Uint8Array.
 */
export function base32Decode(input: string): Uint8Array {
  const cleaned = input.replace(/[=\s]/g, '').toUpperCase();
  const output: number[] = [];
  let buffer = 0;
  let bitsLeft = 0;

  for (const char of cleaned) {
    const val = BASE32_CHARS.indexOf(char);
    if (val === -1) continue;

    buffer = (buffer << 5) | val;
    bitsLeft += 5;

    if (bitsLeft >= 8) {
      bitsLeft -= 8;
      output.push((buffer >> bitsLeft) & 0xff);
    }
  }

  return new Uint8Array(output);
}

/**
 * Encodes a Uint8Array to a Base32 string.
 */
export function base32Encode(input: Uint8Array): string {
  let buffer = 0;
  let bitsLeft = 0;
  let result = '';

  for (const byte of input) {
    buffer = (buffer << 8) | byte;
    bitsLeft += 8;

    while (bitsLeft >= 5) {
      bitsLeft -= 5;
      result += BASE32_CHARS[(buffer >> bitsLeft) & 0x1f];
    }
  }

  if (bitsLeft > 0) {
    result += BASE32_CHARS[(buffer << (5 - bitsLeft)) & 0x1f];
  }

  return result;
}

/**
 * HMAC-SHA1 implementation.
 *
 * This is a synchronous implementation for use in TOTP generation.
 * Uses a simple SHA-1 + HMAC construction.
 */
export function hmacSha1(key: Uint8Array, message: Uint8Array): Uint8Array {
  const blockSize = 64;
  let keyBlock: Uint8Array;

  if (key.length > blockSize) {
    keyBlock = sha1(key);
  } else {
    keyBlock = new Uint8Array(blockSize);
    keyBlock.set(key);
  }

  const iPad = new Uint8Array(blockSize);
  const oPad = new Uint8Array(blockSize);

  for (let i = 0; i < blockSize; i++) {
    iPad[i] = keyBlock[i] ^ 0x36;
    oPad[i] = keyBlock[i] ^ 0x5c;
  }

  const innerData = new Uint8Array(iPad.length + message.length);
  innerData.set(iPad);
  innerData.set(message, iPad.length);
  const innerHash = sha1(innerData);

  const outerData = new Uint8Array(oPad.length + innerHash.length);
  outerData.set(oPad);
  outerData.set(innerHash, oPad.length);

  return sha1(outerData);
}

/**
 * SHA-1 implementation (for HMAC-SHA1 in TOTP).
 *
 * Note: SHA-1 is used here because RFC 4226 (HOTP) and RFC 6238 (TOTP)
 * specify HMAC-SHA-1 as the default algorithm.
 */
function sha1(data: Uint8Array): Uint8Array {
  let h0 = 0x67452301;
  let h1 = 0xefcdab89;
  let h2 = 0x98badcfe;
  let h3 = 0x10325476;
  let h4 = 0xc3d2e1f0;

  // Pre-processing: adding padding bits
  const msgLen = data.length;
  const bitLen = msgLen * 8;

  // Message + 1 byte (0x80) + padding + 8 bytes length
  const totalLen = msgLen + 1 + ((55 - msgLen) % 64 + 64) % 64 + 8;
  const padded = new Uint8Array(totalLen);
  padded.set(data);
  padded[msgLen] = 0x80;

  // Append length in bits as big-endian 64-bit
  const view = new DataView(padded.buffer);
  view.setUint32(totalLen - 4, bitLen, false);

  // Process each 512-bit block
  for (let offset = 0; offset < totalLen; offset += 64) {
    const w = new Uint32Array(80);

    for (let i = 0; i < 16; i++) {
      w[i] = view.getUint32(offset + i * 4, false);
    }

    for (let i = 16; i < 80; i++) {
      w[i] = rotateLeft(w[i - 3] ^ w[i - 8] ^ w[i - 14] ^ w[i - 16], 1);
    }

    let a = h0;
    let b = h1;
    let c = h2;
    let d = h3;
    let e = h4;

    for (let i = 0; i < 80; i++) {
      let f: number;
      let k: number;

      if (i < 20) {
        f = (b & c) | (~b & d);
        k = 0x5a827999;
      } else if (i < 40) {
        f = b ^ c ^ d;
        k = 0x6ed9eba1;
      } else if (i < 60) {
        f = (b & c) | (b & d) | (c & d);
        k = 0x8f1bbcdc;
      } else {
        f = b ^ c ^ d;
        k = 0xca62c1d6;
      }

      const temp = (rotateLeft(a, 5) + f + e + k + w[i]) >>> 0;
      e = d;
      d = c;
      c = rotateLeft(b, 30);
      b = a;
      a = temp;
    }

    h0 = (h0 + a) >>> 0;
    h1 = (h1 + b) >>> 0;
    h2 = (h2 + c) >>> 0;
    h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0;
  }

  const result = new Uint8Array(20);
  const resultView = new DataView(result.buffer);
  resultView.setUint32(0, h0, false);
  resultView.setUint32(4, h1, false);
  resultView.setUint32(8, h2, false);
  resultView.setUint32(12, h3, false);
  resultView.setUint32(16, h4, false);

  return result;
}

function rotateLeft(n: number, bits: number): number {
  return ((n << bits) | (n >>> (32 - bits))) >>> 0;
}
