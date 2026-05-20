import { describe, it, expect } from '@jest/globals';
import * as fc from 'fast-check';
import { generateDynamicQR } from '../../lib/qr/generate';
import type { TicketForQR } from '../../lib/qr/generate';

/**
 * Property 8: Estructura del payload QR
 *
 * Validates: Requirement 5.1
 *
 * Verifica que para tickets arbitrarios con secretos TOTP válidos:
 * - El resultado es JSON válido
 * - Tiene exactamente los campos {ticketId, eventId, totp}
 * - totp es un string de exactamente 6 dígitos numéricos
 */
describe('Property 8: Estructura del payload QR', () => {
  // Arbitrary for valid Base32 strings (A-Z, 2-7, length 16-32)
  const base32CharArb = fc.constantFrom(
    ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'.split(''),
  );
  const validBase32SecretArb = fc
    .array(base32CharArb, { minLength: 16, maxLength: 32 })
    .map((chars) => chars.join(''));

  // Arbitrary for UUIDs
  const uuidArb = fc.uuid();

  // Arbitrary for timestamps
  const timestampArb = fc.integer({ min: 1_000_000_000_000, max: 2_000_000_000_000 });

  it('generates valid JSON with exactly {ticketId, eventId, totp} fields', () => {
    fc.assert(
      fc.property(
        uuidArb,
        uuidArb,
        validBase32SecretArb,
        timestampArb,
        (ticketId, eventId, secret, timestamp) => {
          const ticket: TicketForQR = {
            id: ticketId,
            eventId,
            totpSecret: secret,
          };

          const result = generateDynamicQR(ticket, timestamp);

          // Must be valid JSON
          let parsed: unknown;
          expect(() => {
            parsed = JSON.parse(result);
          }).not.toThrow();

          const payload = parsed as Record<string, unknown>;

          // Must have exactly 3 fields
          const keys = Object.keys(payload).sort();
          expect(keys).toEqual(['eventId', 'ticketId', 'totp']);

          // ticketId and eventId must match input
          expect(payload.ticketId).toBe(ticketId);
          expect(payload.eventId).toBe(eventId);

          // totp must be a string of exactly 6 numeric digits
          expect(typeof payload.totp).toBe('string');
          expect(payload.totp).toMatch(/^\d{6}$/);
        },
      ),
      { numRuns: 200 },
    );
  });
});
