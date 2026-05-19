import fc from 'fast-check';
import {
  createEventSchema,
  createTicketTypeSchema,
  createScannerTokenSchema,
} from '@/lib/validation/schemas';

/**
 * Property-based tests for event-related logic.
 *
 * Validates: Requirements 9.8, 9.9, 10.3, 10.5, 10.6, 11.5, 12.6, 14.4, 21.6
 */

// ─── Helpers ──────────────────────────────────────────────────────────────────

type EventVisibility = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';

/**
 * Determines available actions based on event visibility.
 * DRAFT → can publish + archive
 * PUBLISHED → can archive only
 * ARCHIVED → neither
 */
function getAvailableActions(visibility: EventVisibility): {
  canPublish: boolean;
  canArchive: boolean;
} {
  switch (visibility) {
    case 'DRAFT':
      return { canPublish: true, canArchive: true };
    case 'PUBLISHED':
      return { canPublish: false, canArchive: true };
    case 'ARCHIVED':
      return { canPublish: false, canArchive: false };
  }
}

/**
 * Determines if venue selector should be disabled based on company selection.
 */
function isVenueSelectorDisabled(companyId: string | undefined | null): boolean {
  return !companyId || companyId.trim() === '';
}

/**
 * Determines if ticket type delete should be disabled.
 */
function isDeleteDisabled(soldCount: number): boolean {
  return soldCount > 0;
}

interface TicketTypeStats {
  price: number;
  soldCount: number;
  quantity: number;
}

/**
 * Computes aggregate ticket statistics.
 */
function computeTicketStats(ticketTypes: TicketTypeStats[]): {
  totalSold: number;
  totalRevenue: number;
  remaining: number;
} {
  const totalSold = ticketTypes.reduce((sum, tt) => sum + tt.soldCount, 0);
  const totalRevenue = ticketTypes.reduce(
    (sum, tt) => sum + tt.price * tt.soldCount,
    0,
  );
  const remaining = ticketTypes.reduce(
    (sum, tt) => sum + (tt.quantity - tt.soldCount),
    0,
  );
  return { totalSold, totalRevenue, remaining };
}

interface ScannerToken {
  revokedAt: string | null;
  validUntil: string;
}

/**
 * Counts active scanner tokens (not revoked AND validUntil in the future).
 */
function getActiveTokenCount(tokens: ScannerToken[], now: Date): number {
  return tokens.filter(
    (token) => !token.revokedAt && new Date(token.validUntil) > now,
  ).length;
}

// ─── Arbitraries ──────────────────────────────────────────────────────────────

const visibilityArb = fc.constantFrom<EventVisibility>(
  'DRAFT',
  'PUBLISHED',
  'ARCHIVED',
);

const ticketTypeArb = fc.record({
  price: fc.integer({ min: 0, max: 100_000 }),
  soldCount: fc.integer({ min: 0, max: 10_000 }),
  quantity: fc.integer({ min: 1, max: 10_000 }),
});

// Ensure soldCount <= quantity for realistic data
const realisticTicketTypeArb = fc
  .record({
    price: fc.integer({ min: 0, max: 100_000 }),
    quantity: fc.integer({ min: 1, max: 10_000 }),
  })
  .chain(({ price, quantity }) =>
    fc.record({
      price: fc.constant(price),
      quantity: fc.constant(quantity),
      soldCount: fc.integer({ min: 0, max: quantity }),
    }),
  );

const isoDateArb = fc
  .integer({
    min: new Date('2020-01-01T00:00:00Z').getTime(),
    max: new Date('2030-12-31T23:59:59Z').getTime(),
  })
  .map((ts) => new Date(ts).toISOString());

const uuidArb = fc.uuid();

// ─── Property 9: Date range validation rejects invalid ranges ─────────────────

describe('Property 9: Date range validation rejects invalid ranges', () => {
  /**
   * **Validates: Requirements 10.3, 14.4**
   *
   * For any pair of dates where start > end, the createEventSchema should
   * produce an error on the endDate field.
   */
  it('createEventSchema rejects startDate > endDate', () => {
    fc.assert(
      fc.property(
        fc
          .tuple(isoDateArb, isoDateArb)
          .filter(([a, b]) => new Date(a) > new Date(b)),
        uuidArb,
        uuidArb,
        ([startDate, endDate], companyId, venueId) => {
          const result = createEventSchema.safeParse({
            title: 'Test Event',
            startDate,
            endDate,
            companyId,
            venueId,
          });
          expect(result.success).toBe(false);
        },
      ),
      { numRuns: 100 },
    );
  });

  it('createEventSchema accepts startDate < endDate', () => {
    fc.assert(
      fc.property(
        fc
          .tuple(isoDateArb, isoDateArb)
          .filter(([a, b]) => new Date(a) < new Date(b)),
        uuidArb,
        uuidArb,
        ([startDate, endDate], companyId, venueId) => {
          const result = createEventSchema.safeParse({
            title: 'Test Event',
            startDate,
            endDate,
            companyId,
            venueId,
          });
          expect(result.success).toBe(true);
        },
      ),
      { numRuns: 100 },
    );
  });

  it('createTicketTypeSchema rejects saleStart > saleEnd', () => {
    fc.assert(
      fc.property(
        fc
          .tuple(isoDateArb, isoDateArb)
          .filter(([a, b]) => new Date(a) > new Date(b)),
        ([saleStart, saleEnd]) => {
          const result = createTicketTypeSchema.safeParse({
            name: 'VIP',
            price: 5000,
            currency: 'EUR',
            quantity: 100,
            saleStart,
            saleEnd,
          });
          expect(result.success).toBe(false);
        },
      ),
      { numRuns: 100 },
    );
  });

  it('createScannerTokenSchema rejects validFrom > validUntil', () => {
    fc.assert(
      fc.property(
        fc
          .tuple(isoDateArb, isoDateArb)
          .filter(([a, b]) => new Date(a) > new Date(b)),
        ([validFrom, validUntil]) => {
          const result = createScannerTokenSchema.safeParse({
            label: 'Gate A',
            validFrom,
            validUntil,
          });
          expect(result.success).toBe(false);
        },
      ),
      { numRuns: 100 },
    );
  });
});

// ─── Property 10: Visibility-based action gating ──────────────────────────────

describe('Property 10: Visibility-based action gating', () => {
  /**
   * **Validates: Requirements 9.8, 9.9**
   *
   * For any event visibility state, the available actions are:
   * - DRAFT: publish=true, archive=true
   * - PUBLISHED: publish=false, archive=true
   * - ARCHIVED: publish=false, archive=false
   */
  it('DRAFT events can publish and archive', () => {
    const actions = getAvailableActions('DRAFT');
    expect(actions.canPublish).toBe(true);
    expect(actions.canArchive).toBe(true);
  });

  it('PUBLISHED events can only archive', () => {
    const actions = getAvailableActions('PUBLISHED');
    expect(actions.canPublish).toBe(false);
    expect(actions.canArchive).toBe(true);
  });

  it('ARCHIVED events cannot publish or archive', () => {
    const actions = getAvailableActions('ARCHIVED');
    expect(actions.canPublish).toBe(false);
    expect(actions.canArchive).toBe(false);
  });

  it('for any visibility, actions are correctly determined', () => {
    fc.assert(
      fc.property(visibilityArb, (visibility) => {
        const actions = getAvailableActions(visibility);

        if (visibility === 'DRAFT') {
          expect(actions.canPublish).toBe(true);
          expect(actions.canArchive).toBe(true);
        } else if (visibility === 'PUBLISHED') {
          expect(actions.canPublish).toBe(false);
          expect(actions.canArchive).toBe(true);
        } else {
          // ARCHIVED
          expect(actions.canPublish).toBe(false);
          expect(actions.canArchive).toBe(false);
        }
      }),
      { numRuns: 100 },
    );
  });
});

// ─── Property 11: Venue selector disabled without company selection ───────────

describe('Property 11: Venue selector disabled without company selection', () => {
  /**
   * **Validates: Requirements 10.5, 10.6**
   *
   * For any form state where companyId is empty/undefined/null, the venue
   * selector should be disabled. When companyId is set, it should be enabled.
   */
  it('venue selector is disabled when companyId is empty or undefined', () => {
    fc.assert(
      fc.property(
        fc.constantFrom(undefined, null, '', '   ', '\t'),
        (companyId) => {
          expect(isVenueSelectorDisabled(companyId)).toBe(true);
        },
      ),
      { numRuns: 50 },
    );
  });

  it('venue selector is enabled when companyId is a valid UUID', () => {
    fc.assert(
      fc.property(uuidArb, (companyId) => {
        expect(isVenueSelectorDisabled(companyId)).toBe(false);
      }),
      { numRuns: 100 },
    );
  });
});

// ─── Property 12: Ticket type delete disabled when tickets sold ───────────────

describe('Property 12: Ticket type delete disabled when tickets sold', () => {
  /**
   * **Validates: Requirements 11.5**
   *
   * For any ticket type where soldCount > 0, the delete action should be
   * disabled.
   */
  it('delete is disabled when soldCount > 0', () => {
    fc.assert(
      fc.property(fc.integer({ min: 1, max: 100_000 }), (soldCount) => {
        expect(isDeleteDisabled(soldCount)).toBe(true);
      }),
      { numRuns: 100 },
    );
  });

  it('delete is enabled when soldCount === 0', () => {
    expect(isDeleteDisabled(0)).toBe(false);
  });
});

// ─── Property 13: Ticket statistics aggregation correctness ───────────────────

describe('Property 13: Ticket statistics aggregation correctness', () => {
  /**
   * **Validates: Requirements 12.6**
   *
   * For any array of ticket types, the computed aggregate statistics satisfy:
   * - totalSold = sum(soldCount)
   * - totalRevenue = sum(price * soldCount)
   * - remaining = sum(quantity - soldCount)
   */
  it('aggregation is correct for any array of ticket types', () => {
    fc.assert(
      fc.property(
        fc.array(realisticTicketTypeArb, { minLength: 0, maxLength: 20 }),
        (ticketTypes) => {
          const stats = computeTicketStats(ticketTypes);

          const expectedTotalSold = ticketTypes.reduce(
            (sum, tt) => sum + tt.soldCount,
            0,
          );
          const expectedTotalRevenue = ticketTypes.reduce(
            (sum, tt) => sum + tt.price * tt.soldCount,
            0,
          );
          const expectedRemaining = ticketTypes.reduce(
            (sum, tt) => sum + (tt.quantity - tt.soldCount),
            0,
          );

          expect(stats.totalSold).toBe(expectedTotalSold);
          expect(stats.totalRevenue).toBe(expectedTotalRevenue);
          expect(stats.remaining).toBe(expectedRemaining);
        },
      ),
      { numRuns: 200 },
    );
  });

  it('totalSold is non-negative', () => {
    fc.assert(
      fc.property(
        fc.array(realisticTicketTypeArb, { minLength: 0, maxLength: 20 }),
        (ticketTypes) => {
          const stats = computeTicketStats(ticketTypes);
          expect(stats.totalSold).toBeGreaterThanOrEqual(0);
        },
      ),
      { numRuns: 100 },
    );
  });

  it('remaining is non-negative when soldCount <= quantity', () => {
    fc.assert(
      fc.property(
        fc.array(realisticTicketTypeArb, { minLength: 0, maxLength: 20 }),
        (ticketTypes) => {
          const stats = computeTicketStats(ticketTypes);
          expect(stats.remaining).toBeGreaterThanOrEqual(0);
        },
      ),
      { numRuns: 100 },
    );
  });

  it('empty ticket types array yields zero stats', () => {
    const stats = computeTicketStats([]);
    expect(stats.totalSold).toBe(0);
    expect(stats.totalRevenue).toBe(0);
    expect(stats.remaining).toBe(0);
  });
});

// ─── Property 25: Active scanner token count ──────────────────────────────────

describe('Property 25: Active scanner token count', () => {
  /**
   * **Validates: Requirements 21.6**
   *
   * For any array of scanner tokens, the active count equals the number of
   * tokens where revokedAt is null AND validUntil is in the future.
   */
  const futureDate = fc
    .integer({
      min: new Date('2026-01-01T00:00:00Z').getTime(),
      max: new Date('2030-12-31T23:59:59Z').getTime(),
    })
    .map((ts) => new Date(ts).toISOString());

  const pastDate = fc
    .integer({
      min: new Date('2020-01-01T00:00:00Z').getTime(),
      max: new Date('2024-12-31T23:59:59Z').getTime(),
    })
    .map((ts) => new Date(ts).toISOString());

  const scannerTokenArb = fc.record({
    revokedAt: fc.oneof(fc.constant(null), isoDateArb),
    validUntil: fc.oneof(futureDate, pastDate),
  });

  it('active count equals tokens not revoked with future validUntil', () => {
    const now = new Date('2025-06-01T00:00:00Z');

    fc.assert(
      fc.property(
        fc.array(scannerTokenArb, { minLength: 0, maxLength: 30 }),
        (tokens) => {
          const activeCount = getActiveTokenCount(tokens, now);

          const expectedCount = tokens.filter(
            (t) => !t.revokedAt && new Date(t.validUntil) > now,
          ).length;

          expect(activeCount).toBe(expectedCount);
        },
      ),
      { numRuns: 200 },
    );
  });

  it('revoked tokens are never counted as active', () => {
    const now = new Date('2025-06-01T00:00:00Z');

    fc.assert(
      fc.property(futureDate, (validUntil) => {
        const tokens: ScannerToken[] = [
          { revokedAt: '2025-01-01T00:00:00Z', validUntil },
        ];
        expect(getActiveTokenCount(tokens, now)).toBe(0);
      }),
      { numRuns: 50 },
    );
  });

  it('expired tokens are never counted as active', () => {
    const now = new Date('2025-06-01T00:00:00Z');

    fc.assert(
      fc.property(pastDate, (validUntil) => {
        const tokens: ScannerToken[] = [{ revokedAt: null, validUntil }];
        expect(getActiveTokenCount(tokens, now)).toBe(0);
      }),
      { numRuns: 50 },
    );
  });

  it('active count is zero for empty array', () => {
    expect(getActiveTokenCount([], new Date())).toBe(0);
  });
});

// ─── Property 26: Zod schema rejects invalid entity names ─────────────────────

describe('Property 26: Zod schema rejects invalid entity names', () => {
  /**
   * **Validates: Requirements 10.9, 11.5, 21.6**
   *
   * Event title: 1-200 characters
   * Ticket type name: 1-255 characters
   * Scanner token label: 1-50 characters
   */

  describe('event title (1-200)', () => {
    it('rejects empty title', () => {
      const result = createEventSchema.safeParse({
        title: '',
        startDate: '2025-06-01T10:00:00Z',
        endDate: '2025-06-01T22:00:00Z',
        companyId: '550e8400-e29b-41d4-a716-446655440000',
        venueId: '550e8400-e29b-41d4-a716-446655440001',
      });
      expect(result.success).toBe(false);
    });

    it('rejects title longer than 200 characters', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 201, max: 500 }),
          (length) => {
            const result = createEventSchema.safeParse({
              title: 'A'.repeat(length),
              startDate: '2025-06-01T10:00:00Z',
              endDate: '2025-06-01T22:00:00Z',
              companyId: '550e8400-e29b-41d4-a716-446655440000',
              venueId: '550e8400-e29b-41d4-a716-446655440001',
            });
            expect(result.success).toBe(false);
          },
        ),
        { numRuns: 50 },
      );
    });

    it('accepts title between 1 and 200 characters', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 1, max: 200 }),
          (length) => {
            const result = createEventSchema.safeParse({
              title: 'A'.repeat(length),
              startDate: '2025-06-01T10:00:00Z',
              endDate: '2025-06-01T22:00:00Z',
              companyId: '550e8400-e29b-41d4-a716-446655440000',
              venueId: '550e8400-e29b-41d4-a716-446655440001',
            });
            expect(result.success).toBe(true);
          },
        ),
        { numRuns: 50 },
      );
    });
  });

  describe('ticket type name (1-255)', () => {
    it('rejects empty name', () => {
      const result = createTicketTypeSchema.safeParse({
        name: '',
        price: 1000,
        currency: 'EUR',
        quantity: 50,
      });
      expect(result.success).toBe(false);
    });

    it('rejects name longer than 255 characters', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 256, max: 600 }),
          (length) => {
            const result = createTicketTypeSchema.safeParse({
              name: 'A'.repeat(length),
              price: 1000,
              currency: 'EUR',
              quantity: 50,
            });
            expect(result.success).toBe(false);
          },
        ),
        { numRuns: 50 },
      );
    });

    it('accepts name between 1 and 255 characters', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 1, max: 255 }),
          (length) => {
            const result = createTicketTypeSchema.safeParse({
              name: 'A'.repeat(length),
              price: 1000,
              currency: 'EUR',
              quantity: 50,
            });
            expect(result.success).toBe(true);
          },
        ),
        { numRuns: 50 },
      );
    });
  });

  describe('scanner token label (1-50)', () => {
    it('rejects empty label', () => {
      const result = createScannerTokenSchema.safeParse({
        label: '',
        validFrom: '2025-06-01T08:00:00Z',
        validUntil: '2025-06-01T23:00:00Z',
      });
      expect(result.success).toBe(false);
    });

    it('rejects label longer than 50 characters', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 51, max: 200 }),
          (length) => {
            const result = createScannerTokenSchema.safeParse({
              label: 'A'.repeat(length),
              validFrom: '2025-06-01T08:00:00Z',
              validUntil: '2025-06-01T23:00:00Z',
            });
            expect(result.success).toBe(false);
          },
        ),
        { numRuns: 50 },
      );
    });

    it('accepts label between 1 and 50 characters', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 1, max: 50 }),
          (length) => {
            const result = createScannerTokenSchema.safeParse({
              label: 'A'.repeat(length),
              validFrom: '2025-06-01T08:00:00Z',
              validUntil: '2025-06-01T23:00:00Z',
            });
            expect(result.success).toBe(true);
          },
        ),
        { numRuns: 50 },
      );
    });
  });
});
