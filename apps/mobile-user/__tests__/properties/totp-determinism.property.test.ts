import { describe, it, expect } from '@jest/globals';
import * as fc from 'fast-check';
import { generateDynamicQR } from '../../lib/qr/generate';
import type { TicketForQR } from '../../lib/qr/generate';

/**
 * Property 6: Determinismo TOTP
 *
 * Validates: Requirement 5.4
 *
 * Verifica que para un mismo secreto TOTP y timestamps dentro de la misma
 * ventana de 30 segundos, múltiples llamadas a generateDynamicQR producen
 * exactamente el mismo payload.
 */
describe('Property 6: Determinismo TOTP', () => {
  // Arbitrary for valid Base32 strings (A-Z, 2-7, length 16-32)
  const base32CharArb = fc.constantFrom(
    ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'.split(''),
  );
  const validBase32SecretArb = fc
    .array(base32CharArb, { minLength: 16, maxLength: 32 })
    .map((chars) => chars.join(''));

  // Arbitrary for UUIDs
  const uuidArb = fc.uuid();

  // Arbitrary for timestamps within the same 30s window
  // Generate a base timestamp and an offset within [0, 29999] ms
  const sameWindowTimestampsArb = fc
    .tuple(
      fc.integer({ min: 1_000_000_000_000, max: 2_000_000_000_000 }), // base timestamp in ms
      fc.integer({ min: 0, max: 29 }), // offset seconds within window
    )
    .map(([base, offsetSec]) => {
      // Align base to start of a 30s window
      const windowStart = Math.floor(base / 30000) * 30000;
      // Two timestamps within the same window
      const t1 = windowStart + offsetSec * 1000;
      const t2 = windowStart + Math.min(offsetSec + 1, 29) * 1000;
      return { t1, t2, windowStart };
    });

  it('multiple calls with the same ticket and same timestamp produce identical payloads', () => {
    fc.assert(
      fc.property(
        uuidArb,
        uuidArb,
        validBase32SecretArb,
        fc.integer({ min: 1_000_000_000_000, max: 2_000_000_000_000 }),
        (ticketId, eventId, secret, timestamp) => {
          const ticket: TicketForQR = {
            id: ticketId,
            eventId,
            totpSecret: secret,
          };

          const result1 = generateDynamicQR(ticket, timestamp);
          const result2 = generateDynamicQR(ticket, timestamp);
          const result3 = generateDynamicQR(ticket, timestamp);

          expect(result1).toBe(result2);
          expect(result2).toBe(result3);
        },
      ),
      { numRuns: 200 },
    );
  });

  it('calls within the same 30s window produce the same payload', () => {
    fc.assert(
      fc.property(
        uuidArb,
        uuidArb,
        validBase32SecretArb,
        sameWindowTimestampsArb,
        (ticketId, eventId, secret, { t1, t2 }) => {
          const ticket: TicketForQR = {
            id: ticketId,
            eventId,
            totpSecret: secret,
          };

          const result1 = generateDynamicQR(ticket, t1);
          const result2 = generateDynamicQR(ticket, t2);

          expect(result1).toBe(result2);
        },
      ),
      { numRuns: 200 },
    );
  });
});
