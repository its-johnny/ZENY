import * as fc from 'fast-check';
import {
  createCompanySchema,
  createVenueSchema,
} from '@/lib/validation/schemas';

/**
 * Property-based tests for company and venue validation schemas.
 *
 * **Validates: Requirements 6.3, 6.4, 13.5**
 */
describe('Company/Venue Validation Schemas - Property Tests', () => {
  /**
   * Property 7: Zod schema rejects invalid emails (company contact email)
   *
   * For any string that does not match a valid email format, the contactEmail
   * field validation in createCompanySchema should produce an error.
   *
   * **Validates: Requirements 6.4**
   */
  describe('Property 7: Zod schema rejects invalid emails (company contact email)', () => {
    it('rejects strings without @ symbol', () => {
      fc.assert(
        fc.property(
          fc.string({ minLength: 1 }).filter((s) => !s.includes('@')),
          (invalidEmail) => {
            const result = createCompanySchema.safeParse({
              name: 'Valid Company',
              contactEmail: invalidEmail,
            });
            expect(result.success).toBe(false);
          },
        ),
        { numRuns: 200 },
      );
    });

    it('rejects strings with @ but no domain part', () => {
      fc.assert(
        fc.property(
          fc.string({ minLength: 1 }).map((s) => s.replace(/@/g, '') + '@'),
          (invalidEmail) => {
            const result = createCompanySchema.safeParse({
              name: 'Valid Company',
              contactEmail: invalidEmail,
            });
            expect(result.success).toBe(false);
          },
        ),
        { numRuns: 200 },
      );
    });

    it('rejects strings with @ but no local part', () => {
      fc.assert(
        fc.property(
          fc.domain().map((domain) => `@${domain}`),
          (invalidEmail) => {
            const result = createCompanySchema.safeParse({
              name: 'Valid Company',
              contactEmail: invalidEmail,
            });
            expect(result.success).toBe(false);
          },
        ),
        { numRuns: 200 },
      );
    });

    it('rejects empty string as email', () => {
      const result = createCompanySchema.safeParse({
        name: 'Valid Company',
        contactEmail: '',
      });
      expect(result.success).toBe(false);
    });

    it('rejects emails with spaces', () => {
      fc.assert(
        fc.property(
          fc.emailAddress().map((email) => {
            const pos = Math.floor(email.length / 2);
            return email.slice(0, pos) + ' ' + email.slice(pos);
          }),
          (invalidEmail) => {
            const result = createCompanySchema.safeParse({
              name: 'Valid Company',
              contactEmail: invalidEmail,
            });
            expect(result.success).toBe(false);
          },
        ),
        { numRuns: 200 },
      );
    });
  });

  /**
   * Property 26: Zod schema rejects invalid entity names (company 2-100, venue 1-200)
   *
   * For any string with length outside the valid range, the corresponding
   * zod schema should produce a validation error.
   *
   * **Validates: Requirements 6.3, 13.5**
   */
  describe('Property 26: Zod schema rejects invalid entity names', () => {
    describe('Company name (2-100 characters)', () => {
      it('rejects company names shorter than 2 characters', () => {
        fc.assert(
          fc.property(
            fc.string({ minLength: 0, maxLength: 1 }),
            (shortName) => {
              const result = createCompanySchema.safeParse({
                name: shortName,
                contactEmail: 'valid@example.com',
              });
              expect(result.success).toBe(false);
            },
          ),
          { numRuns: 100 },
        );
      });

      it('rejects company names longer than 100 characters', () => {
        fc.assert(
          fc.property(
            fc.string({ minLength: 101, maxLength: 300 }),
            (longName) => {
              const result = createCompanySchema.safeParse({
                name: longName,
                contactEmail: 'valid@example.com',
              });
              expect(result.success).toBe(false);
            },
          ),
          { numRuns: 100 },
        );
      });

      it('accepts company names within valid range (2-100 characters)', () => {
        fc.assert(
          fc.property(
            fc.string({ minLength: 2, maxLength: 100 }).filter((s) => s.trim().length >= 2),
            (validName) => {
              const result = createCompanySchema.safeParse({
                name: validName,
                contactEmail: 'valid@example.com',
              });
              // Name field should pass (other fields are valid too)
              if (!result.success) {
                // If it fails, it should NOT be because of the name field
                const nameErrors = result.error.issues.filter(
                  (issue) => issue.path[0] === 'name',
                );
                expect(nameErrors).toHaveLength(0);
              }
            },
          ),
          { numRuns: 200 },
        );
      });
    });

    describe('Venue name (1-200 characters)', () => {
      it('rejects empty venue names', () => {
        const result = createVenueSchema.safeParse({
          name: '',
          address: '123 Main St',
          capacity: 100,
          layoutType: 'general_admission',
        });
        expect(result.success).toBe(false);
      });

      it('rejects venue names longer than 200 characters', () => {
        fc.assert(
          fc.property(
            fc.string({ minLength: 201, maxLength: 500 }),
            (longName) => {
              const result = createVenueSchema.safeParse({
                name: longName,
                address: '123 Main St',
                capacity: 100,
                layoutType: 'general_admission',
              });
              expect(result.success).toBe(false);
            },
          ),
          { numRuns: 100 },
        );
      });

      it('accepts venue names within valid range (1-200 characters)', () => {
        fc.assert(
          fc.property(
            fc.string({ minLength: 1, maxLength: 200 }).filter((s) => s.trim().length >= 1),
            (validName) => {
              const result = createVenueSchema.safeParse({
                name: validName,
                address: '123 Main St',
                capacity: 100,
                layoutType: 'general_admission',
              });
              // Name field should pass
              if (!result.success) {
                const nameErrors = result.error.issues.filter(
                  (issue) => issue.path[0] === 'name',
                );
                expect(nameErrors).toHaveLength(0);
              }
            },
          ),
          { numRuns: 200 },
        );
      });
    });
  });
});
