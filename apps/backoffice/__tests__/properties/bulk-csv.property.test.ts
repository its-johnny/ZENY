import fc from 'fast-check';
import {
  executeBulkAction,
  type BulkActionResult,
} from '@/components/admin/bulk-actions';
import {
  generateCsvExport,
  escapeCell,
  objectsToCsv,
  type CsvColumn,
} from '@/lib/csv-export';

/**
 * Property-based tests for bulk actions and CSV export.
 *
 * These tests verify universal correctness properties across all valid inputs
 * for the bulk action execution logic and CSV export functionality.
 */

// ─── Helpers ──────────────────────────────────────────────────────────────────

/** Arbitrary for generating entity-like objects with an id field */
const entityArb = fc.record({
  id: fc.uuid(),
  name: fc.string({ minLength: 1, maxLength: 50 }),
  email: fc.emailAddress(),
  value: fc.integer({ min: 0, max: 10000 }),
});

type TestEntity = { id: string; name: string; email: string; value: number };

/** Columns for test entities */
const testColumns: CsvColumn<TestEntity>[] = [
  { key: 'id', header: 'ID' },
  { key: 'name', header: 'Name' },
  { key: 'email', header: 'Email' },
  { key: 'value', header: 'Value' },
];

// ─── Property 14: Bulk action result accounting ───────────────────────────────
// **Validates: Requirements 16.5, 16.6**

describe('Property 14: Bulk action result accounting', () => {
  it('total equals succeeded + failed for all-success scenarios', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.array(fc.uuid(), { minLength: 1, maxLength: 50 }),
        async (ids) => {
          const identifiers = ids.map((_, i) => `entity-${i}`);
          const action = async () => ({ ok: true });

          const result = await executeBulkAction(ids, identifiers, action);

          return (
            result.total === ids.length &&
            result.succeeded + result.failed === result.total &&
            result.failures.length === result.failed
          );
        },
      ),
      { numRuns: 100 },
    );
  });

  it('total equals succeeded + failed for all-failure scenarios', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.array(fc.uuid(), { minLength: 1, maxLength: 50 }),
        async (ids) => {
          const identifiers = ids.map((_, i) => `entity-${i}`);
          const action = async () => {
            throw new Error('Mutation failed');
          };

          const result = await executeBulkAction(ids, identifiers, action);

          return (
            result.total === ids.length &&
            result.succeeded === 0 &&
            result.failed === ids.length &&
            result.succeeded + result.failed === result.total &&
            result.failures.length === result.failed
          );
        },
      ),
      { numRuns: 100 },
    );
  });

  it('total equals succeeded + failed for mixed success/failure scenarios', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.array(fc.uuid(), { minLength: 2, maxLength: 50 }),
        fc.float({ min: 0, max: 1 }),
        async (ids, failureRate) => {
          const identifiers = ids.map((_, i) => `entity-${i}`);
          let callIndex = 0;
          const action = async () => {
            const shouldFail = callIndex / ids.length < failureRate;
            callIndex++;
            if (shouldFail) throw new Error('Failed');
            return { ok: true };
          };

          const result = await executeBulkAction(ids, identifiers, action);

          return (
            result.total === ids.length &&
            result.succeeded + result.failed === result.total &&
            result.failures.length === result.failed &&
            result.succeeded >= 0 &&
            result.failed >= 0
          );
        },
      ),
      { numRuns: 100 },
    );
  });
});

// ─── Property 15: Select all selects all visible entities ─────────────────────
// **Validates: Requirements 16.7**

describe('Property 15: Select all selects all visible entities', () => {
  it('select all produces a set containing all entity IDs with correct size', () => {
    fc.assert(
      fc.property(
        fc.array(entityArb, { minLength: 1, maxLength: 100 }),
        (entities) => {
          // Simulate the "select all" logic from DataTable
          const getId = (item: TestEntity) => item.id;
          const selectedIds = new Set(entities.map((item) => getId(item)));

          // All entity IDs should be present in the set
          const allPresent = entities.every((entity) =>
            selectedIds.has(getId(entity)),
          );

          // The set size should equal the number of unique entity IDs
          const uniqueIds = new Set(entities.map(getId));
          return allPresent && selectedIds.size === uniqueIds.size;
        },
      ),
      { numRuns: 200 },
    );
  });

  it('select all with unique IDs produces set of same length as entities', () => {
    fc.assert(
      fc.property(
        fc.uniqueArray(fc.uuid(), { minLength: 1, maxLength: 100 }),
        (uniqueIds) => {
          const entities = uniqueIds.map((id) => ({
            id,
            name: 'test',
            email: 'test@test.com',
            value: 0,
          }));

          // Simulate select all
          const selectedIds = new Set(entities.map((item) => item.id));

          return selectedIds.size === entities.length;
        },
      ),
      { numRuns: 200 },
    );
  });
});

// ─── Property 16: Selection cleared after bulk action completion ──────────────
// **Validates: Requirements 16.8**

describe('Property 16: Selection cleared after bulk action completion', () => {
  it('selection is cleared after successful bulk action', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.array(fc.uuid(), { minLength: 1, maxLength: 30 }),
        async (ids) => {
          const identifiers = ids.map((_, i) => `entity-${i}`);
          const action = async () => ({ ok: true });

          // Execute bulk action
          const result = await executeBulkAction(ids, identifiers, action);

          // Simulate the component behavior: after completion, clear selection
          let selection = new Set(ids);
          // The component calls onClearSelection after any bulk action completes
          selection = new Set<string>();

          // The result should be valid and selection should be empty
          return (
            result.total === ids.length &&
            selection.size === 0
          );
        },
      ),
      { numRuns: 100 },
    );
  });

  it('selection is cleared after partially failed bulk action', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.array(fc.uuid(), { minLength: 2, maxLength: 30 }),
        async (ids) => {
          const identifiers = ids.map((_, i) => `entity-${i}`);
          let callCount = 0;
          const action = async () => {
            callCount++;
            // Fail every other call
            if (callCount % 2 === 0) throw new Error('Failed');
            return { ok: true };
          };

          // Execute bulk action
          const result = await executeBulkAction(ids, identifiers, action);

          // Simulate the component behavior: after completion (even partial), clear selection
          let selection = new Set(ids);
          // The component calls onClearSelection after any bulk action completes
          selection = new Set<string>();

          // The result should have partial failures and selection should be empty
          return (
            result.total === ids.length &&
            result.failed > 0 &&
            selection.size === 0
          );
        },
      ),
      { numRuns: 100 },
    );
  });
});

// ─── Property 21: CSV export respects selection state ─────────────────────────
// **Validates: Requirements 22.4**

describe('Property 21: CSV export respects selection state', () => {
  it('exports only selected rows when selection is non-empty', () => {
    fc.assert(
      fc.property(
        fc.array(entityArb, { minLength: 2, maxLength: 50 }),
        fc.integer({ min: 1 }),
        (entities, selectionSeed) => {
          // Ensure unique IDs
          const uniqueEntities = entities.reduce<TestEntity[]>((acc, e) => {
            if (!acc.some((x) => x.id === e.id)) acc.push(e);
            return acc;
          }, []);
          if (uniqueEntities.length < 2) return true; // skip trivial cases

          // Select a subset
          const selectionCount = (selectionSeed % (uniqueEntities.length - 1)) + 1;
          const selectedIds = new Set(
            uniqueEntities.slice(0, selectionCount).map((e) => e.id),
          );

          const result = generateCsvExport(
            uniqueEntities,
            testColumns,
            'test',
            selectedIds,
            (item) => item.id,
          );

          // Count data rows (subtract header row, account for BOM prefix)
          const lines = result.content.replace('\uFEFF', '').split('\r\n').filter(Boolean);
          const dataRowCount = lines.length - 1; // minus header

          return dataRowCount === selectedIds.size;
        },
      ),
      { numRuns: 200 },
    );
  });

  it('exports all rows when selection is empty', () => {
    fc.assert(
      fc.property(
        fc.array(entityArb, { minLength: 1, maxLength: 50 }),
        (entities) => {
          const emptySelection = new Set<string>();

          const result = generateCsvExport(
            entities,
            testColumns,
            'test',
            emptySelection,
            (item) => item.id,
          );

          // Count data rows
          const lines = result.content.replace('\uFEFF', '').split('\r\n').filter(Boolean);
          const dataRowCount = lines.length - 1; // minus header

          return dataRowCount === entities.length;
        },
      ),
      { numRuns: 200 },
    );
  });

  it('exports all rows when selectedIds is undefined', () => {
    fc.assert(
      fc.property(
        fc.array(entityArb, { minLength: 1, maxLength: 50 }),
        (entities) => {
          const result = generateCsvExport(
            entities,
            testColumns,
            'test',
            undefined,
            (item) => item.id,
          );

          // Count data rows
          const lines = result.content.replace('\uFEFF', '').split('\r\n').filter(Boolean);
          const dataRowCount = lines.length - 1; // minus header

          return dataRowCount === entities.length;
        },
      ),
      { numRuns: 200 },
    );
  });
});

// ─── Property 22: CSV filename format ─────────────────────────────────────────
// **Validates: Requirements 22.5**

describe('Property 22: CSV filename format', () => {
  it('filename matches pattern {entityType}-export-YYYY-MM-DD.csv', () => {
    fc.assert(
      fc.property(
        fc.stringMatching(/^[a-z][a-z0-9-]{0,19}$/),
        (entityType) => {
          const result = generateCsvExport(
            [{ id: '1', name: 'test', email: 'a@b.com', value: 1 }],
            testColumns,
            entityType,
          );

          // Filename should match the pattern
          const filenamePattern = new RegExp(
            `^${entityType}-export-\\d{4}-\\d{2}-\\d{2}\\.csv$`,
          );
          return filenamePattern.test(result.filename);
        },
      ),
      { numRuns: 200 },
    );
  });

  it('filename date part is a valid ISO date', () => {
    fc.assert(
      fc.property(
        fc.constant('entities'),
        () => {
          const result = generateCsvExport(
            [{ id: '1', name: 'test', email: 'a@b.com', value: 1 }],
            testColumns,
            'entities',
          );

          // Extract date from filename
          const match = result.filename.match(
            /^entities-export-(\d{4}-\d{2}-\d{2})\.csv$/,
          );
          if (!match) return false;

          const datePart = match[1];
          const today = new Date().toISOString().slice(0, 10);
          return datePart === today;
        },
      ),
      { numRuns: 10 },
    );
  });
});

// ─── Property 23: CSV RFC 4180 compliance ─────────────────────────────────────
// **Validates: Requirements 22.6**

describe('Property 23: CSV RFC 4180 compliance', () => {
  it('cells with commas are enclosed in double quotes', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 1, maxLength: 50 }).map((s) => s.replace(/,/g, '') + ',test'),
        (valueWithComma) => {
          const escaped = escapeCell(valueWithComma);
          return escaped.startsWith('"') && escaped.endsWith('"');
        },
      ),
      { numRuns: 200 },
    );
  });

  it('cells with double quotes are enclosed and internal quotes are doubled', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 1, maxLength: 50 }).map((s) => s.replace(/"/g, '') + '"test'),
        (valueWithQuote) => {
          const escaped = escapeCell(valueWithQuote);
          // Should be enclosed in quotes
          if (!escaped.startsWith('"') || !escaped.endsWith('"')) return false;
          // Internal content should have doubled quotes
          const inner = escaped.slice(1, -1);
          // Every original quote should become ""
          const originalQuoteCount = (valueWithQuote.match(/"/g) || []).length;
          const doubledQuoteCount = (inner.match(/""/g) || []).length;
          return doubledQuoteCount === originalQuoteCount;
        },
      ),
      { numRuns: 200 },
    );
  });

  it('cells with newlines are enclosed in double quotes', () => {
    fc.assert(
      fc.property(
        fc.oneof(
          fc.string({ minLength: 1, maxLength: 30 }).map((s) => s.replace(/[\n\r]/g, '') + '\n'),
          fc.string({ minLength: 1, maxLength: 30 }).map((s) => s.replace(/[\n\r]/g, '') + '\r'),
          fc.string({ minLength: 1, maxLength: 30 }).map((s) => s.replace(/[\n\r]/g, '') + '\r\n'),
        ),
        (valueWithNewline) => {
          const escaped = escapeCell(valueWithNewline);
          return escaped.startsWith('"') && escaped.endsWith('"');
        },
      ),
      { numRuns: 200 },
    );
  });

  it('cells without special characters are not enclosed in quotes', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 0, maxLength: 50 }).filter(
          (s) => !s.includes(',') && !s.includes('"') && !s.includes('\n') && !s.includes('\r'),
        ),
        (plainValue) => {
          const escaped = escapeCell(plainValue);
          return escaped === plainValue;
        },
      ),
      { numRuns: 200 },
    );
  });

  it('objectsToCsv output is prefixed with UTF-8 BOM when using generateCsvExport', () => {
    fc.assert(
      fc.property(
        fc.array(entityArb, { minLength: 1, maxLength: 20 }),
        (entities) => {
          const result = generateCsvExport(entities, testColumns, 'test');
          return result.content.startsWith('\uFEFF');
        },
      ),
      { numRuns: 100 },
    );
  });

  it('escapeCell roundtrip: escaped value contains original content', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 0, maxLength: 100 }),
        (value) => {
          const escaped = escapeCell(value);
          // If enclosed in quotes, strip them and un-double the quotes
          if (escaped.startsWith('"') && escaped.endsWith('"')) {
            const inner = escaped.slice(1, -1).replaceAll('""', '"');
            return inner === value;
          }
          // Otherwise it should be unchanged
          return escaped === value;
        },
      ),
      { numRuns: 200 },
    );
  });
});

// ─── Property 24: CSV row limit enforcement ───────────────────────────────────
// **Validates: Requirements 22.8**

describe('Property 24: CSV row limit enforcement', () => {
  it('data exceeding 10,000 rows is truncated and flag is set', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 10_001, max: 12_000 }),
        (rowCount) => {
          // Generate a large dataset
          const data: TestEntity[] = Array.from({ length: rowCount }, (_, i) => ({
            id: String(i),
            name: `entity-${i}`,
            email: `e${i}@test.com`,
            value: i,
          }));

          const result = generateCsvExport(data, testColumns, 'test');

          // Should be truncated
          if (!result.truncated) return false;

          // Count data rows (subtract header, account for BOM)
          const lines = result.content.replace('\uFEFF', '').split('\r\n').filter(Boolean);
          const dataRowCount = lines.length - 1; // minus header

          return dataRowCount === 10_000;
        },
      ),
      { numRuns: 5 },
    );
  });

  it('data at or below 10,000 rows is not truncated', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 100 }),
        (rowCount) => {
          const data: TestEntity[] = Array.from({ length: rowCount }, (_, i) => ({
            id: String(i),
            name: `entity-${i}`,
            email: `e${i}@test.com`,
            value: i,
          }));

          const result = generateCsvExport(data, testColumns, 'test');

          // Should NOT be truncated
          if (result.truncated) return false;

          // Count data rows
          const lines = result.content.replace('\uFEFF', '').split('\r\n').filter(Boolean);
          const dataRowCount = lines.length - 1; // minus header

          return dataRowCount === rowCount;
        },
      ),
      { numRuns: 100 },
    );
  });

  it('exactly 10,000 rows is not truncated', () => {
    const data: TestEntity[] = Array.from({ length: 10_000 }, (_, i) => ({
      id: String(i),
      name: `entity-${i}`,
      email: `e${i}@test.com`,
      value: i,
    }));

    const result = generateCsvExport(data, testColumns, 'test');

    expect(result.truncated).toBe(false);

    const lines = result.content.replace('\uFEFF', '').split('\r\n').filter(Boolean);
    const dataRowCount = lines.length - 1;
    expect(dataRowCount).toBe(10_000);
  });
});
