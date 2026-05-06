/**
 * CSRF Protection utilities for the ZENY web platform.
 *
 * ## CSRF Protection Strategy
 *
 * ZENY uses a layered approach to CSRF protection:
 *
 * ### Web Platform (Next.js) — Requirements 24.1
 * - Refresh tokens are stored in HttpOnly cookies with `SameSite=Strict`.
 * - `SameSite=Strict` ensures the browser never sends the cookie on
 *   cross-site requests, making CSRF attacks impossible for any endpoint
 *   that relies on the refresh-token cookie.
 * - Access tokens are kept in memory (Zustand store) and sent as
 *   `Authorization: Bearer <token>` headers. Bearer-token requests are
 *   not vulnerable to CSRF because browsers never automatically attach
 *   custom headers to cross-origin requests.
 * - CORS is configured on the API to only allow requests from trusted
 *   origins, providing an additional layer of defence.
 *
 * ### Mobile Apps (Expo / React Native) — Requirement 24.7
 * - Mobile apps authenticate exclusively with Bearer tokens sent in the
 *   `Authorization` header.
 * - CSRF attacks require the browser's automatic cookie-sending behaviour,
 *   which does not apply to mobile HTTP clients. Mobile apps are therefore
 *   inherently not vulnerable to CSRF.
 *
 * ### GraphQL API (Elixir/Phoenix)
 * - All state-changing operations go through GraphQL mutations that require
 *   a valid `Authorization: Bearer <access_token>` header.
 * - Bearer-token authentication is not vulnerable to CSRF because the token
 *   is never sent automatically by the browser.
 * - The Phoenix session cookie (used only for the LiveDashboard in dev) is
 *   configured with `SameSite=Strict` to prevent CSRF on those routes.
 *
 * Requirements: 24.1, 24.7
 */

/**
 * Cookie attributes used for the refresh-token cookie.
 * Exported for use in server actions and API route handlers.
 */
export const REFRESH_TOKEN_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  /**
   * SameSite=Strict prevents the browser from sending this cookie on any
   * cross-site request, providing strong CSRF protection (Requirement 24.1).
   */
  sameSite: 'strict' as const,
  maxAge: 60 * 60 * 24 * 7, // 7 days — matches Refresh_Token TTL
  path: '/',
} as const;

/**
 * Returns true when the current request origin is a trusted ZENY origin.
 *
 * Use this helper in Next.js API route handlers or server actions to
 * perform an explicit origin check as a defence-in-depth measure on top
 * of SameSite cookies.
 *
 * @param requestOrigin - The value of the `Origin` request header
 * @param allowedOrigins - List of trusted origins (defaults to env var)
 */
export function isTrustedOrigin(
  requestOrigin: string | null | undefined,
  allowedOrigins: string[] = getAllowedOrigins(),
): boolean {
  if (!requestOrigin) {
    // No Origin header — same-origin request (e.g. server-side fetch).
    // Allow by default; SameSite cookies already protect cross-origin cases.
    return true;
  }

  return allowedOrigins.includes(requestOrigin);
}

/**
 * Returns the list of allowed origins from the environment.
 * Falls back to localhost origins for local development.
 */
function getAllowedOrigins(): string[] {
  const raw = process.env.ALLOWED_ORIGINS ?? 'http://localhost:3000';
  return raw.split(',').map((o) => o.trim());
}
