import {cn} from '@/lib/utils/cn';
import {EMPTY_PLACEHOLDER} from '@/lib/utils/format';

interface MetricPlaceholderCardProps {
  label: string;
  unit?: string;
  statusNote: string;
  sourceNote: string;
  value?: string;
  className?: string;
}

/**
 * Displays honest empty metric placeholders in Phase 01 without fabricating global statistics.
 */
export function MetricPlaceholderCard({
  label,
  unit,
  statusNote,
  sourceNote,
  value = EMPTY_PLACEHOLDER,
  className,
}: MetricPlaceholderCardProps) {
  return (
    <div
      className={cn(
        'flex flex-col justify-between rounded-lg border border-border bg-card p-5',
        className,
      )}
    >
      <div className="space-y-1">
        <p className="text-xs font-medium text-muted-foreground">{label}</p>
        <div className="flex items-baseline gap-2 pt-1">
          <span className="font-mono text-2xl font-semibold tracking-tight text-foreground tabular-nums">
            {value}
          </span>
          {unit && <span className="font-mono text-xs text-muted-foreground">{unit}</span>}
        </div>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-border pt-3 text-xs text-muted-foreground">
        <span>{statusNote}</span>
        <span aria-hidden="true">·</span>
        <span className="font-mono">{sourceNote}</span>
      </div>
    </div>
  );
}
