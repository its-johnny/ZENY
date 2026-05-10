'use server';

import { cookies } from 'next/headers';
import { REFRESH_TOKEN_COOKIE } from '@/lib/auth/cookies';
import { REFRESH_TOKEN_COOKIE_OPTIONS } from '@/lib/security/csrf';

export async function setRefreshToken(token: string): Promise<void> {
  (await cookies()).set(REFRESH_TOKEN_COOKIE, token, REFRESH_TOKEN_COOKIE_OPTIONS);
}

export async function clearRefreshToken(): Promise<void> {
  (await cookies()).delete(REFRESH_TOKEN_COOKIE);
}
