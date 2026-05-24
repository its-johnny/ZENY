import * as React from 'react';
import { cn } from '../lib/utils';

export interface StatCardProps extends React.HTMLAttributes<HTMLDivElement> {
  title: string;
  value: string | number;
  change?: string | number;
  trend?: 'up' | 'down' | 'neutral';
  icon?: React.ReactNode;
}

export function StatCard({
  title,
  value,
  change,
  trend,
  icon,
  className,
  ...props
}: StatCardProps) {
  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-xl bg-white/5 border border-white/10 p-6 backdrop-blur-md shadow-xl transition-all duration-300 hover:border-purple-500/30 hover:shadow-[0_0_20px_rgba(168,85,247,0.15)] flex flex-col justify-between min-h-[140px]',
        className
      )}
      {...props}
    >
      {/* Refraction top light effect */}
      <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/20 to-transparent" />

      <div className="flex justify-between items-start mb-2">
        <span className="text-sm font-medium text-white/60 tracking-wide uppercase">
          {title}
        </span>
        {icon && (
          <div className="text-white/40 bg-white/5 p-2 rounded-lg border border-white/10">
            {icon}
          </div>
        )}
      </div>

      <div>
        <h3 className="text-3xl font-bold tracking-tight text-white mb-2 font-mono">
          {value}
        </h3>
        {change !== undefined && (
          <div className="flex items-center space-x-1.5 text-xs font-semibold">
            {trend === 'up' && (
              <span className="text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                +{change}
              </span>
            )}
            {trend === 'down' && (
              <span className="text-rose-400 bg-rose-500/10 px-2 py-0.5 rounded-full border border-rose-500/20">
                {change}
              </span>
            )}
            {trend === 'neutral' && (
              <span className="text-white/50 bg-white/10 px-2 py-0.5 rounded-full border border-white/10">
                {change}
              </span>
            )}
            <span className="text-white/40">vs last month</span>
          </div>
        )}
      </div>
    </div>
  );
}
