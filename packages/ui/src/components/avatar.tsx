import * as React from 'react';
import { cn } from '../lib/utils';

export interface AvatarProps extends React.HTMLAttributes<HTMLDivElement> {
  src?: string | null;
  alt?: string;
  fallback: string;
  size?: 'sm' | 'md' | 'lg';
  neon?: boolean;
}

export function Avatar({
  src,
  alt,
  fallback,
  size = 'md',
  neon = false,
  className,
  ...props
}: AvatarProps) {
  const [error, setError] = React.useState(false);

  const sizeClasses = {
    sm: 'h-8 w-8 text-xs',
    md: 'h-10 w-10 text-sm',
    lg: 'h-12 w-12 text-base',
  };

  const initials = fallback
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  return (
    <div
      className={cn(
        'relative flex shrink-0 overflow-hidden rounded-full bg-white/10 border border-white/20 select-none items-center justify-center font-bold text-white',
        sizeClasses[size],
        neon &&
          'shadow-[0_0_12px_rgba(168,85,247,0.4)] border-purple-500/50',
        className
      )}
      {...props}
    >
      {src && !error ? (
        <img
          src={src}
          alt={alt ?? 'Avatar'}
          onError={() => setError(true)}
          className="aspect-square h-full w-full object-cover"
        />
      ) : (
        <span>{initials}</span>
      )}
    </div>
  );
}
