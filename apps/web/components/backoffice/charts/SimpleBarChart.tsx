'use client';

interface BarChartDataPoint {
  label: string;
  value: number;
}

interface SimpleBarChartProps {
  data: BarChartDataPoint[];
  height?: number;
  barColor?: string;
  title?: string;
}

export function SimpleBarChart({
  data,
  height = 200,
  barColor = 'var(--color-primary)',
  title,
}: SimpleBarChartProps) {
  if (data.length === 0) return null;

  const maxValue = Math.max(...data.map((d) => d.value), 1);
  const barWidth = 100 / data.length;
  const barPadding = barWidth * 0.2;
  const effectiveBarWidth = barWidth - barPadding;

  return (
    <div className="w-full" role="img" aria-label={title ?? 'Bar chart'}>
      {title && (
        <p className="text-sm font-medium text-foreground-secondary mb-2">{title}</p>
      )}
      <svg
        viewBox={`0 0 100 ${height / 2}`}
        className="w-full"
        style={{ height }}
        preserveAspectRatio="none"
      >
        {data.map((point, i) => {
          const barHeight = (point.value / maxValue) * (height / 2 - 20);
          const x = i * barWidth + barPadding / 2;
          const y = height / 2 - 20 - barHeight;

          return (
            <g key={i}>
              <rect
                x={x}
                y={y}
                width={effectiveBarWidth}
                height={barHeight}
                fill={barColor}
                rx={1}
                className="opacity-80 hover:opacity-100 transition-opacity"
              />
              <title>{`${point.label}: ${point.value}`}</title>
            </g>
          );
        })}
        {/* X-axis labels */}
        {data.map((point, i) => {
          const x = i * barWidth + barWidth / 2;
          return (
            <text
              key={`label-${i}`}
              x={x}
              y={height / 2 - 2}
              textAnchor="middle"
              className="fill-foreground-secondary"
              style={{ fontSize: '3px' }}
            >
              {point.label}
            </text>
          );
        })}
      </svg>
    </div>
  );
}
