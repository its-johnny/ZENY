/**
 * Shared mock helpers for scanner property tests.
 *
 * NOTE: jest.mock(...) calls cannot be re-used from a helper module because
 * Jest hoists them only inside the test file. Each test file therefore
 * declares its own jest.mock(...) blocks but uses the helpers here for
 * generators and store/cache fixtures.
 */
import * as fc from 'fast-check';
import { generateTOTP } from '@zeny/totp';
import type { DecryptedCache, TicketHashEntry } from '@/lib/scanner/cache';

export const FIXED_PEPPER = 'test-pepper-deterministic';
export const FIXED_TOTP_SECRET = 'JBSWY3DPEHPK3PXP';

const HEX_64_ARB = fc.stringMatching(/^[0-9a-f]{64}$/);

export const ticketEntryArb: fc.Arbitrary<TicketHashEntry> = fc.record({
  hash: HEX_64_ARB,
  totpSecret: fc.constant(FIXED_TOTP_SECRET),
  tierName: fc.string({ minLength: 1, maxLength: 16 }),
  holderName: fc.string({ minLength: 1, maxLength: 32 }),
  isTransferred: fc.boolean(),
});

export function validTotp(): string {
  return generateTOTP(FIXED_TOTP_SECRET);
}

export function makeDecryptedCache(
  eventId: string,
  entries: TicketHashEntry[],
  pepper = FIXED_PEPPER,
): DecryptedCache {
  return {
    eventId,
    eventName: 'Test Event',
    venueLabel: 'Venue',
    tokenLabel: 'L1',
    tokenPrefix: 'TEST',
    entranceZone: null,
    entries,
    generatedAt: '2025-01-01T00:00:00Z',
    validUntil: '2025-12-31T23:59:59Z',
    schemaVersion: '1',
    pepper,
  };
}

export const qrPayloadArb = (eventId: string): fc.Arbitrary<{ ticketId: string; eventId: string; payload: string }> =>
  fc.uuid().map((ticketId) => ({
    ticketId,
    eventId,
    payload: JSON.stringify({ ticketId, eventId, totp: validTotp() }),
  }));
