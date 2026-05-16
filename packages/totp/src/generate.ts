/**
 * TOTP-based QR code payload generation for ZENY tickets.
 *
 * QR payload format: JSON string containing ticketId, eventId, and a rotating TOTP code.
 * The TOTP rotates every 30 seconds, making screenshots of QR codes stale.
 *
 * See SCANNER_BEHAVIOUR.md §4 for QR payload structure.
 */

import { hmacSha1, base32Decode } from './crypto-utils';

/**
 * Generates a TOTP code for the current time window.
 *
 * @param secret - Base32-encoded TOTP secret
 * @param timeStep - Time step in seconds (default 30)
 * @param digits - Number of digits in the code (default 6)
 * @param drift - Time window offset (0 = current, -1 = previous, 1 = next)
 */
export function generateTOTP(
  secret: string,
  timeStep = 30,
  digits = 6,
  drift = 0
): string {
  const epoch = Math.floor(Date.now() / 1000);
  const counter = Math.floor(epoch / timeStep) + drift;
  return hotpGenerate(secret, counter, digits);
}

/**
 * Generates the full QR payload for a ticket.
 *
 * @param ticketId - UUID of the ticket
 * @param eventId - UUID of the event
 * @param secret - Base32-encoded TOTP secret for this ticket
 */
export function generateQRPayload(
  ticketId: string,
  eventId: string,
  secret: string
): string {
  const totp = generateTOTP(secret);
  return JSON.stringify({ ticketId, eventId, totp });
}

/**
 * HOTP generation (RFC 4226).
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
