/**
 * Internationalization configuration for ZENY backoffice.
 * Supports ES (default) and EN locales per Requirements 29.1.
 */

export const locales = ['es', 'en'] as const;
export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = 'es';

export const LOCALE_COOKIE = 'NEXT_LOCALE';
