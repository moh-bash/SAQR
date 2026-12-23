import {Activity, AlertTriangle, CloudFog, Crosshair, Wind, X} from 'lucide-react';
import type {ProximityAlert} from '@/lib/geo/proximity-alerts';
import {useAtlasStore} from '@/store/useAtlasStore';
import {useFavoritesStore} from '@/store/useFavoritesStore';

export function ProximityAlertBanner({
  alerts,
  language,
}: {
  alerts: ProximityAlert[];
  language: 'en' | 'ar';
}) {
  const isRtl = language === 'ar';
  const dismissedIds = useFavoritesStore((s) => s.dismissedAlertIds);
  const dismissAlert = useFavoritesStore((s) => s.dismissAlert);
  const requestFlyTo = useAtlasStore((s) => s.requestFlyTo);

  const visible = alerts.filter((a) => !dismissedIds.includes(a.id)).slice(0, 1);
  if (visible.length === 0) return null;

  const alert = visible[0];
  const high = alert.severity === 'high';
  const Icon =
    alert.kind === 'earthquake'
      ? Activity
      : alert.kind === 'dust' || alert.kind === 'aqi'
        ? CloudFog
        : alert.kind === 'storm'
          ? Wind
          : AlertTriangle;

  return (
    <div
      role="status"
      className={`pointer-events-auto flex max-w-md items-center gap-2.5 rounded-xl border px-3 py-2 text-xs shadow-lg backdrop-blur-xl transition-all ${
        high
          ? 'border-rose-500/40 bg-card/95 text-rose-700 dark:text-rose-200'
          : 'border-amber-500/40 bg-card/95 text-amber-800 dark:text-amber-200'
      }`}
    >
      <Icon
        className={`h-4 w-4 shrink-0 ${high ? 'text-rose-500' : 'text-amber-500'}`}
        aria-hidden="true"
      />
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold leading-tight">
          {isRtl ? alert.titleAr : alert.titleEn}
        </p>
        <p className="truncate text-[10.5px] opacity-80">
          {isRtl ? alert.detailAr : alert.detailEn}
        </p>
      </div>
      {typeof alert.lon === 'number' && typeof alert.lat === 'number' && (
        <button
          type="button"
          onClick={() => requestFlyTo(alert.lon!, alert.lat!, 6.5)}
          title={isRtl ? 'عرض على الخريطة' : 'Show on map'}
          className="shrink-0 rounded-md p-1 transition-colors hover:bg-accent cursor-pointer"
        >
          <Crosshair className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      )}
      <button
        type="button"
        onClick={() => dismissAlert(alert.id)}
        aria-label={isRtl ? 'إغلاق التنبيه' : 'Dismiss alert'}
        className="shrink-0 rounded-md p-1 opacity-70 transition-opacity hover:opacity-100 cursor-pointer"
      >
        <X className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    </div>
  );
}
