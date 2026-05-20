/**
 * Property 2: Determinismo del hash de ticket
 *
 * **Validates: Requirement 8.1**
 *
 * Para cualesquiera (ticketId, eventId, pepper), `computeTicketHash` debe:
 *  - Producir siempre el mismo hash para el mismo input (determinismo)
 *  - Devolver una cadena de exactamente 64 caracteres hexadecimales (SHA-256)
 */
import { describe, it, expect } from '@jest/globals';
import * as fc from 'fast-check';
import { computeTicketHash } from '@/lib/scanner/cache';

const HEX_64 = /^[0-9a-f]{64}$/;

describe('Property 2: Determinismo del hash de ticket', () => {
  it('produces the same SHA-256 hash for the same (ticketId, eventId, pepper)', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 1, maxLength: 64 }),
        fc.string({ minLength: 1, maxLength: 64 }),
        fc.string({ minLength: 1, maxLength: 64 }),
        (ticketId, eventId, pepper) => {
          const a = computeTicketHash(ticketId, eventId, pepper);
          const b = computeTicketHash(ticketId, eventId, pepper);
          expect(a).toBe(b);
          expect(a).toMatch(HEX_64);
        },
      ),
      { numRuns: 200 },
    );
  });

  it('produces a 64-char hex string for any non-empty inputs', () => {
    fc.assert(
      fc.property(
        fc.uuid(),
        fc.uuid(),
        fc.string({ minLength: 1, maxLength: 128 }),
        (ticketId, eventId, pepper) => {
          const hash = computeTicketHash(ticketId, eventId, pepper);
          expect(hash).toMatch(HEX_64);
        },
      ),
      { numRuns: 200 },
    );
  });

  it('different inputs typically yield different hashes', () => {
    fc.assert(
      fc.property(
        fc.uuid(),
        fc.uuid(),
        fc.uuid(),
        fc.uuid(),
        fc.string({ minLength: 1, maxLength: 32 }),
        (ticketIdA, ticketIdB, eventIdA, eventIdB, pepper) => {
          fc.pre(ticketIdA !== ticketIdB || eventIdA !== eventIdB);
          const a = computeTicketHash(ticketIdA, eventIdA, pepper);
          const b = computeTicketHash(ticketIdB, eventIdB, pepper);
          expect(a).not.toBe(b);
        },
      ),
      { numRuns: 200 },
    );
  });
});
