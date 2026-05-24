import { cn } from '../lib/utils';

function Skeleton({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'animate-pulse rounded-md bg-white/10 border border-white/5 shadow-inner',
        className
      )}
      {...props}
    />
  );
}

export { Skeleton };
