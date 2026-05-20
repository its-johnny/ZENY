/**
 * Dynamic QR code generation with TOTP rotation for ticket validation.
 *
 * Generates a JSON payload {ticketId, eventId, totp} where the TOTP code
 * rotates every 30 seconds per RFC 6238. This prevents screenshot-based fraud.
 *
 * Uses @zeny/totp package for TOTP generation (HMAC-SHA1 based).
 *
 * Validates: Requirements 5.1, 5.4
 */

import { useState, useEffect } from 'react';

// ─── Base32 Decode (inline to avoid @zeny/totp dependency in mobile-user) ─────

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

function base32Decode(input: string): Uint8Array {
  const cleaned = input.replace(/[=\s]/g, '').toUpperCase();
  let bits = '';
  for (const char of cleaned) {
    const val = BASE32_ALPHABET.indexOf(char);
    if (val === -1) continue;
    bits += val.toString(2).padStart(5, '0');
  }
  const bytes = new Uint8Array(Math.floor(bits.length / 8));
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(bits.slice(i * 8, i * 8 + 8), 2);
  }
  return bytes;
}

// ─── Types ────────────────────────────────────────────────────────────────────

export interface TicketForQR {
  id: string;
  eventId: string;
  totpSecret: string; // Base32-encoded secret
}

export interface RotatingQRState {
  qrData: string;
  secondsLeft: number;
}

// ─── Core Generation ──────────────────────────────────────────────────────────

/**
 * Generates the dynamic QR payload for a ticket at the current time.
 *
 * Preconditions:
 *   - ticket.totpSecret is a valid non-empty Base32 string
 *   - ticket.id and ticket.eventId are valid UUIDs
 *
 * Postconditions:
 *   - Returns a JSON string with {ticketId, eventId, totp}
 *   - totp is a 6-digit numeric string valid for the current 30s window
 *   - Same input in the same 30s window produces the same output (determinism)
 *
 * @param ticket - Ticket with TOTP secret
 * @param timestamp - Optional timestamp override (ms since epoch) for testing
 */
export function generateDynamicQR(ticket: TicketForQR, timestamp?: number): string {
  const now = timestamp ?? Date.now();
  const totp = generateTOTPForTimestamp(ticket.totpSecret, now);

  return JSON.stringify({
    ticketId: ticket.id,
    eventId: ticket.eventId,
    totp,
  });
}

/**
 * Generates a TOTP code for a specific timestamp.
 * Uses the @zeny/totp generateTOTP with a patched Date.now for the given timestamp,
 * or computes directly using the HOTP algorithm.
 *
 * @param secret - Base32-encoded TOTP secret
 * @param timestamp - Milliseconds since epoch
 * @param timeStep - Time step in seconds (default 30)
 * @param digits - Number of digits (default 6)
 */
export function generateTOTPForTimestamp(
  secret: string,
  timestamp: number,
  timeStep = 30,
  digits = 6,
): string {
  const counter = Math.floor(timestamp / 1000 / timeStep);
  return hotpGenerate(secret, counter, digits);
}

// ─── HOTP Implementation (mirrors @zeny/totp internals) ───────────────────────

/**
 * HOTP generation per RFC 4226.
 * We re-implement here to support arbitrary timestamps without patching Date.now.
 */
function hotpGenerate(secret: string, counter: number, digits: number): string {
  const key = base32Decode(secret);
  const counterBytes = new Uint8Array(8);
  const view = new DataView(counterBytes.buffer);
  view.setBigUint64(0, BigInt(counter));

  const hmac = hmacSha1(key, counterBytes);
  const offset = hmac[hmac.length - 1] & 0x0f;
  const binary =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);

  const otp = binary % Math.pow(10, digits);
  return otp.toString().padStart(digits, '0');
}

// ─── Crypto Primitives (inline to avoid async dependencies) ───────────────────

function hmacSha1(key: Uint8Array, message: Uint8Array): Uint8Array {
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

function sha1(data: Uint8Array): Uint8Array {
  let h0 = 0x67452301;
  let h1 = 0xefcdab89;
  let h2 = 0x98badcfe;
  let h3 = 0x10325476;
  let h4 = 0xc3d2e1f0;

  const msgLen = data.length;
  const bitLen = msgLen * 8;
  const totalLen = msgLen + 1 + ((55 - msgLen) % 64 + 64) % 64 + 8;
  const padded = new Uint8Array(totalLen);
  padded.set(data);
  padded[msgLen] = 0x80;

  const paddedView = new DataView(padded.buffer);
  paddedView.setUint32(totalLen - 4, bitLen, false);

  for (let offset = 0; offset < totalLen; offset += 64) {
    const w = new Uint32Array(80);

    for (let i = 0; i < 16; i++) {
      w[i] = paddedView.getUint32(offset + i * 4, false);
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

// ─── React Hook ───────────────────────────────────────────────────────────────

/**
 * Hook that manages automatic QR rotation.
 * Recalculates at the start of each 30s window to synchronize
 * with the server's tolerance (±1 window = 60s).
 *
 * @param ticket - Ticket with TOTP secret
 * @returns { qrData, secondsLeft } - Current QR payload and countdown
 */
export function useRotatingQR(ticket: TicketForQR): RotatingQRState {
  const [qrData, setQrData] = useState(() => generateDynamicQR(ticket));
  const [secondsLeft, setSecondsLeft] = useState(
    () => 30 - (Math.floor(Date.now() / 1000) % 30),
  );

  useEffect(() => {
    const interval = setInterval(() => {
      const now = Date.now();
      const remaining = 30 - (Math.floor(now / 1000) % 30);
      setSecondsLeft(remaining);

      if (remaining === 30) {
        setQrData(generateDynamicQR(ticket));
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [ticket.id, ticket.eventId, ticket.totpSecret]);

  return { qrData, secondsLeft };
}
