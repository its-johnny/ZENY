/**
 * Server-side cookie helpers for the ZENY web platform.
 *
 * The refresh token is stored in an HttpOnly, SameSite=Strict cookie so that:
 *  - JavaScript cannot read it (HttpOnly), preventing XSS token theft.
 *  - The browser never sends it on cross-site requests (SameSite=Strict),
 *    preventing CSRF attacks (Requirement 24.1).
 *
 * Access tokens are kept in memory only and sent as Bearer tokens, which
 * are not vulnerable to CSRF (Requirement 24.7 pattern applied to web too).
 */
import { cookies } from 'next/headers';
import { REFRESH_TOKEN_COOKIE_OPTIONS } from '@/lib/security/csrf';

export const REFRESH_TOKEN_COOKIE = 'zeny_refresh_token';

export function getRefreshTokenCookie(): string | undefined {
  return cookies().get(REFRESH_TOKEN_COOKIE)?.value;
}

export function setRefreshTokenCookie(token: string): void {
  cookies().set(REFRESH_TOKEN_COOKIE, token, REFRESH_TOKEN_COOKIE_OPTIONS);
}

export function clearRefreshTokenCookie(): void {
  cookies().delete(REFRESH_TOKEN_COOKIE);
}
