/**
 * Internationalization configuration for ZENY web platform.
 * Supports ES (default) and EN locales per Requirements 29.1, 29.6.
 */

export const locales = ['es', 'en'] as const;
export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = 'es';

export const LOCALE_COOKIE = 'NEXT_LOCALE';
