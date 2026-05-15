/**
 * Convert an array of objects to a CSV string.
 * Handles escaping of commas, quotes, and newlines within values.
 */
export function objectsToCsv<T extends Record<string, unknown>>(
  data: T[],
  columns?: { key: keyof T; header: string }[],
): string {
  if (data.length === 0) return '';

  const cols = columns ?? Object.keys(data[0]).map((key) => ({ key: key as keyof T, header: String(key) }));

  const escapeCell = (value: unknown): string => {
    const str = value == null ? '' : String(value);
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const headerRow = cols.map((col) => escapeCell(col.header)).join(',');
  const dataRows = data.map((row) =>
    cols.map((col) => escapeCell(row[col.key])).join(','),
  );

  return [headerRow, ...dataRows].join('\n');
}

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
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
