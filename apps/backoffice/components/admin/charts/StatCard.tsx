'use client';

import { TrendingUp, TrendingDown, Minus } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string | number;
  trend?: {
    value: number;
    label: string;
  };
}

export function StatCard({ title, value, trend }: StatCardProps) {
  const trendDirection = trend
    ? trend.value > 0
      ? 'up'
      : trend.value < 0
        ? 'down'
        : 'neutral'
    : null;

  const TrendIcon =
    trendDirection === 'up'
      ? TrendingUp
      : trendDirection === 'down'
        ? TrendingDown
        : Minus;

  const trendColor =
    trendDirection === 'up'
      ? 'text-green-500'
      : trendDirection === 'down'
        ? 'text-red-500'
        : 'text-foreground-secondary';

  return (
    <div className="rounded-lg border border-border bg-background-card p-6 space-y-2">
      <p className="text-sm font-medium text-foreground-secondary">{title}</p>
      <p className="text-3xl font-bold text-foreground">{value}</p>
      {trend && (
        <div className={`flex items-center gap-1 text-xs ${trendColor}`}>
          <TrendIcon className="h-3 w-3" />
          <span>
            {trend.value > 0 ? '+' : ''}
            {trend.value}% {trend.label}
          </span>
        </div>
      )}
    </div>
  );
}
