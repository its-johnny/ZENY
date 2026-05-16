/**
 * TOTP verification for scanner mode.
 *
 * Verifies a QR payload's TOTP code against the ticket's secret,
 * allowing ±1 window drift (60s tolerance) to handle device clock skew.
 *
 * See SCANNER_BEHAVIOUR.md §12 (Device clock skewed).
 */

import { generateTOTP } from './generate';

export interface VerifyResult {
  valid: boolean;
  windowDrift: number;
}

/**
 * Verifies a TOTP code from a QR payload.
 *
 * @param code - The TOTP code from the QR payload
 * @param secret - Base32-encoded TOTP secret for this ticket
 * @param allowedWindowDrift - Number of windows to check in each direction (default 1)
 * @returns Object with valid flag and the drift window that matched
 */
export function verifyTOTP(
  code: string,
  secret: string,
  allowedWindowDrift = 1
): VerifyResult {
  for (let drift = -allowedWindowDrift; drift <= allowedWindowDrift; drift++) {
    const expected = generateTOTP(secret, 30, 6, drift);
    if (timingSafeEqual(code, expected)) {
      return { valid: true, windowDrift: drift };
    }
  }
  return { valid: false, windowDrift: 0 };
}

/**
 * Verifies a full QR payload string.
 *
 * @param payload - Raw QR payload string (JSON)
 * @param secret - Base32-encoded TOTP secret for this ticket
 * @param expectedTicketId - Expected ticket ID
 * @param allowedWindowDrift - Number of windows to check in each direction
 */
export function verifyQRPayload(
  payload: string,
  secret: string,
  expectedTicketId: string,
  allowedWindowDrift = 1
): VerifyResult & { ticketId?: string; eventId?: string } {
  try {
    const parsed = JSON.parse(payload);
    const { ticketId, eventId, totp } = parsed;

    if (!ticketId || !eventId || !totp) {
      return { valid: false, windowDrift: 0 };
    }

    if (ticketId !== expectedTicketId) {
      return { valid: false, windowDrift: 0 };
    }

    const result = verifyTOTP(totp, secret, allowedWindowDrift);
    return { ...result, ticketId, eventId };
  } catch {
    return { valid: false, windowDrift: 0 };
  }
}

/**
 * Constant-time string comparison to prevent timing attacks.
 */
function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let result = 0;
  for (let i = 0; i < a.length; i++) {
    result |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return result === 0;
}
