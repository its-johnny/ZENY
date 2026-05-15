import { getRequestConfig } from 'next-intl/server';
import { cookies, headers } from 'next/headers';
import { defaultLocale, locales, LOCALE_COOKIE, type Locale } from './config';

/**
 * next-intl request configuration.
 * Resolves locale from cookie, then Accept-Language header, then default.
 * Missing-key fallback logs console.warn in development (Req 29.1).
 */
export default getRequestConfig(async () => {
  const cookieStore = await cookies();
  const headerStore = await headers();

  // 1. Check cookie
  const cookieLocale = cookieStore.get(LOCALE_COOKIE)?.value;
  if (cookieLocale && locales.includes(cookieLocale as Locale)) {
    const messages = (await import(`../messages/${cookieLocale}.json`)).default;
    return { locale: cookieLocale, messages };
  }

  // 2. Detect from Accept-Language header (Req 29.6)
  const acceptLanguage = headerStore.get('accept-language') ?? '';
  const detectedLocale = detectLocaleFromHeader(acceptLanguage);

  const locale = detectedLocale ?? defaultLocale;
  const messages = (await import(`../messages/${locale}.json`)).default;

  return {
    locale,
    messages,
    onError(error) {
      if (process.env.NODE_ENV === 'development') {
        console.warn(`[next-intl] ${error.message}`);
      }
    },
    getMessageFallback({ namespace, key }) {
      const fullKey = namespace ? `${namespace}.${key}` : key;
      if (process.env.NODE_ENV === 'development') {
        console.warn(`[next-intl] Missing translation key: ${fullKey}`);
      }
      return fullKey;
    },
  };
});

/**
 * Parse Accept-Language header and return the best matching locale.
 * Returns undefined if no supported locale is found.
 */
function detectLocaleFromHeader(header: string): Locale | undefined {
  if (!header) return undefined;

  // Parse "es-ES,es;q=0.9,en;q=0.8" format
  const languages = header
    .split(',')
    .map((part) => {
      const [lang, qPart] = part.trim().split(';');
      const q = qPart ? parseFloat(qPart.replace('q=', '')) : 1;
      return { lang: lang.trim().toLowerCase(), q };
    })
    .sort((a, b) => b.q - a.q);

  for (const { lang } of languages) {
    // Check exact match first (e.g., "es", "en")
    if (locales.includes(lang as Locale)) {
      return lang as Locale;
    }
    // Check language prefix (e.g., "es-ES" -> "es")
    const prefix = lang.split('-')[0];
    if (locales.includes(prefix as Locale)) {
      return prefix as Locale;
    }
  }

  return undefined;
}
