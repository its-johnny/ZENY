import fc from 'fast-check';
import {
  createUserSchema,
  createCompanySchema,
  inviteManagerSchema,
} from '@/lib/validation/schemas';

/**
 * Property-based tests for user validation schemas.
 *
 * These tests verify that the Zod schemas correctly reject all invalid inputs
 * across the entire input space, not just specific examples.
 */

// ─── Helpers ──────────────────────────────────────────────────────────────────

/** Generates a valid base user input for isolating single-field failures */
const validUserBase = {
  email: 'valid@example.com',
  username: 'validuser',
  password: 'ValidPass1',
};

// ─── Property 6: Zod schema rejects invalid passwords ─────────────────────────
// **Validates: Requirements 3.4**

describe('Property 6: Zod schema rejects invalid passwords', () => {
  it('rejects passwords shorter than 8 characters', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 1, maxLength: 7 }),
        (shortPassword) => {
          const result = createUserSchema.safeParse({
            ...validUserBase,
            password: shortPassword,
          });
          return result.success === false;
        },
      ),
      { numRuns: 200 },
    );
  });

  it('rejects passwords longer than 72 characters', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 73, maxLength: 150 }),
        (longPassword) => {
          const result = createUserSchema.safeParse({
            ...validUserBase,
            password: longPassword,
          });
          return result.success === false;
        },
      ),
      { numRuns: 200 },
    );
  });

  it('rejects passwords missing an uppercase letter', () => {
    // Generate strings of valid length (8-72) with lowercase + digits only (no uppercase)
    fc.assert(
      fc.property(
        fc.stringMatching(/^[a-z0-9]{8,72}$/),
        (noUpperPassword) => {
          const result = createUserSchema.safeParse({
            ...validUserBase,
            password: noUpperPassword,
          });
          return result.success === false;
        },
      ),
      { numRuns: 200 },
    );
  });

  it('rejects passwords missing a lowercase letter', () => {
    // Generate strings of valid length (8-72) with uppercase + digits only (no lowercase)
    fc.assert(
      fc.property(
        fc.stringMatching(/^[A-Z0-9]{8,72}$/),
        (noLowerPassword) => {
          const result = createUserSchema.safeParse({
            ...validUserBase,
            password: noLowerPassword,
          });
          return result.success === false;
        },
      ),
      { numRuns: 200 },
    );
  });

  it('rejects passwords missing a digit', () => {
    // Generate strings of valid length (8-72) with uppercase + lowercase only (no digits)
    fc.assert(
      fc.property(
        fc.stringMatching(/^[A-Za-z]{8,72}$/),
        (noDigitPassword) => {
          const result = createUserSchema.safeParse({
            ...validUserBase,
            password: noDigitPassword,
          });
          return result.success === false;
        },
      ),
      { numRuns: 200 },
    );
  });
});

// ─── Property 7: Zod schema rejects invalid emails ────────────────────────────
// **Validates: Requirements 3.6, 6.4**

describe('Property 7: Zod schema rejects invalid emails', () => {
  /** Generates strings that are clearly not valid emails */
  const invalidEmailArb = fc.oneof(
    // No @ symbol at all
    fc.string({ minLength: 1, maxLength: 50 }).filter((s) => !s.includes('@')),
    // Nothing before @
    fc.string({ minLength: 1, maxLength: 30 }).map((s) => `@${s.replace(/@/g, '')}.com`),
    // Nothing after @
    fc.string({ minLength: 1, maxLength: 30 }).map((s) => `${s.replace(/@/g, '')}@`),
    // No domain extension (no dot after @)
    fc
      .tuple(
        fc.string({ minLength: 1, maxLength: 20 }).filter((s) => !s.includes('@') && !s.includes(' ')),
        fc.string({ minLength: 1, maxLength: 20 }).filter((s) => !s.includes('.') && !s.includes('@') && !s.includes(' ')),
      )
      .map(([local, domain]) => `${local}@${domain}`),
  );

  it('rejects invalid emails in createUserSchema', () => {
    fc.assert(
      fc.property(invalidEmailArb, (invalidEmail) => {
        const result = createUserSchema.safeParse({
          ...validUserBase,
          email: invalidEmail,
        });
        return result.success === false;
      }),
      { numRuns: 200 },
    );
  });

  it('rejects invalid emails in createCompanySchema (contactEmail)', () => {
    fc.assert(
      fc.property(invalidEmailArb, (invalidEmail) => {
        const result = createCompanySchema.safeParse({
          name: 'Valid Company',
          contactEmail: invalidEmail,
        });
        return result.success === false;
      }),
      { numRuns: 200 },
    );
  });

  it('rejects invalid emails in inviteManagerSchema', () => {
    fc.assert(
      fc.property(invalidEmailArb, (invalidEmail) => {
        const result = inviteManagerSchema.safeParse({
          email: invalidEmail,
          role: 'MANAGER',
        });
        return result.success === false;
      }),
      { numRuns: 200 },
    );
  });
});

// ─── Property 26: Zod schema rejects invalid entity names (username 3-50) ────
// **Validates: Requirements 3.7**

describe('Property 26: Zod schema rejects invalid entity names (username 3-50)', () => {
  it('rejects usernames shorter than 3 characters', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 0, maxLength: 2 }),
        (shortUsername) => {
          const result = createUserSchema.safeParse({
            ...validUserBase,
            username: shortUsername,
          });
          return result.success === false;
        },
      ),
      { numRuns: 200 },
    );
  });

  it('rejects usernames longer than 50 characters', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 51, maxLength: 100 }),
        (longUsername) => {
          const result = createUserSchema.safeParse({
            ...validUserBase,
            username: longUsername,
          });
          return result.success === false;
        },
      ),
      { numRuns: 200 },
    );
  });

  it('accepts usernames within valid range (3-50 characters)', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 3, maxLength: 50 }).filter((s) => s.length >= 3),
        (validUsername) => {
          const result = createUserSchema.safeParse({
            ...validUserBase,
            username: validUsername,
          });
          // Should pass validation for the username field specifically
          // (the full schema may still pass since all other fields are valid)
          return result.success === true;
        },
      ),
      { numRuns: 200 },
    );
  });
});
