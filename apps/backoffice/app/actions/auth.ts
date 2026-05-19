'use server';

import { cookies } from 'next/headers';
import { REFRESH_TOKEN_COOKIE } from '@/lib/auth/cookies';

export async function setRefreshToken(token: string): Promise<void> {
  (await cookies()).set(REFRESH_TOKEN_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: 60 * 60 * 24 * 7,
    path: '/',
  });
}

export async function clearRefreshToken(): Promise<void> {
  (await cookies()).delete(REFRESH_TOKEN_COOKIE);
}
