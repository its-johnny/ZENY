import { cookies } from 'next/headers';

export const REFRESH_TOKEN_COOKIE = 'zeny_backoffice_refresh_token';

export function getRefreshTokenCookie(): string | undefined {
  return cookies().get(REFRESH_TOKEN_COOKIE)?.value;
}

export function setRefreshTokenCookie(token: string): void {
  cookies().set(REFRESH_TOKEN_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 60 * 60 * 24 * 7, // 7 days
    path: '/',
  });
}

export function clearRefreshTokenCookie(): void {
  cookies().delete(REFRESH_TOKEN_COOKIE);
}
