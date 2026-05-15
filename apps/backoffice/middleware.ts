import { NextRequest, NextResponse } from 'next/server';

/**
 * Backoffice middleware for locale detection.
 *
 * Uses a cookie-based approach (no URL prefix) to detect and persist
 * the user's preferred language from Accept-Language header.
 *
 * Requirements: 29.1, 29.6
 */

const LOCALE_COOKIE = 'NEXT_LOCALE';
const SUPPORTED_LOCALES = ['es', 'en'];
const DEFAULT_LOCALE = 'es';

export function middleware(request: NextRequest) {
  const localeCookie = request.cookies.get(LOCALE_COOKIE)?.value;

  if (!localeCookie || !SUPPORTED_LOCALES.includes(localeCookie)) {
    const acceptLanguage = request.headers.get('accept-language') ?? '';
    const detectedLocale = detectLocale(acceptLanguage);

    const response = NextResponse.next();
    response.cookies.set(LOCALE_COOKIE, detectedLocale, {
      path: '/',
      maxAge: 60 * 60 * 24 * 365, // 1 year
      sameSite: 'lax',
    });
    return response;
  }

  return NextResponse.next();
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
    '/((?!_next/static|_next/image|favicon.ico|api/).*)',
  ],
};
