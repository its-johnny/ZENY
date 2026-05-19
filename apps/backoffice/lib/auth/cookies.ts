import { cookies } from 'next/headers';

export const REFRESH_TOKEN_COOKIE = 'zeny_backoffice_refresh_token';

export async function getRefreshTokenCookie(): Promise<string | undefined> {
  return (await cookies()).get(REFRESH_TOKEN_COOKIE)?.value;
}

export async function setRefreshTokenCookie(token: string): Promise<void> {
  (await cookies()).set(REFRESH_TOKEN_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: 60 * 60 * 24 * 7, // 7 days
    path: '/',
  });
}

export async function clearRefreshTokenCookie(): Promise<void> {
  (await cookies()).delete(REFRESH_TOKEN_COOKIE);
}
