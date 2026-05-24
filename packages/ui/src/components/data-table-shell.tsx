import * as React from 'react';
import { cn } from '../lib/utils';
import { Skeleton } from './skeleton';

export interface DataTableColumn<T> {
  header: React.ReactNode;
  accessor: (item: T) => React.ReactNode;
  className?: string;
}

export interface DataTableShellProps<T> {
  data: T[];
  columns: DataTableColumn<T>[];
  isLoading?: boolean;
  searchProps?: {
    value: string;
    onChange: (val: string) => void;
    placeholder?: string;
  };
  paginationProps?: {
    hasNextPage?: boolean;
    hasPreviousPage?: boolean;
    onNextPage?: () => void;
    onPreviousPage?: () => void;
    currentPage?: number;
  };
  actions?: React.ReactNode;
  emptyState?: React.ReactNode;
}

export function DataTableShell<T>({
  data,
  columns,
  isLoading = false,
  searchProps,
  paginationProps,
  actions,
  emptyState,
}: DataTableShellProps<T>) {
  return (
    <div className="w-full space-y-4">
      {/* Search and actions bar */}
      {(searchProps || actions) && (
        <div className="flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3">
          {searchProps && (
            <div className="relative flex-1 max-w-sm">
              <input
                type="text"
                value={searchProps.value}
                onChange={(e) => searchProps.onChange(e.target.value)}
                placeholder={searchProps.placeholder ?? 'Search...'}
                className="w-full h-10 px-4 rounded-lg bg-black/40 border border-white/10 text-white placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500/50 backdrop-blur-md transition-all"
              />
            </div>
          )}
          {actions && <div className="flex items-center gap-2">{actions}</div>}
        </div>
      )}

      {/* Table Container */}
      <div className="relative overflow-hidden rounded-xl bg-white/5 border border-white/10 backdrop-blur-md shadow-2xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/10 bg-white/5 text-white/60 text-xs font-semibold uppercase tracking-wider">
                {columns.map((col, idx) => (
                  <th
                    key={idx}
                    className={cn('px-6 py-4 font-semibold', col.className)}
                  >
                    {col.header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 text-sm text-white/90">
              {isLoading ? (
                // Skeleton Rows
                Array.from({ length: 5 }).map((_, rIdx) => (
                  <tr key={rIdx} className="bg-transparent">
                    {columns.map((_, cIdx) => (
                      <td key={cIdx} className="px-6 py-4">
                        <Skeleton className="h-4 w-full" />
                      </td>
                    ))}
                  </tr>
                ))
              ) : data.length === 0 ? (
                <tr>
                  <td colSpan={columns.length} className="px-6 py-12">
                    {emptyState ?? (
                      <div className="text-center text-white/50">
                        No results found.
                      </div>
                    )}
                  </td>
                </tr>
              ) : (
                data.map((item, rowIdx) => (
                  <tr
                    key={rowIdx}
                    className="hover:bg-white/5 transition-colors duration-150"
                  >
                    {columns.map((col, colIdx) => (
                      <td key={colIdx} className={cn('px-6 py-4', col.className)}>
                        {col.accessor(item)}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pagination Footer */}
      {paginationProps && (
        <div className="flex items-center justify-between px-2">
          <div className="text-xs text-white/40">
            {paginationProps.currentPage !== undefined && (
              <span>Page {paginationProps.currentPage}</span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={paginationProps.onPreviousPage}
              disabled={!paginationProps.hasPreviousPage || isLoading}
              className="h-9 px-4 rounded-lg bg-white/5 border border-white/10 hover:bg-white/10 text-white font-medium text-xs disabled:opacity-40 disabled:pointer-events-none transition-all"
            >
              Previous
            </button>
            <button
              onClick={paginationProps.onNextPage}
              disabled={!paginationProps.hasNextPage || isLoading}
              className="h-9 px-4 rounded-lg bg-white/5 border border-white/10 hover:bg-white/10 text-white font-medium text-xs disabled:opacity-40 disabled:pointer-events-none transition-all"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
