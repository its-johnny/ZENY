import { describe, it, expect } from '@jest/globals';
import * as fc from 'fast-check';
import { registerSchema } from '../../lib/validation/schemas';

/**
 * **Validates: Requirements 3.2**
 *
 * Property 11: Validación del esquema de registro
 *
 * El registerSchema acepta un input SI Y SOLO SI:
 * - email tiene formato válido
 * - password tiene ≥8 caracteres, al menos una mayúscula y al menos un número
 * - confirmPassword coincide con password
 * - firstName tiene 1-50 caracteres
 * - lastName tiene 1-50 caracteres
 * - acceptTerms es true
 */

// ─── Generators ───────────────────────────────────────────────────────────────

/** Generates a valid email address */
const validEmail = fc
  .tuple(
    fc.stringMatching(/^[a-z][a-z0-9]{1,10}$/),
    fc.stringMatching(/^[a-z][a-z0-9]{1,6}$/),
    fc.constantFrom('com', 'org', 'net', 'io', 'es')
  )
  .map(([local, domain, tld]) => `${local}@${domain}.${tld}`);

/** Generates a valid password: ≥8 chars, at least one uppercase, at least one digit */
const validPassword = fc
  .tuple(
    fc.stringMatching(/^[a-z]{4,10}$/),
    fc.stringMatching(/^[A-Z]{1,3}$/),
    fc.stringMatching(/^[0-9]{1,3}$/)
  )
  .map(([lower, upper, digits]) => `${lower}${upper}${digits}`)
  .filter((p) => p.length >= 8);

/** Generates a valid first/last name (1-50 chars, non-empty) */
const validName = fc.stringMatching(/^[A-Za-záéíóúñÁÉÍÓÚÑ]{1,50}$/).filter((n) => n.length >= 1);

// ─── Properties ───────────────────────────────────────────────────────────────

describe('Property 11: Validación del esquema de registro', () => {
  it('accepts all valid inputs (email válido + password ≥8 con mayúscula+número + confirmación coincide + nombres + términos)', () => {
    fc.assert(
      fc.property(
        validEmail,
        validPassword,
        validName,
        validName,
        (email, password, firstName, lastName) => {
          const input = {
            email,
            password,
            confirmPassword: password,
            firstName,
            lastName,
            acceptTerms: true as const,
          };

          const result = registerSchema.safeParse(input);
          expect(result.success).toBe(true);
        }
      ),
      { numRuns: 200 }
    );
  });

  it('rejects when password is too short (<8 chars)', () => {
    fc.assert(
      fc.property(
        validEmail,
        fc.stringMatching(/^[a-z]{1,4}[A-Z][0-9]$/).filter((p) => p.length < 8),
        validName,
        validName,
        (email, shortPassword, firstName, lastName) => {
          const input = {
            email,
            password: shortPassword,
            confirmPassword: shortPassword,
            firstName,
            lastName,
            acceptTerms: true as const,
          };

          const result = registerSchema.safeParse(input);
          expect(result.success).toBe(false);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('rejects when password has no uppercase letter', () => {
    fc.assert(
      fc.property(
        validEmail,
        fc.stringMatching(/^[a-z]{6,12}[0-9]{1,3}$/).filter((p) => p.length >= 8 && !/[A-Z]/.test(p)),
        validName,
        validName,
        (email, noUpperPassword, firstName, lastName) => {
          const input = {
            email,
            password: noUpperPassword,
            confirmPassword: noUpperPassword,
            firstName,
            lastName,
            acceptTerms: true as const,
          };

          const result = registerSchema.safeParse(input);
          expect(result.success).toBe(false);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('rejects when password has no number', () => {
    fc.assert(
      fc.property(
        validEmail,
        fc.stringMatching(/^[a-z]{5,10}[A-Z]{1,3}$/).filter((p) => p.length >= 8 && !/[0-9]/.test(p)),
        validName,
        validName,
        (email, noDigitPassword, firstName, lastName) => {
          const input = {
            email,
            password: noDigitPassword,
            confirmPassword: noDigitPassword,
            firstName,
            lastName,
            acceptTerms: true as const,
          };

          const result = registerSchema.safeParse(input);
          expect(result.success).toBe(false);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('rejects when confirmPassword does not match password', () => {
    fc.assert(
      fc.property(
        validEmail,
        validPassword,
        validPassword.filter((p2) => p2.length > 0),
        validName,
        validName,
        (email, password, differentPassword, firstName, lastName) => {
          // Ensure they are actually different
          fc.pre(password !== differentPassword);

          const input = {
            email,
            password,
            confirmPassword: differentPassword,
            firstName,
            lastName,
            acceptTerms: true as const,
          };

          const result = registerSchema.safeParse(input);
          expect(result.success).toBe(false);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('rejects when email is invalid', () => {
    fc.assert(
      fc.property(
        fc.stringMatching(/^[a-z]{3,10}$/).filter((s) => !s.includes('@')),
        validPassword,
        validName,
        validName,
        (invalidEmail, password, firstName, lastName) => {
          const input = {
            email: invalidEmail,
            password,
            confirmPassword: password,
            firstName,
            lastName,
            acceptTerms: true as const,
          };

          const result = registerSchema.safeParse(input);
          expect(result.success).toBe(false);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('rejects when acceptTerms is false', () => {
    fc.assert(
      fc.property(
        validEmail,
        validPassword,
        validName,
        validName,
        (email, password, firstName, lastName) => {
          const input = {
            email,
            password,
            confirmPassword: password,
            firstName,
            lastName,
            acceptTerms: false,
          };

          const result = registerSchema.safeParse(input);
          expect(result.success).toBe(false);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('schema accepts IFF all conditions are met simultaneously', () => {
    fc.assert(
      fc.property(
        fc.oneof(validEmail, fc.stringMatching(/^[a-z]{3,8}$/)),
        fc.oneof(validPassword, fc.stringMatching(/^[a-z]{3,6}$/)),
        fc.boolean(),
        validName,
        validName,
        fc.boolean(),
        (email, password, matchConfirm, firstName, lastName, terms) => {
          const confirmPassword = matchConfirm ? password : password + 'x';

          const input = {
            email,
            password,
            confirmPassword,
            firstName,
            lastName,
            acceptTerms: terms as true,
          };

          const result = registerSchema.safeParse(input);

          // Compute expected validity
          const isValidEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
          const isValidPassword =
            password.length >= 8 && /[A-Z]/.test(password) && /[0-9]/.test(password);
          const passwordsMatch = password === confirmPassword;
          const termsAccepted = terms === true;

          const shouldBeValid = isValidEmail && isValidPassword && passwordsMatch && termsAccepted;

          if (shouldBeValid) {
            expect(result.success).toBe(true);
          } else {
            expect(result.success).toBe(false);
          }
        }
      ),
      { numRuns: 300 }
    );
  });
});
