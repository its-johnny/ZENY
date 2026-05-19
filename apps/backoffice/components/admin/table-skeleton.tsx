interface TableSkeletonProps {
  /** Number of skeleton rows to display */
  rows?: number;
  /** Number of columns per row */
  columns?: number;
}

export function TableSkeleton({
  rows = 5,
  columns = 4,
}: Readonly<TableSkeletonProps>) {
  return (
    <output
      className="block animate-pulse space-y-3"
      aria-label="Loading table data"
    >
      {/* Header row */}
      <div className="flex gap-4 pb-2 border-b border-border">
        {Array.from({ length: columns }).map((_, j) => (
          <div
            key={`header-${j}`}
            className="h-4 bg-muted rounded flex-1"
          />
        ))}
      </div>

      {/* Data rows */}
      {Array.from({ length: rows }).map((_, i) => (
        <div key={`row-${i}`} className="flex gap-4 py-2">
          {Array.from({ length: columns }).map((_, j) => (
            <div
              key={`cell-${i}-${j}`}
              className="h-4 bg-muted rounded flex-1"
              style={{ maxWidth: j === 0 ? '40%' : undefined }}
            />
          ))}
        </div>
      ))}

      <span className="sr-only">Loading table data</span>
    </output>
  );
}
