'use client';

interface LineChartDataPoint {
  label: string;
  value: number;
}

interface SimpleLineChartProps {
  data: LineChartDataPoint[];
  height?: number;
  lineColor?: string;
  fillColor?: string;
  title?: string;
}

export function SimpleLineChart({
  data,
  height = 200,
  lineColor = 'var(--color-primary)',
  fillColor = 'var(--color-primary)',
  title,
}: SimpleLineChartProps) {
  if (data.length === 0) return null;

  const maxValue = Math.max(...data.map((d) => d.value), 1);
  const viewBoxWidth = 100;
  const viewBoxHeight = height / 2;
  const chartPadding = { top: 10, bottom: 20, left: 5, right: 5 };
  const chartWidth = viewBoxWidth - chartPadding.left - chartPadding.right;
  const chartHeight = viewBoxHeight - chartPadding.top - chartPadding.bottom;

  const points = data.map((point, i) => {
    const x = chartPadding.left + (i / (data.length - 1)) * chartWidth;
    const y = chartPadding.top + chartHeight - (point.value / maxValue) * chartHeight;
    return { x, y, ...point };
  });

  const linePath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`)
    .join(' ');

  const areaPath = `${linePath} L ${points[points.length - 1].x} ${chartPadding.top + chartHeight} L ${points[0].x} ${chartPadding.top + chartHeight} Z`;

  return (
    <div className="w-full" role="img" aria-label={title ?? 'Line chart'}>
      {title && (
        <p className="text-sm font-medium text-foreground-secondary mb-2">{title}</p>
      )}
      <svg
        viewBox={`0 0 ${viewBoxWidth} ${viewBoxHeight}`}
        className="w-full"
        style={{ height }}
        preserveAspectRatio="none"
      >
        {/* Area fill */}
        <path d={areaPath} fill={fillColor} opacity={0.1} />
        {/* Line */}
        <path d={linePath} fill="none" stroke={lineColor} strokeWidth={0.8} />
        {/* Data points */}
        {points.map((p, i) => (
          <g key={i}>
            <circle cx={p.x} cy={p.y} r={1.2} fill={lineColor} />
            <title>{`${p.label}: ${p.value}`}</title>
          </g>
        ))}
        {/* X-axis labels */}
        {points.map((p, i) => (
          <text
            key={`label-${i}`}
            x={p.x}
            y={viewBoxHeight - 2}
            textAnchor="middle"
            className="fill-foreground-secondary"
            style={{ fontSize: '3px' }}
          >
            {p.label}
          </text>
        ))}
      </svg>
    </div>
  );
}
