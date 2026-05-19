import { describe, it, expect } from '@jest/globals';
import * as fc from 'fast-check';
import { registerSchema } from '../../lib/validation/schemas';

/**
 * Property 11: Validación del esquema de registro
 *
 * Validates: Requirements 3.2
 *
 * Verifica que SOLO inputs donde:
 * - email tiene formato válido
 * - password ≥8 caracteres con al menos una mayúscula y un número
 * - confirmPassword coincide con password
 * son aceptados por el schema. Cualquier input que no cumpla TODAS las condiciones es rechazado.
 */
describe('Property 11: Validación del esquema de registro', () => {
  // Helpers to determine validity
  const isValidEmail = (email: string): boolean => {
    // Zod uses a simple regex for email validation
    // We replicate the essential check: contains @ with text before and after, has a dot in domain
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  };

  const isValidPassword = (password: string): boolean => {
    return password.length >= 8 && /[A-Z]/.test(password) && /[0-9]/.test(password);
  };

  // Arbitrary for valid emails
  const validEmailArb = fc
    .tuple(
      fc.stringMatching(/^[a-z][a-z0-9]{1,10}$/),
      fc.stringMatching(/^[a-z][a-z0-9]{1,6}$/),
      fc.constantFrom('com', 'org', 'net', 'io', 'es'),
    )
    .map(([local, domain, tld]) => `${local}@${domain}.${tld}`);

  // Arbitrary for valid passwords (≥8 chars, at least one uppercase, at least one number)
  const validPasswordArb = fc
    .tuple(
      fc.stringMatching(/^[a-z]{6,10}$/),
      fc.stringMatching(/^[A-Z]$/),
      fc.stringMatching(/^[0-9]$/),
      fc.stringMatching(/^[a-z]{0,4}$/),
    )
    .map(([base, upper, digit, suffix]) => `${base}${upper}${digit}${suffix}`);

  it('accepts inputs where email is valid, password meets all criteria, and confirmPassword matches', () => {
    fc.assert(
      fc.property(
        validEmailArb,
        validPasswordArb,
        (email, password) => {
          const result = registerSchema.safeParse({
            email,
            password,
            confirmPassword: password,
            firstName: 'Test',
            lastName: 'User',
            acceptTerms: true,
          });
          expect(result.success).toBe(true);
        },
      ),
      { numRuns: 100 },
    );
  });

  it('rejects inputs where email is invalid', () => {
    // Generate strings that are NOT valid emails
    const invalidEmailArb = fc.oneof(
      fc.constant('notanemail'),
      fc.constant('missing@domain'),
      fc.constant('@nodomain.com'),
      fc.constant('spaces in@email.com'),
      fc.constant(''),
    );

    fc.assert(
      fc.property(
        invalidEmailArb,
        validPasswordArb,
        (email, password) => {
          const result = registerSchema.safeParse({
            email,
            password,
            confirmPassword: password,
            firstName: 'Test',
            lastName: 'User',
            acceptTerms: true,
          });
          expect(result.success).toBe(false);
        },
      ),
      { numRuns: 50 },
    );
  });

  it('rejects inputs where password is too short (<8 chars)', () => {
    const shortPasswordArb = fc.stringMatching(/^[a-zA-Z0-9]{1,7}$/);

    fc.assert(
      fc.property(
        validEmailArb,
        shortPasswordArb,
        (email, password) => {
          const result = registerSchema.safeParse({
            email,
            password,
            confirmPassword: password,
            firstName: 'Test',
            lastName: 'User',
            acceptTerms: true,
          });
          expect(result.success).toBe(false);
        },
      ),
      { numRuns: 50 },
    );
  });

  it('rejects inputs where password has no uppercase letter', () => {
    // Password ≥8 chars with digit but no uppercase
    const noUpperArb = fc
      .tuple(
        fc.stringMatching(/^[a-z]{6,10}$/),
        fc.stringMatching(/^[0-9]$/),
        fc.stringMatching(/^[a-z]{1,3}$/),
      )
      .map(([base, digit, suffix]) => `${base}${digit}${suffix}`);

    fc.assert(
      fc.property(
        validEmailArb,
        noUpperArb,
        (email, password) => {
          const result = registerSchema.safeParse({
            email,
            password,
            confirmPassword: password,
            firstName: 'Test',
            lastName: 'User',
            acceptTerms: true,
          });
          expect(result.success).toBe(false);
        },
      ),
      { numRuns: 50 },
    );
  });

  it('rejects inputs where password has no number', () => {
    // Password ≥8 chars with uppercase but no digit
    const noDigitArb = fc
      .tuple(
        fc.stringMatching(/^[a-z]{6,10}$/),
        fc.stringMatching(/^[A-Z]$/),
        fc.stringMatching(/^[a-z]{1,3}$/),
      )
      .map(([base, upper, suffix]) => `${base}${upper}${suffix}`);

    fc.assert(
      fc.property(
        validEmailArb,
        noDigitArb,
        (email, password) => {
          const result = registerSchema.safeParse({
            email,
            password,
            confirmPassword: password,
            firstName: 'Test',
            lastName: 'User',
            acceptTerms: true,
          });
          expect(result.success).toBe(false);
        },
      ),
      { numRuns: 50 },
    );
  });

  it('rejects inputs where confirmPassword does not match password', () => {
    fc.assert(
      fc.property(
        validEmailArb,
        validPasswordArb,
        fc.string({ minLength: 1 }).filter((s) => s.length > 0),
        (email, password, suffix) => {
          const mismatch = password + suffix;
          const result = registerSchema.safeParse({
            email,
            password,
            confirmPassword: mismatch,
            firstName: 'Test',
            lastName: 'User',
            acceptTerms: true,
          });
          expect(result.success).toBe(false);
        },
      ),
      { numRuns: 50 },
    );
  });

  it('rejects inputs where acceptTerms is false', () => {
    fc.assert(
      fc.property(
        validEmailArb,
        validPasswordArb,
        (email, password) => {
          const result = registerSchema.safeParse({
            email,
            password,
            confirmPassword: password,
            firstName: 'Test',
            lastName: 'User',
            acceptTerms: false,
          });
          expect(result.success).toBe(false);
        },
      ),
      { numRuns: 50 },
    );
  });
});
