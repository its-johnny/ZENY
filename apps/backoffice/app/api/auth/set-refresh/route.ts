import { NextRequest, NextResponse } from 'next/server';
import { REFRESH_TOKEN_COOKIE } from '@/lib/auth/cookies';

/**
 * POST /api/auth/set-refresh
 * Receives a refresh token from the client after login and stores it in an
 * httpOnly cookie so it is never accessible to JavaScript.
 */
export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }

  if (
    typeof body !== 'object' ||
    body === null ||
    !('refreshToken' in body) ||
    typeof (body as { refreshToken: unknown }).refreshToken !== 'string'
  ) {
    return NextResponse.json({ error: 'refreshToken is required' }, { status: 400 });
  }

  const { refreshToken } = body as { refreshToken: string };

  const response = NextResponse.json({ success: true });
  response.cookies.set(REFRESH_TOKEN_COOKIE, refreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: 60 * 60 * 24 * 7, // 7 days
    path: '/',
  });

  return response;
}
