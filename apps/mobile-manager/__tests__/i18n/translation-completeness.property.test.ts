import { describe, it, expect } from '@jest/globals';
import * as fc from 'fast-check';
import es from '../../lib/i18n/es.json';
import en from '../../lib/i18n/en.json';

/**
 * Property 13: Completitud de traducciones
 *
 * **Validates: Requirements 12.3**
 *
 * Verifica que para TODA clave en es.json existe la misma clave en en.json y viceversa.
 * Ambos archivos deben tener exactamente el mismo conjunto de claves.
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

describe('Property 13: Completitud de traducciones (mobile-manager)', () => {
  const esKeys = extractKeys(es as Record<string, unknown>).sort();
  const enKeys = extractKeys(en as Record<string, unknown>).sort();

  it('es.json and en.json have exactly the same set of keys', () => {
    expect(esKeys).toEqual(enKeys);
  });

  it('for any key in es.json, it exists in en.json', () => {
    const enKeySet = new Set(enKeys);

    fc.assert(
      fc.property(
        fc.constantFrom(...esKeys),
        (key) => {
          expect(enKeySet.has(key)).toBe(true);
        },
      ),
      { numRuns: Math.min(esKeys.length, 200) },
    );
  });

  it('for any key in en.json, it exists in es.json', () => {
    const esKeySet = new Set(esKeys);

    fc.assert(
      fc.property(
        fc.constantFrom(...enKeys),
        (key) => {
          expect(esKeySet.has(key)).toBe(true);
        },
      ),
      { numRuns: Math.min(enKeys.length, 200) },
    );
  });

  it('no translation value is an empty string', () => {
    const allKeys = esKeys;

    fc.assert(
      fc.property(
        fc.constantFrom(...allKeys),
        (key) => {
          const esValue = getNestedValue(es as Record<string, unknown>, key);
          const enValue = getNestedValue(en as Record<string, unknown>, key);
          if (typeof esValue === 'string') {
            expect(esValue.length).toBeGreaterThan(0);
          }
          if (typeof enValue === 'string') {
            expect(enValue.length).toBeGreaterThan(0);
          }
        },
      ),
      { numRuns: Math.min(allKeys.length, 200) },
    );
  });
});
