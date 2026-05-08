import { NextRequest, NextResponse } from 'next/server';
import { REFRESH_TOKEN_COOKIE } from '@/lib/auth/cookies';

/**
 * Protect dashboard and account routes by checking for the httpOnly
 * refresh-token cookie. If absent, redirect to /login with a `next`
 * param so the user lands back on the intended page after signing in.
 *
 * Requirements: 2.1, 37.4
 */

const PROTECTED_PREFIXES = [
  '/dashboard',
  '/profile',
  '/companies',
  '/venues',
  '/manage',
  '/events/manage',
];

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const isProtected = PROTECTED_PREFIXES.some((prefix) => pathname.startsWith(prefix));
  if (!isProtected) return NextResponse.next();

  const hasRefreshToken = request.cookies.has(REFRESH_TOKEN_COOKIE);
  if (!hasRefreshToken) {
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('next', pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/dashboard/:path*',
    '/profile/:path*',
    '/companies/:path*',
    '/venues/:path*',
    '/manage/:path*',
    '/events/manage/:path*',
  ],
};
