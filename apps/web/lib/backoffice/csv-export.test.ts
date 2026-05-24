import {
  escapeCell,
  objectsToCsv,
  generateCsvExport,
  isExportDisabled,
  USER_CSV_COLUMNS,
  EVENT_CSV_COLUMNS,
  COMPANY_CSV_COLUMNS,
} from './csv-export';

// ---------------------------------------------------------------------------
// escapeCell - RFC 4180 compliance
// ---------------------------------------------------------------------------

describe('escapeCell', () => {
  it('returns empty string for null/undefined', () => {
    expect(escapeCell(null)).toBe('');
    expect(escapeCell(undefined)).toBe('');
  });

  it('returns plain string for values without special characters', () => {
    expect(escapeCell('hello')).toBe('hello');
    expect(escapeCell('test123')).toBe('test123');
  });

  it('wraps values containing commas in double quotes', () => {
    expect(escapeCell('hello, world')).toBe('"hello, world"');
  });

  it('wraps values containing double quotes and doubles them', () => {
    expect(escapeCell('say "hi"')).toBe('"say ""hi"""');
  });

  it('wraps values containing newlines in double quotes', () => {
    expect(escapeCell('line1\nline2')).toBe('"line1\nline2"');
  });

  it('wraps values containing carriage returns in double quotes', () => {
    expect(escapeCell('line1\rline2')).toBe('"line1\rline2"');
  });

  it('handles values with multiple special characters', () => {
    expect(escapeCell('a "b", c\nd')).toBe('"a ""b"", c\nd"');
  });

  it('converts numbers to strings', () => {
    expect(escapeCell(42)).toBe('42');
    expect(escapeCell(0)).toBe('0');
  });

  it('converts booleans to strings', () => {
    expect(escapeCell(true)).toBe('true');
    expect(escapeCell(false)).toBe('false');
  });
});

// ---------------------------------------------------------------------------
// objectsToCsv
// ---------------------------------------------------------------------------

describe('objectsToCsv', () => {
  it('returns empty string for empty array', () => {
    expect(objectsToCsv([])).toBe('');
  });

  it('generates header and data rows with CRLF line endings', () => {
    const data = [
      { name: 'Alice', age: 30 },
      { name: 'Bob', age: 25 },
    ];
    const columns = [
      { key: 'name' as const, header: 'Name' },
      { key: 'age' as const, header: 'Age' },
    ];
    const result = objectsToCsv(data, columns);
    expect(result).toBe('Name,Age\r\nAlice,30\r\nBob,25');
  });

  it('uses object keys as headers when no columns provided', () => {
    const data = [{ x: 1, y: 2 }];
    const result = objectsToCsv(data);
    expect(result).toBe('x,y\r\n1,2');
  });

  it('escapes special characters in data', () => {
    const data = [{ text: 'hello, "world"' }];
    const columns = [{ key: 'text' as const, header: 'Text' }];
    const result = objectsToCsv(data, columns);
    expect(result).toBe('Text\r\n"hello, ""world"""');
  });

  it('escapes special characters in headers', () => {
    const data = [{ val: 'ok' }];
    const columns = [{ key: 'val' as const, header: 'Value, Important' }];
    const result = objectsToCsv(data, columns);
    expect(result).toBe('"Value, Important"\r\nok');
  });
});

// ---------------------------------------------------------------------------
// generateCsvExport
// ---------------------------------------------------------------------------

describe('generateCsvExport', () => {
  const sampleData = [
    { id: '1', name: 'Alice', email: 'alice@test.com' },
    { id: '2', name: 'Bob', email: 'bob@test.com' },
    { id: '3', name: 'Charlie', email: 'charlie@test.com' },
  ];
  const columns = [
    { key: 'name' as const, header: 'Name' },
    { key: 'email' as const, header: 'Email' },
  ];

  it('prefixes content with UTF-8 BOM', () => {
    const { content } = generateCsvExport(sampleData, columns, 'users');
    expect(content.charCodeAt(0)).toBe(0xfeff);
    expect(content.startsWith('\uFEFF')).toBe(true);
  });

  it('generates filename with entity type and current date', () => {
    const { filename } = generateCsvExport(sampleData, columns, 'users');
    const today = new Date().toISOString().slice(0, 10);
    expect(filename).toBe(`users-export-${today}.csv`);
  });

  it('exports all rows when no selection provided', () => {
    const { content, truncated } = generateCsvExport(sampleData, columns, 'users');
    expect(truncated).toBe(false);
    // BOM + header + 3 data rows
    const lines = content.slice(1).split('\r\n');
    expect(lines).toHaveLength(4); // header + 3 rows
    expect(lines[0]).toBe('Name,Email');
    expect(lines[1]).toBe('Alice,alice@test.com');
    expect(lines[2]).toBe('Bob,bob@test.com');
    expect(lines[3]).toBe('Charlie,charlie@test.com');
  });

  it('exports all rows when selection is empty set', () => {
    const { content } = generateCsvExport(sampleData, columns, 'users', new Set());
    const lines = content.slice(1).split('\r\n');
    expect(lines).toHaveLength(4);
  });

  it('exports only selected rows when selection is non-empty', () => {
    const selectedIds = new Set(['1', '3']);
    const { content } = generateCsvExport(sampleData, columns, 'users', selectedIds);
    const lines = content.slice(1).split('\r\n');
    expect(lines).toHaveLength(3); // header + 2 selected rows
    expect(lines[1]).toBe('Alice,alice@test.com');
    expect(lines[2]).toBe('Charlie,charlie@test.com');
  });

  it('truncates to 10,000 rows and sets truncated flag', () => {
    // Create data with 10,001 rows
    const largeData = Array.from({ length: 10_001 }, (_, i) => ({
      id: String(i),
      name: `User ${i}`,
      email: `user${i}@test.com`,
    }));
    const { content, truncated } = generateCsvExport(largeData, columns, 'users');
    expect(truncated).toBe(true);
    // BOM + header + 10,000 data rows
    const lines = content.slice(1).split('\r\n');
    expect(lines).toHaveLength(10_001); // header + 10,000 rows
  });

  it('does not truncate when data is exactly 10,000 rows', () => {
    const exactData = Array.from({ length: 10_000 }, (_, i) => ({
      id: String(i),
      name: `User ${i}`,
      email: `user${i}@test.com`,
    }));
    const { truncated } = generateCsvExport(exactData, columns, 'users');
    expect(truncated).toBe(false);
  });

  it('uses custom getId function for selection filtering', () => {
    const data = [
      { uid: 'a', name: 'Alice', email: 'a@t.com' },
      { uid: 'b', name: 'Bob', email: 'b@t.com' },
    ];
    const selectedIds = new Set(['b']);
    const { content } = generateCsvExport(
      data,
      columns,
      'users',
      selectedIds,
      (item) => String(item.uid),
    );
    const lines = content.slice(1).split('\r\n');
    expect(lines).toHaveLength(2); // header + 1 selected row
    expect(lines[1]).toBe('Bob,b@t.com');
  });
});

// ---------------------------------------------------------------------------
// isExportDisabled
// ---------------------------------------------------------------------------

describe('isExportDisabled', () => {
  it('returns true when data length is 0', () => {
    expect(isExportDisabled(0)).toBe(true);
  });

  it('returns false when data length is greater than 0', () => {
    expect(isExportDisabled(1)).toBe(false);
    expect(isExportDisabled(100)).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// Column mappings
// ---------------------------------------------------------------------------

describe('column mappings', () => {
  it('USER_CSV_COLUMNS has correct columns per requirement 22.1', () => {
    const keys = USER_CSV_COLUMNS.map((c) => c.key);
    expect(keys).toContain('username');
    expect(keys).toContain('email');
    expect(keys).toContain('globalRole');
    expect(keys).toContain('verified');
    expect(keys).toContain('createdAt');
  });

  it('EVENT_CSV_COLUMNS has correct columns per requirement 22.2', () => {
    const keys = EVENT_CSV_COLUMNS.map((c) => c.key);
    expect(keys).toContain('title');
    expect(keys).toContain('companyName');
    expect(keys).toContain('venueName');
    expect(keys).toContain('startDate');
    expect(keys).toContain('visibility');
    expect(keys).toContain('ticketCount');
  });

  it('COMPANY_CSV_COLUMNS has correct columns per requirement 22.3', () => {
    const keys = COMPANY_CSV_COLUMNS.map((c) => c.key);
    expect(keys).toContain('name');
    expect(keys).toContain('contactEmail');
    expect(keys).toContain('website');
    expect(keys).toContain('memberCount');
    expect(keys).toContain('createdAt');
  });
});
