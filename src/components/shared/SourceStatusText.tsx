import {useI18n} from '@/hooks/useI18n';
import {cn} from '@/lib/utils/cn';
import type {ConnectionStatus, CorsCompatibility} from '@/types/data-source';

const STATUS_CLASS: Record<ConnectionStatus, string> = {
  connected: 'text-emerald-600 dark:text-emerald-400',
  connecting: 'text-sky-600 dark:text-sky-400',
  empty: 'text-amber-600 dark:text-amber-400',
  'rate-limited': 'text-amber-600 dark:text-amber-400',
  'cors-blocked': 'text-rose-600 dark:text-rose-400',
  error: 'text-rose-600 dark:text-rose-400',
  unsupported: 'text-rose-600 dark:text-rose-400',
  'not-configured': 'text-sky-600 dark:text-sky-400',
  planned: 'text-muted-foreground',
};

export function SourceStatusText({
  status,
  className,
}: {
  status: ConnectionStatus;
  className?: string;
}) {
  const {t} = useI18n();
  return (
    <span className={cn('text-xs font-medium', STATUS_CLASS[status], className)}>
      {t.status[status]}
    </span>
  );
}

export function CorsStatusText({
  cors,
  className,
}: {
  cors: CorsCompatibility;
  className?: string;
}) {
  const {t} = useI18n();
  return (
    <span className={cn('text-xs text-muted-foreground', className)}>{t.cors[cors]}</span>
  );
}
