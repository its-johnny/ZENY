interface EventCardSkeletonProps {
  className?: string;
}

export function EventCardSkeleton({ className = '' }: EventCardSkeletonProps) {
  return (
    <div
      className={`h-[280px] glass-panel rounded-2xl p-6 flex flex-col justify-between animate-pulse border border-glass-border ${className}`}
      aria-hidden="true"
    >
      <div className="space-y-4">
        <div className="h-5 w-16 rounded-full bg-foreground/10" />
        <div className="h-7 w-3/4 rounded-md bg-foreground/10" />
        <div className="h-4 w-full rounded-md bg-foreground/5" />
      </div>
      <div className="h-4 w-1/2 rounded-md bg-foreground/5" />
    </div>
  );
}

export function EventCardSkeletonGrid({ count = 6 }: { count?: number }) {
  return (
    <>
      {Array.from({ length: count }).map((_, i) => (
        <EventCardSkeleton key={i} />
      ))}
    </>
  );
}
