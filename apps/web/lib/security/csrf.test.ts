/**
 * Tests for CSRF protection utilities.
 * Requirements: 24.1, 24.7
 */
import { isTrustedOrigin, REFRESH_TOKEN_COOKIE_OPTIONS } from './csrf';

describe('REFRESH_TOKEN_COOKIE_OPTIONS', () => {
  it('uses SameSite=Strict for CSRF protection (Requirement 24.1)', () => {
    expect(REFRESH_TOKEN_COOKIE_OPTIONS.sameSite).toBe('strict');
  });

  it('sets HttpOnly to prevent XSS token theft', () => {
    expect(REFRESH_TOKEN_COOKIE_OPTIONS.httpOnly).toBe(true);
  });

  it('sets path to / so the cookie is sent on all routes', () => {
    expect(REFRESH_TOKEN_COOKIE_OPTIONS.path).toBe('/');
  });

  it('sets maxAge to 7 days matching Refresh_Token TTL', () => {
    const sevenDaysInSeconds = 60 * 60 * 24 * 7;
    expect(REFRESH_TOKEN_COOKIE_OPTIONS.maxAge).toBe(sevenDaysInSeconds);
  });
});

describe('isTrustedOrigin', () => {
  const allowedOrigins = ['https://zeny.es', 'https://backoffice.zeny.es'];

  it('returns true for a known trusted origin', () => {
    expect(isTrustedOrigin('https://zeny.es', allowedOrigins)).toBe(true);
  });

  it('returns true for a second trusted origin', () => {
    expect(isTrustedOrigin('https://backoffice.zeny.es', allowedOrigins)).toBe(true);
  });

  it('returns false for an untrusted origin', () => {
    expect(isTrustedOrigin('https://evil.example.com', allowedOrigins)).toBe(false);
  });

  it('returns false for a subdomain of a trusted origin that is not explicitly listed', () => {
    expect(isTrustedOrigin('https://sub.zeny.es', allowedOrigins)).toBe(false);
  });

  it('returns true when origin is null (same-origin server-side request)', () => {
    expect(isTrustedOrigin(null, allowedOrigins)).toBe(true);
  });

  it('returns true when origin is undefined (same-origin server-side request)', () => {
    expect(isTrustedOrigin(undefined, allowedOrigins)).toBe(true);
  });

  it('returns true for an empty string origin (treated as same-origin, no Origin header sent)', () => {
    // An empty string is falsy, so it is treated the same as null/undefined
    // (i.e. no Origin header was sent — a same-origin server-side request).
    expect(isTrustedOrigin('', allowedOrigins)).toBe(true);
  });
});
