import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { REFRESH_TOKEN_COOKIE } from '@/lib/auth/cookies';

/**
 * Fast check for the public-site refresh cookie (`zeny_refresh_token` only).
 * Backoffice uses `zeny_backoffice_refresh_token` and must not trigger web refresh.
 */
export async function GET() {
  const refreshToken = (await cookies()).get(REFRESH_TOKEN_COOKIE)?.value;

  return NextResponse.json({
    hasRefreshToken: Boolean(refreshToken?.trim()),
  });
}
