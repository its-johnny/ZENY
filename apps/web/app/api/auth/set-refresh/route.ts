import { NextRequest, NextResponse } from 'next/server';
import { REFRESH_TOKEN_COOKIE } from '@/lib/auth/cookies';
import { REFRESH_TOKEN_COOKIE_OPTIONS } from '@/lib/security/csrf';

/**
 * POST /api/auth/set-refresh
 * Receives a refresh token from the client after login and stores it in an
 * httpOnly cookie so it is never accessible to JavaScript.
 *
 * The cookie is set with SameSite=Strict for CSRF protection (Requirement 24.1).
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

  const { refreshToken, user } = body as { refreshToken: string; user?: any };

  const response = NextResponse.json({
    success: true,
    ...(user ? { user: { ...user, role: user.globalRole } } : {}),
  });
  response.cookies.set(REFRESH_TOKEN_COOKIE, refreshToken, REFRESH_TOKEN_COOKIE_OPTIONS);

  return response;
}
