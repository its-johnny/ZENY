/**
 * CSV Export utility for the Backoffice Admin Panel.
 *
 * Features:
 * - RFC 4180 compliant (comma/quote/newline escaping)
 * - UTF-8 BOM prefix for Excel compatibility
 * - 10,000-row limit with truncation flag
 * - Entity-specific column mappings
 * - Selection-aware export (selected rows or all loaded rows)
 */

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

/** UTF-8 Byte Order Mark for Excel compatibility */
const UTF8_BOM = '\uFEFF';

/** Maximum number of data rows in a single export */
const CSV_MAX_ROWS = 10_000;

// ---------------------------------------------------------------------------
// Column Mappings
// ---------------------------------------------------------------------------

export interface CsvColumn<T> {
  key: keyof T;
  header: string;
}

/** Column mapping for user exports */
export const USER_CSV_COLUMNS: CsvColumn<Record<string, unknown>>[] = [
  { key: 'username', header: 'Username' },
  { key: 'email', header: 'Email' },
  { key: 'globalRole', header: 'Role' },
  { key: 'verified', header: 'Verified' },
  { key: 'createdAt', header: 'Joined' },
];

/** Column mapping for event exports */
export const EVENT_CSV_COLUMNS: CsvColumn<Record<string, unknown>>[] = [
  { key: 'title', header: 'Title' },
  { key: 'companyName', header: 'Company' },
  { key: 'venueName', header: 'Venue' },
  { key: 'startDate', header: 'Start Date' },
  { key: 'visibility', header: 'Visibility' },
  { key: 'ticketCount', header: 'Ticket Count' },
];

/** Column mapping for company exports */
export const COMPANY_CSV_COLUMNS: CsvColumn<Record<string, unknown>>[] = [
  { key: 'name', header: 'Name' },
  { key: 'contactEmail', header: 'Contact Email' },
  { key: 'website', header: 'Website' },
  { key: 'memberCount', header: 'Member Count' },
  { key: 'createdAt', header: 'Created' },
];

// ---------------------------------------------------------------------------
// Core Functions
// ---------------------------------------------------------------------------

/**
 * Escape a cell value per RFC 4180.
 * Values containing commas, double quotes, or newlines are enclosed in
 * double quotes, with internal double quotes doubled.
 */
export function escapeCell(value: unknown): string {
  const str = value == null ? '' : String(value);
  if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
    return `"${str.replaceAll('"', '""')}"`;
  }
  return str;
}

/**
 * Convert an array of objects to a CSV string (RFC 4180 compliant).
 * Does NOT include BOM — use `generateCsvExport` for full export.
 */
export function objectsToCsv<T extends Record<string, unknown>>(
  data: T[],
  columns?: CsvColumn<T>[],
): string {
  if (data.length === 0) return '';

  const cols: CsvColumn<T>[] =
    columns ??
    Object.keys(data[0]).map((key) => ({ key: key as keyof T, header: key }));

  const headerRow = cols.map((col) => escapeCell(col.header)).join(',');
  const dataRows = data.map((row) =>
    cols.map((col) => escapeCell(row[col.key])).join(','),
  );

  return [headerRow, ...dataRows].join('\r\n');
}

// ---------------------------------------------------------------------------
// Export Result
// ---------------------------------------------------------------------------

export interface CsvExportResult {
  /** Full CSV content including UTF-8 BOM */
  content: string;
  /** Generated filename in format {entity}-export-YYYY-MM-DD.csv */
  filename: string;
  /** Whether the data was truncated to the row limit */
  truncated: boolean;
}

// ---------------------------------------------------------------------------
// Main Export Function
// ---------------------------------------------------------------------------

/**
 * Generate a complete CSV export with UTF-8 BOM, row limit enforcement,
 * and selection-aware data filtering.
 *
 * @param data - All loaded rows
 * @param columns - Column definitions for the export
 * @param entityType - Entity name for the filename (e.g., 'users', 'events', 'companies')
 * @param selectedIds - Optional set of selected row IDs; if non-empty, only selected rows are exported
 * @param getId - Function to extract the ID from a row (defaults to `row.id`)
 * @returns CsvExportResult with content, filename, and truncation flag
 */
export function generateCsvExport<T extends Record<string, unknown>>(
  data: T[],
  columns: CsvColumn<T>[],
  entityType: string,
  selectedIds?: Set<string>,
  getId?: (item: T) => string,
): CsvExportResult {
  const getItemId = getId ?? ((item: T) => String((item as Record<string, unknown>).id ?? ''));

  // Filter by selection if selection exists
  const filteredData =
    selectedIds && selectedIds.size > 0
      ? data.filter((item) => selectedIds.has(getItemId(item)))
      : data;

  // Enforce row limit
  const truncated = filteredData.length > CSV_MAX_ROWS;
  const rows = truncated ? filteredData.slice(0, CSV_MAX_ROWS) : filteredData;

  // Generate CSV with BOM
  const csvBody = objectsToCsv(rows, columns);
  const content = UTF8_BOM + csvBody;

  // Generate filename
  const date = new Date().toISOString().slice(0, 10);
  const filename = `${entityType}-export-${date}.csv`;

  return { content, filename, truncated };
}

// ---------------------------------------------------------------------------
// Download Helper
// ---------------------------------------------------------------------------

/**
 * Trigger a browser download of a CSV file.
 */
export function downloadCsv(csvContent: string, filename: string): void {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

// ---------------------------------------------------------------------------
// Convenience: Check if export is available
// ---------------------------------------------------------------------------

/**
 * Returns true if export should be disabled (no data loaded).
 */
export function isExportDisabled(dataLength: number): boolean {
  return dataLength === 0;
}
