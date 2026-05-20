import { describe, it, expect } from '@jest/globals';
import * as fc from 'fast-check';
import { generateDynamicQR } from '../../lib/qr/generate';
import type { TicketForQR } from '../../lib/qr/generate';

/**
 * Property 7: Rotación TOTP entre ventanas
 *
 * Validates: Requirements 5.2, 5.5
 *
 * Verifica que para pares de timestamps donde ⌊t₁/30000⌋ ≠ ⌊t₂/30000⌋
 * (diferentes ventanas de 30 segundos), los códigos TOTP generados son DIFERENTES.
 */
describe('Property 7: Rotación TOTP entre ventanas', () => {
  // Arbitrary for valid Base32 strings (A-Z, 2-7, length 16-32)
  const base32CharArb = fc.constantFrom(
    ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'.split(''),
  );
  const validBase32SecretArb = fc
    .array(base32CharArb, { minLength: 16, maxLength: 32 })
    .map((chars) => chars.join(''));

  // Arbitrary for UUIDs
  const uuidArb = fc.uuid();

  // Arbitrary for pairs of timestamps in DIFFERENT 30s windows
  const differentWindowTimestampsArb = fc
    .tuple(
      fc.integer({ min: 1_000_000_000_000, max: 1_999_999_000_000 }),
      fc.integer({ min: 1, max: 100 }), // window offset (at least 1 window apart)
    )
    .map(([base, windowOffset]) => {
      const window1Start = Math.floor(base / 30000) * 30000;
      const window2Start = window1Start + windowOffset * 30000;
      // Pick a timestamp in the middle of each window
      const t1 = window1Start + 15000;
      const t2 = window2Start + 15000;
      return { t1, t2 };
    })
    .filter(({ t1, t2 }) => {
      // Ensure they are in different windows
      return Math.floor(t1 / 30000) !== Math.floor(t2 / 30000);
    });

  it('generates different TOTP codes for timestamps in different 30s windows', () => {
    fc.assert(
      fc.property(
        uuidArb,
        uuidArb,
        validBase32SecretArb,
        differentWindowTimestampsArb,
        (ticketId, eventId, secret, { t1, t2 }) => {
          const ticket: TicketForQR = {
            id: ticketId,
            eventId,
            totpSecret: secret,
          };

          const payload1 = JSON.parse(generateDynamicQR(ticket, t1));
          const payload2 = JSON.parse(generateDynamicQR(ticket, t2));

          // The TOTP codes must be different for different windows
          expect(payload1.totp).not.toBe(payload2.totp);
        },
      ),
      { numRuns: 200 },
    );
  });
});
