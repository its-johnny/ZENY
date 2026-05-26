interface PageSkeletonProps {
  /** Number of field rows to display in the detail section */
  fields?: number;
  /** Whether to show a header/breadcrumb skeleton */
  showHeader?: boolean;
}

export function PageSkeleton({
  fields = 6,
  showHeader = true,
}: Readonly<PageSkeletonProps>) {
  return (
    <output
      className="block animate-pulse space-y-6"
      aria-label="Cargando contenido de la página"
    >
      {showHeader && (
        <div className="space-y-3">
          {/* Breadcrumb skeleton */}
          <div className="flex items-center gap-2">
            <div className="h-3 w-16 bg-muted rounded" />
            <div className="h-3 w-3 bg-muted rounded" />
            <div className="h-3 w-24 bg-muted rounded" />
          </div>

          {/* Title and subtitle */}
          <div className="flex items-center justify-between">
            <div className="space-y-2">
              <div className="h-7 w-48 bg-muted rounded" />
              <div className="h-4 w-32 bg-muted rounded" />
            </div>
            {/* Action buttons placeholder */}
            <div className="flex gap-2">
              <div className="h-9 w-20 bg-muted rounded-md" />
              <div className="h-9 w-20 bg-muted rounded-md" />
            </div>
          </div>
        </div>
      )}

      {/* Detail fields */}
      <div className="rounded-lg border border-border bg-background-card p-6 space-y-4">
        {Array.from({ length: fields }).map((_, i) => (
          <div key={`field-${i}`} className="flex items-center gap-4">
            <div className="h-4 w-28 bg-muted rounded flex-shrink-0" />
            <div
              className="h-4 bg-muted rounded flex-1"
              style={{ maxWidth: i % 2 === 0 ? '60%' : '40%' }}
            />
          </div>
        ))}
      </div>

      <span className="sr-only">Cargando contenido de la página</span>
    </output>
  );
}
