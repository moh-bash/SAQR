import {TrendingDown, TrendingUp} from 'lucide-react';
import {useId, useState} from 'react';
import {formatCompactNumber} from '@/lib/utils/format';
import type {WorldBankHistoryPoint, WorldBankMetric} from '@/types/atlas';

function formatMetricValue(value: number, unit: WorldBankMetric['unit']): string {
  if (unit === 'usd') return `$${formatCompactNumber(value)}`;
  if (unit === 'percent') return `${value.toFixed(1)}%`;
  return value.toFixed(1);
}

export function MiniSparkline({
  data,
  unit,
  color = '#10b981',
  height = 36,
  invertTrendColor = false,
}: {
  data: WorldBankHistoryPoint[];
  unit: WorldBankMetric['unit'];
  color?: string;
  height?: number;
  invertTrendColor?: boolean;
}) {
  const gradId = useId();
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  if (!data || data.length < 2) return null;

  const values = data.map((d) => d.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || Math.abs(max) * 0.1 || 1;
  const padY = 4;
  const W = 180;
  const H = height;

  const points = data.map((d, i) => {
    const x = (i / (data.length - 1)) * W;
    const y = padY + (H - padY * 2) - ((d.value - min) / span) * (H - padY * 2);
    return {x, y, ...d};
  });

  const linePath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');
  const areaPath = `${linePath} L ${W} ${H} L 0 ${H} Z`;

  const delta = data[data.length - 1].value - data[0].value;
  const strokeColor =
    invertTrendColor
      ? delta > 0
        ? '#f43f5e'
        : '#10b981'
      : color;
  const active = hoverIdx !== null ? points[hoverIdx] : null;

  return (
    <div
      className="relative select-none"
      onMouseLeave={() => setHoverIdx(null)}
    >
      <svg
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="none"
        className="w-full overflow-visible"
        style={{height}}
        onMouseMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
          const idx = Math.round(ratio * (points.length - 1));
          setHoverIdx(idx);
        }}
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={strokeColor} stopOpacity="0.28" />
            <stop offset="100%" stopColor={strokeColor} stopOpacity="0.01" />
          </linearGradient>
        </defs>
        <path d={areaPath} fill={`url(#${gradId})`} />
        <path
          d={linePath}
          fill="none"
          stroke={strokeColor}
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {active && (
          <>
            <line
              x1={active.x}
              x2={active.x}
              y1={0}
              y2={H}
              stroke={strokeColor}
              strokeOpacity="0.4"
              strokeDasharray="2 2"
            />
            <circle
              cx={active.x}
              cy={active.y}
              r="3"
              fill={strokeColor}
              stroke="var(--gp-card)"
              strokeWidth="1.5"
            />
          </>
        )}
        {!active && (
          <circle
            cx={points[points.length - 1].x}
            cy={points[points.length - 1].y}
            r="2.4"
            fill={strokeColor}
          />
        )}
      </svg>

      {active && (
        <div
          dir="ltr"
          className="pointer-events-none absolute -top-6 left-1/2 -translate-x-1/2 whitespace-nowrap rounded border border-border bg-popover px-1.5 py-0.5 font-mono text-[10px] font-medium text-popover-foreground shadow-sm tabular-nums"
        >
          {active.year}: {formatMetricValue(active.value, unit)}
        </div>
      )}
    </div>
  );
}

export function EconomyTrendCard({
  label,
  metric,
  isRtl,
  color,
  invertTrendColor = false,
}: {
  label: string;
  metric: WorldBankMetric | undefined;
  isRtl: boolean;
  color: string;
  invertTrendColor?: boolean;
}) {
  const history = metric?.history ?? [];
  const hasSeries = history.length >= 2;
  const latest = hasSeries ? history[history.length - 1] : null;
  const first = hasSeries ? history[0] : null;
  const delta = latest && first ? latest.value - first.value : null;
  const isGood =
    delta === null ? null : invertTrendColor ? delta <= 0 : delta >= 0;

  return (
    <div className="flex flex-col justify-between gap-2.5 rounded-xl border border-border/80 bg-background/60 p-3.5">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-[11px] font-medium text-muted-foreground">{label}</p>
          <p
            dir="ltr"
            className="mt-0.5 font-mono text-lg font-bold tracking-tight text-foreground tabular-nums"
          >
            {metric?.value !== null && metric?.value !== undefined
              ? formatMetricValue(metric.value, metric.unit)
              : '—'}
          </p>
        </div>
        {delta !== null && (
          <span
            dir="ltr"
            className={`inline-flex shrink-0 items-center gap-0.5 font-mono text-[11px] font-semibold tabular-nums ${
              isGood
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {delta >= 0 ? (
              <TrendingUp className="h-3 w-3" aria-hidden="true" />
            ) : (
              <TrendingDown className="h-3 w-3" aria-hidden="true" />
            )}
            {delta >= 0 ? '+' : ''}
            {delta.toFixed(1)}
            {metric?.unit === 'percent' ? 'pp' : ''}
          </span>
        )}
      </div>

      {hasSeries ? (
        <div className="space-y-1">
          <MiniSparkline
            data={history}
            unit={metric!.unit}
            color={color}
            height={52}
            invertTrendColor={invertTrendColor}
          />
          <div
            dir="ltr"
            className="flex items-center justify-between font-mono text-[10px] text-muted-foreground tabular-nums"
          >
            <span>{first?.year}</span>
            <span className="opacity-70">
              {isRtl ? `${history.length} سنوات` : `${history.length} yrs`}
            </span>
            <span>{latest?.year}</span>
          </div>
        </div>
      ) : (
        <p className="py-3 text-center text-[11px] text-muted-foreground">
          {isRtl ? 'السلسلة الزمنية غير متوفرة' : 'Time series unavailable'}
        </p>
      )}
    </div>
  );
}
