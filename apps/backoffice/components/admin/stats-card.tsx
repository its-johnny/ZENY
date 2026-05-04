interface StatsCardProps {
  title: string;
  value: string | number;
  description?: string;
  status?: 'ok' | 'degraded' | 'error' | 'unknown';
}

const statusColors: Record<NonNullable<StatsCardProps['status']>, string> = {
  ok: 'text-green-400',
  degraded: 'text-yellow-400',
  error: 'text-destructive',
  unknown: 'text-foreground-secondary',
};

export function StatsCard({ title, value, description, status }: StatsCardProps) {
  return (
    <div className="rounded-lg border border-border bg-background-card p-6 space-y-2">
      <p className="text-sm font-medium text-foreground-secondary">{title}</p>
      <p
        className={[
          'text-2xl font-bold',
          status ? statusColors[status] : 'text-foreground',
        ].join(' ')}
      >
        {value}
      </p>
      {description && (
        <p className="text-xs text-foreground-secondary">{description}</p>
      )}
    </div>
  );
}
