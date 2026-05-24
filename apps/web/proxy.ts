import { NextRequest, NextResponse } from 'next/server';
import { REFRESH_TOKEN_COOKIE } from '@/lib/auth/cookies';

/**
 * Proxy combining auth protection and locale detection.
 *
 * - Auth: Protect dashboard, backoffice, and account routes by checking for the httpOnly
 *   refresh-token cookie. If absent or blank, redirect to /login with a `next` param.
 * - i18n: Detect browser language from Accept-Language header and set the
 *   NEXT_LOCALE cookie if not already present (Req 29.6).
 *
 * Requirements: 2.1, 29.6, 37.4
 */

const LOCALE_COOKIE = 'NEXT_LOCALE';
const SUPPORTED_LOCALES = ['es', 'en'];
const DEFAULT_LOCALE = 'es';

const PROTECTED_PREFIXES = [
  '/dashboard',
  '/profile',
  '/companies',
  '/venues',
  '/manage',
  '/events/manage',
  '/backoffice',
];

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  let response: NextResponse | undefined;

  // --- Auth protection ---
  const isProtected = PROTECTED_PREFIXES.some((prefix) => pathname.startsWith(prefix));
  if (isProtected) {
    const refreshToken = request.cookies.get(REFRESH_TOKEN_COOKIE)?.value;
    if (!refreshToken || refreshToken.trim() === '') {
      const loginUrl = new URL('/login', request.url);
      loginUrl.searchParams.set('next', pathname);
      return NextResponse.redirect(loginUrl);
    }
  }

  // --- Locale detection (cookie-based, no URL prefix) ---
  const localeCookie = request.cookies.get(LOCALE_COOKIE)?.value;

  if (!localeCookie || !SUPPORTED_LOCALES.includes(localeCookie)) {
    // Detect from Accept-Language header
    const acceptLanguage = request.headers.get('accept-language') ?? '';
    const detectedLocale = detectLocale(acceptLanguage);

    response = response ?? NextResponse.next();
    response.cookies.set(LOCALE_COOKIE, detectedLocale, {
      path: '/',
      maxAge: 60 * 60 * 24 * 365, // 1 year
      sameSite: 'lax',
    });
  }

  return response ?? NextResponse.next();
}

/**
 * Parse Accept-Language header and return the best matching locale.
 */
function detectLocale(header: string): string {
  if (!header) return DEFAULT_LOCALE;

  const languages = header
    .split(',')
    .map((part) => {
      const [lang, qPart] = part.trim().split(';');
      const q = qPart ? parseFloat(qPart.replace('q=', '')) : 1;
      return { lang: lang.trim().toLowerCase(), q };
    })
    .sort((a, b) => b.q - a.q);

  for (const { lang } of languages) {
    if (SUPPORTED_LOCALES.includes(lang)) return lang;
    const prefix = lang.split('-')[0];
    if (SUPPORTED_LOCALES.includes(prefix)) return prefix;
  }

  return DEFAULT_LOCALE;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization)
     * - favicon.ico
     * - api routes
     * - public assets
     */
    '/((?!_next/static|_next/image|favicon.ico|api/).*)',
  ],
};
