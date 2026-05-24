import * as React from 'react';
import { cn } from '../lib/utils';

export interface GlassPanelProps extends React.HTMLAttributes<HTMLDivElement> {
  glow?: boolean;
  intensity?: 'low' | 'medium' | 'high';
}

export function GlassPanel({
  glow = false,
  intensity = 'medium',
  className,
  children,
  ...props
}: GlassPanelProps) {
  const intensities = {
    low: 'bg-white/[0.02] backdrop-blur-sm border-white/[0.05]',
    medium: 'bg-white/[0.05] backdrop-blur-md border-white/[0.1]',
    high: 'bg-white/[0.08] backdrop-blur-lg border-white/[0.15]',
  };

  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-xl border p-6 shadow-2xl transition-all duration-300',
        intensities[intensity],
        glow && 'hover:shadow-[0_0_25px_rgba(168,85,247,0.15)] hover:border-purple-500/30',
        className
      )}
      {...props}
    >
      {/* Light refraction edge */}
      <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/20 to-transparent" />
      {children}
    </div>
  );
}

export interface GlassNavProps extends React.HTMLAttributes<HTMLElement> {
  sticky?: boolean;
}

export function GlassNav({
  sticky = true,
  className,
  children,
  ...props
}: GlassNavProps) {
  return (
    <nav
      className={cn(
        'w-full bg-black/40 backdrop-blur-lg border-b border-white/10 px-6 py-4 shadow-md z-40 transition-all duration-300',
        sticky && 'sticky top-0',
        className
      )}
      {...props}
    >
      {children}
    </nav>
  );
}

export interface GlassModalSurfaceProps extends React.HTMLAttributes<HTMLDivElement> {}

export function GlassModalSurface({
  className,
  children,
  ...props
}: GlassModalSurfaceProps) {
  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-2xl bg-black/60 backdrop-blur-xl border border-white/20 p-8 shadow-[0_25px_50px_-12px_rgba(0,0,0,0.5)] max-w-lg w-full transition-all duration-300',
        className
      )}
      {...props}
    >
      {/* Glass highlights */}
      <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/30 to-transparent" />
      {children}
    </div>
  );
}

export interface GlassToolbarProps extends React.HTMLAttributes<HTMLDivElement> {}

export function GlassToolbar({
  className,
  children,
  ...props
}: GlassToolbarProps) {
  return (
    <div
      className={cn(
        'flex items-center gap-2 p-2 rounded-xl bg-white/[0.03] backdrop-blur-md border border-white/5 shadow-inner',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}
