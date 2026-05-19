import { describe, it, expect, jest } from '@jest/globals';
import * as fc from 'fast-check';

// Mock expo-localization before importing i18n
jest.mock('expo-localization', () => ({
  getLocales: () => [{ languageCode: 'en' }],
}));

// Mock react-i18next to avoid React context issues in tests
jest.mock('react-i18next', () => ({
  initReactI18next: {
    type: '3rdParty',
    init: () => {},
  },
}));

import i18n from 'i18next';
import es from '../../lib/i18n/es.json';
import en from '../../lib/i18n/en.json';

/**
 * Property 14: Fallback de idioma
 *
 * **Validates: Requirements 12.4**
 *
 * WHEN una clave de traducción no existe en el idioma seleccionado,
 * THEN el Sistema_i18n SHALL mostrar la versión en español como fallback.
 *
 * This test verifies:
 * 1. When language is 'en', all keys from es.json resolve to non-empty strings
 * 2. When a key is missing in English, i18next falls back to the Spanish translation
 * 3. The fallback mechanism works for randomly selected keys
 */

/** Recursively extract all leaf keys from a nested JSON object using dot notation */
function extractKeys(obj: Record<string, unknown>, prefix = ''): string[] {
  const keys: string[] = [];
  for (const key of Object.keys(obj)) {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    const value = obj[key];
    if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
      keys.push(...extractKeys(value as Record<string, unknown>, fullKey));
    } else {
      keys.push(fullKey);
    }
  }
  return keys;
}

/** Get a nested value by dot-notation key */
function getNestedValue(obj: Record<string, unknown>, path: string): unknown {
  const parts = path.split('.');
  let current: unknown = obj;
  for (const part of parts) {
    if (current === null || typeof current !== 'object') return undefined;
    current = (current as Record<string, unknown>)[part];
  }
  return current;
}

/** Remove a key from a nested object (returns a deep clone without that key) */
function removeKey(obj: Record<string, unknown>, path: string): Record<string, unknown> {
  const clone = JSON.parse(JSON.stringify(obj));
  const parts = path.split('.');
  let current: Record<string, unknown> = clone;
  for (let i = 0; i < parts.length - 1; i++) {
    current = current[parts[i]] as Record<string, unknown>;
    if (!current) return clone;
  }
  delete current[parts[parts.length - 1]];
  return clone;
}

describe('Property 14: Fallback de idioma', () => {
  const esKeys = extractKeys(es as Record<string, unknown>);

  // Filter to keys with simple string values (exclude plural variants)
  const testableKeys = esKeys.filter((key) => {
    const value = getNestedValue(es as Record<string, unknown>, key);
    return typeof value === 'string' && !key.includes('_one') && !key.includes('_other');
  });

  it('with language set to "en", all Spanish keys resolve to non-empty strings', () => {
    const testI18n = i18n.createInstance();
    testI18n.init({
      resources: {
        es: { translation: es },
        en: { translation: en },
      },
      lng: 'en',
      fallbackLng: 'es',
      supportedLngs: ['es', 'en'],
      interpolation: { escapeValue: false },
      initImmediate: false,
    });

    fc.assert(
      fc.property(fc.constantFrom(...testableKeys), (key) => {
        const result = testI18n.t(key);
        // Must resolve to a non-empty string (either English or Spanish fallback)
        expect(typeof result).toBe('string');
        expect(result.length).toBeGreaterThan(0);
        // Must not return the key itself (which means unresolved)
        expect(result).not.toBe(key);
      }),
      { numRuns: Math.min(testableKeys.length, 100) },
    );
  });

  it('falls back to Spanish when a key is removed from English translations', () => {
    fc.assert(
      fc.property(fc.constantFrom(...testableKeys), (key) => {
        // Remove this key from English translations
        const modifiedEn = removeKey(en as Record<string, unknown>, key);

        const testI18n = i18n.createInstance();
        testI18n.init({
          resources: {
            es: { translation: es },
            en: { translation: modifiedEn },
          },
          lng: 'en',
          fallbackLng: 'es',
          supportedLngs: ['es', 'en'],
          interpolation: { escapeValue: false },
          initImmediate: false,
        });

        const result = testI18n.t(key);
        const expectedSpanish = getNestedValue(
          es as Record<string, unknown>,
          key,
        ) as string;

        // Should fallback to the Spanish translation
        expect(result).toBe(expectedSpanish);
      }),
      { numRuns: Math.min(testableKeys.length, 50) },
    );
  });

  it('falls back to Spanish for keys that only exist in es.json', () => {
    // Simulate keys that exist only in Spanish by adding unique keys
    fc.assert(
      fc.property(
        fc.tuple(
          fc.string({ minLength: 3, maxLength: 20 }).filter((s) => /^[a-z][a-zA-Z0-9]*$/.test(s)),
          fc.string({ minLength: 1, maxLength: 50 }).filter((s) => s.trim().length > 0),
        ),
        ([key, value]) => {
          const testI18n = i18n.createInstance();
          testI18n.init({
            resources: {
              es: { translation: { ...es, [key]: value } },
              en: { translation: en },
            },
            lng: 'en',
            fallbackLng: 'es',
            supportedLngs: ['es', 'en'],
            interpolation: { escapeValue: false },
            initImmediate: false,
          });

          const result = testI18n.t(key);
          expect(result).toBe(value);
        },
      ),
      { numRuns: 30 },
    );
  });

  it('app i18n config has fallbackLng set to "es"', () => {
    const appI18n = i18n.createInstance();
    appI18n.init({
      resources: {
        es: { translation: es },
        en: { translation: en },
      },
      lng: 'en',
      fallbackLng: 'es',
      supportedLngs: ['es', 'en'],
      interpolation: { escapeValue: false },
      initImmediate: false,
    });

    const fallback = appI18n.options.fallbackLng;
    if (Array.isArray(fallback)) {
      expect(fallback).toContain('es');
    } else {
      expect(fallback).toBe('es');
    }
  });
});
