'use client';

import { useCallback, useMemo } from 'react';
import { useTranslations } from 'next-intl';
import { AlertCircle, RefreshCw, Search } from 'lucide-react';
import { Button, Input, Card } from '@zeny/ui';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface ColumnDef<T> {
  key: string;
  header: string;
  render: (item: T) => React.ReactNode;
  sortable?: boolean;
  className?: string;
}

export interface DataTableProps<T> {
  /** Data rows to display */
  data: T[];
  /** Whether data is currently loading */
  loading: boolean;
  /** Apollo error object (if any) */
  error?: { message: string } | null;

  /** Column definitions */
  columns: ColumnDef<T>[];

  /** Whether there is a next page available */
  hasNextPage: boolean;
  /** Callback to load the next page */
  onLoadMore: () => void;

  /** Enable row selection with checkboxes */
  selectable?: boolean;
  /** Currently selected row IDs */
  selectedIds?: Set<string>;
  /** Callback when selection changes */
  onSelectionChange?: (ids: Set<string>) => void;
  /** Function to extract a unique ID from a row item */
  getId?: (item: T) => string;

  /** Current search input value (controlled) */
  searchValue?: string;
  /** Callback when search input changes (debounce handled externally) */
  onSearchChange?: (value: string) => void;
  /** Placeholder text for the search input */
  searchPlaceholder?: string;

  /** Message to display when data is empty */
  emptyMessage: string;
  /** Callback to retry a failed query */
  onRetry?: () => void;
}

// ---------------------------------------------------------------------------
// Skeleton rows for loading state
// ---------------------------------------------------------------------------

function TableSkeleton({ columns, rows = 5 }: Readonly<{ columns: number; rows?: number }>) {
  return (
    <>
      {Array.from({ length: rows }).map((_, rowIdx) => (
        // eslint-disable-next-line react/no-array-index-key
        <tr key={`skeleton-row-${rowIdx}`} className="animate-pulse">
          {Array.from({ length: columns }).map((_, colIdx) => (
            <td key={`skeleton-col-${rowIdx}-${colIdx}`} className="px-4 py-3">
              <div className="h-4 bg-muted rounded w-3/4" />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}

// ---------------------------------------------------------------------------
// DataTable Component
// ---------------------------------------------------------------------------

export function DataTable<T>({
  data,
  loading,
  error,
  columns,
  hasNextPage,
  onLoadMore,
  selectable = false,
  selectedIds,
  onSelectionChange,
  getId,
  searchValue,
  onSearchChange,
  searchPlaceholder,
  emptyMessage,
  onRetry,
}: Readonly<DataTableProps<T>>) {
  const t = useTranslations('common');

  // Compute total column count (including checkbox column if selectable)
  const totalColumns = selectable ? columns.length + 1 : columns.length;

  // Selection helpers
  const allSelected = useMemo(() => {
    if (!selectable || !selectedIds || !getId || data.length === 0) return false;
    return data.every((item) => selectedIds.has(getId(item)));
  }, [selectable, selectedIds, getId, data]);

  const handleSelectAll = useCallback(() => {
    if (!onSelectionChange || !getId) return;
    if (allSelected) {
      onSelectionChange(new Set());
    } else {
      onSelectionChange(new Set(data.map((item) => getId(item))));
    }
  }, [allSelected, data, getId, onSelectionChange]);

  const handleSelectRow = useCallback(
    (id: string) => {
      if (!onSelectionChange || !selectedIds) return;
      const next = new Set(selectedIds);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      onSelectionChange(next);
    },
    [onSelectionChange, selectedIds],
  );

  // ----- Error state -----
  if (error && !loading && data.length === 0) {
    return (
      <Card className="p-6">
        <div className="flex flex-col items-center justify-center gap-4 py-8 text-center">
          <AlertCircle className="h-10 w-10 text-destructive" aria-hidden="true" />
          <div>
            <p className="text-sm font-medium text-destructive">{error.message}</p>
          </div>
          {onRetry && (
            <Button
              variant="outline"
              size="sm"
              onClick={onRetry}
              aria-label={t('retry')}
            >
              <RefreshCw className="h-4 w-4 mr-1" aria-hidden="true" />
              {t('retry')}
            </Button>
          )}
        </div>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {/* Search input */}
      {onSearchChange !== undefined && (
        <div className="relative max-w-sm">
          <Search
            className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none"
            aria-hidden="true"
          />
          <Input
            type="search"
            value={searchValue ?? ''}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={searchPlaceholder ?? t('search')}
            aria-label={searchPlaceholder ?? t('search')}
            className="pl-9"
          />
        </div>
      )}

      {/* Table */}
      <div className="rounded-lg border border-border overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-background-surface">
            <tr>
              {selectable && (
                <th className="px-4 py-3 text-left w-10">
                  <input
                    type="checkbox"
                    checked={allSelected}
                    onChange={handleSelectAll}
                    aria-label={t('selectAll')}
                    className="rounded border-border"
                  />
                </th>
              )}
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={`px-4 py-3 text-left font-medium text-foreground-secondary ${col.className ?? ''}`}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {/* Loading skeleton */}
            {loading && data.length === 0 && (
              <TableSkeleton columns={totalColumns} rows={5} />
            )}

            {/* Empty state */}
            {!loading && data.length === 0 && !error && (
              <tr>
                <td
                  colSpan={totalColumns}
                  className="px-4 py-12 text-center text-foreground-secondary"
                >
                  {emptyMessage}
                </td>
              </tr>
            )}

            {/* Data rows */}
            {data.map((item, idx) => {
              const id = getId ? getId(item) : String(idx);
              const isSelected = selectedIds?.has(id) ?? false;

              return (
                <tr
                  key={id}
                  className={`hover:bg-background-surface/50 transition-colors ${
                    isSelected ? 'bg-primary/5' : ''
                  }`}
                  tabIndex={0}
                  aria-selected={selectable ? isSelected : undefined}
                >
                  {selectable && (
                    <td className="px-4 py-3">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => handleSelectRow(id)}
                        aria-label={`${t('selectRow')} ${id}`}
                        className="rounded border-border"
                      />
                    </td>
                  )}
                  {columns.map((col) => (
                    <td key={col.key} className={`px-4 py-3 ${col.className ?? ''}`}>
                      {col.render(item)}
                    </td>
                  ))}
                </tr>
              );
            })}

            {/* Inline loading indicator when loading more */}
            {loading && data.length > 0 && (
              <TableSkeleton columns={totalColumns} rows={3} />
            )}
          </tbody>
        </table>
      </div>

      {/* Load More button (cursor pagination) */}
      {hasNextPage && !loading && (
        <div className="flex justify-center pt-2">
          <Button
            variant="outline"
            onClick={onLoadMore}
            aria-label={t('loadMore')}
          >
            {t('loadMore')}
          </Button>
        </div>
      )}
    </div>
  );
}
