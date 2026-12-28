import {
  Bell,
  Clock,
  MapPin,
  MoonStar,
  PlaneLanding,
  Ship,
  Trash2,
  X,
} from 'lucide-react';
import {useEffect, useMemo, useRef, useState} from 'react';
import {cn} from '@/lib/utils/cn';
import {useAtlasStore} from '@/store/useAtlasStore';
import {useFavoritesStore} from '@/store/useFavoritesStore';
import {
  buildValidFavoriteEntityKeys,
  useNotificationsStore,
  type AppNotification,
  type NotificationKind,
} from '@/store/useNotificationsStore';

function formatRelativeTime(createdAt: number, nowMs: number, isRtl: boolean): string {
  const diffMin = Math.max(0, Math.floor((nowMs - createdAt) / 60_000));
  if (diffMin < 1) return isRtl ? 'الآن' : 'just now';
  if (diffMin < 60) return isRtl ? `منذ ${diffMin} د` : `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return isRtl ? `منذ ${diffHr} س` : `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  return isRtl ? `منذ ${diffDay} ي` : `${diffDay}d ago`;
}

function formatExpiryRemaining(expiresAt: number, nowMs: number, isRtl: boolean): string {
  const mins = Math.max(1, Math.ceil((expiresAt - nowMs) / 60_000));
  return isRtl ? `يُحذف تلقائياً بعد ${mins} د` : `Auto-clears in ${mins}m`;
}

function NotificationKindIcon({kind}: {kind: NotificationKind}) {
  if (kind === 'prayer') {
    return (
      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
        <MoonStar className="h-4 w-4" aria-hidden="true" />
      </span>
    );
  }
  if (kind === 'aircraft') {
    return (
      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-sky-500/15 text-sky-600 dark:text-sky-400">
        <PlaneLanding className="h-4 w-4" aria-hidden="true" />
      </span>
    );
  }
  if (kind === 'vessel') {
    return (
      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-cyan-500/15 text-cyan-600 dark:text-cyan-400">
        <Ship className="h-4 w-4" aria-hidden="true" />
      </span>
    );
  }
  return (
    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-500/15 text-amber-600 dark:text-amber-400">
      <MapPin className="h-4 w-4" aria-hidden="true" />
    </span>
  );
}

export function NotificationsPopover({
  language,
  open: controlledOpen,
  onOpenChange,
}: {
  language: 'en' | 'ar';
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const isRtl = language === 'ar';
  const [internalOpen, setInternalOpen] = useState(false);
  const open = controlledOpen ?? internalOpen;
  const setOpen = (next: boolean | ((prev: boolean) => boolean)) => {
    const resolved = typeof next === 'function' ? next(open) : next;
    if (controlledOpen === undefined) setInternalOpen(resolved);
    onOpenChange?.(resolved);
  };
  const [nowMs, setNowMs] = useState(() => Date.now());
  const containerRef = useRef<HTMLDivElement | null>(null);

  const favoriteCountries = useFavoritesStore((s) => s.favoriteCountries);
  const favoriteCities = useFavoritesStore((s) => s.favoriteCities);
  const trackedAircraft = useFavoritesStore((s) => s.trackedAircraft);
  const trackedVessels = useFavoritesStore((s) => s.trackedVessels);

  const items = useNotificationsStore((s) => s.items);
  const dismissNotification = useNotificationsStore((s) => s.dismissNotification);
  const clearAllNotifications = useNotificationsStore((s) => s.clearAllNotifications);
  const markAllRead = useNotificationsStore((s) => s.markAllRead);
  const pruneNotifications = useNotificationsStore((s) => s.pruneNotifications);

  const requestFlyTo = useAtlasStore((s) => s.requestFlyTo);
  const selectCountry = useAtlasStore((s) => s.selectCountry);

  const validEntityKeys = useMemo(
    () =>
      buildValidFavoriteEntityKeys({
        favoriteCountries,
        favoriteCities,
        trackedAircraft,
        trackedVessels,
      }),
    [favoriteCountries, favoriteCities, trackedAircraft, trackedVessels],
  );

  // Immediately drop notifications linked to removed favorites
  useEffect(() => {
    pruneNotifications(validEntityKeys, Date.now());
  }, [pruneNotifications, validEntityKeys]);

  // Periodically auto-prune expired notifications (e.g., prayer alerts 15 min after Adhan)
  useEffect(() => {
    const tick = () => {
      const now = Date.now();
      setNowMs(now);
      pruneNotifications(validEntityKeys, now);
    };
    const id = window.setInterval(tick, 30_000);
    return () => window.clearInterval(id);
  }, [pruneNotifications, validEntityKeys]);

  useEffect(() => {
    if (!open) return;
    setNowMs(Date.now());
    markAllRead();
  }, [open, markAllRead]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const unreadCount = items.reduce((acc, n) => acc + (n.read ? 0 : 1), 0);

  const kindLabel = (kind: NotificationKind): string => {
    if (kind === 'prayer') return isRtl ? 'صلاة' : 'Prayer';
    if (kind === 'aircraft') return isRtl ? 'طائرة' : 'Aircraft';
    if (kind === 'vessel') return isRtl ? 'سفينة' : 'Vessel';
    return isRtl ? 'مكان' : 'Place';
  };

  const handleOpenNotification = (n: AppNotification) => {
    if (n.countryCcn3) {
      selectCountry(n.countryCcn3, n.kind === 'prayer' ? 'prayer' : 'info');
    }
    if (n.flyTo) {
      requestFlyTo(n.flyTo.lon, n.flyTo.lat, n.flyTo.zoom);
    }
    setOpen(false);
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((p) => !p)}
        title={isRtl ? 'الإشعارات الذكية' : 'Smart Notifications'}
        aria-label={isRtl ? 'الإشعارات' : 'Notifications'}
        aria-expanded={open}
        className={cn(
          'relative flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium shadow-sm backdrop-blur-xl transition-colors cursor-pointer whitespace-nowrap',
          open || unreadCount > 0
            ? 'border-emerald-500/45 bg-card/90 text-foreground hover:bg-accent'
            : 'border-border/90 bg-card/88 text-muted-foreground hover:text-foreground',
        )}
      >
        <Bell
          className={cn(
            'h-4 w-4',
            unreadCount > 0 ? 'text-emerald-600 dark:text-emerald-400' : '',
          )}
          aria-hidden="true"
        />
        {items.length > 0 && (
          <span
            dir="ltr"
            className={cn(
              'font-mono text-[10.5px] font-semibold tabular-nums',
              unreadCount > 0
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-muted-foreground',
            )}
          >
            {items.length}
          </span>
        )}
        {unreadCount > 0 && (
          <span
            aria-hidden="true"
            className="absolute end-1.5 top-1.5 h-2 w-2 rounded-full bg-emerald-500 ring-2 ring-card"
          />
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label={isRtl ? 'مركز الإشعارات' : 'Notifications center'}
          className="fixed inset-x-3 top-[4.25rem] z-50 max-h-[65dvh] overflow-hidden rounded-xl border border-border/90 bg-card/98 shadow-2xl backdrop-blur-xl sm:absolute sm:inset-x-auto sm:start-0 sm:top-12 sm:w-[356px] sm:max-h-[70vh]"
        >
          <div className="flex items-center justify-between gap-2 border-b border-border/80 px-3.5 py-2.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
              <Bell className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" />
              <span>{isRtl ? 'الإشعارات والتنبيهات' : 'Notifications'}</span>
              {items.length > 0 && (
                <span dir="ltr" className="font-mono text-[10.5px] text-muted-foreground tabular-nums">
                  ({items.length})
                </span>
              )}
            </div>
            <div className="flex items-center gap-1">
              {items.length > 0 && (
                <button
                  type="button"
                  onClick={() => clearAllNotifications()}
                  className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[10.5px] font-medium text-muted-foreground transition-colors hover:bg-rose-500/12 hover:text-rose-500 cursor-pointer"
                >
                  <Trash2 className="h-3 w-3" aria-hidden="true" />
                  <span>{isRtl ? 'مسح الكل' : 'Clear all'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label={isRtl ? 'إغلاق' : 'Close'}
                className="rounded-md p-1 text-muted-foreground hover:bg-accent hover:text-foreground cursor-pointer"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="saqr-scroll max-h-[60vh] overflow-y-auto p-3">
            {items.length === 0 ? (
              <div className="space-y-1.5 py-7 text-center">
                <Bell className="mx-auto h-6 w-6 text-muted-foreground/45" aria-hidden="true" />
                <p className="text-xs font-medium text-foreground">
                  {isRtl ? 'لا توجد إشعارات حالياً' : 'No active notifications'}
                </p>
                <p className="mx-auto max-w-[240px] text-[11px] leading-relaxed text-muted-foreground">
                  {isRtl
                    ? 'ستظهر هنا تنبيهات أوقات الصلاة للمدن المفضلة، وتنبيهات الطائرات والسفن المثبتة، وأماكنك المحفوظة. تُزال تنبيهات الأذان تلقائياً بعد 15 دقيقة.'
                    : 'Alerts for pinned cities’ prayer times, tracked aircraft & vessels, and saved places appear here. Prayer alerts auto-clear 15 minutes after Adhan.'}
                </p>
              </div>
            ) : (
              <ul className="space-y-2">
                {items.map((n) => {
                  const clickable = Boolean(n.flyTo || n.countryCcn3);
                  return (
                    <li
                      key={n.id}
                      className="flex items-start gap-2.5 rounded-lg border border-border/75 bg-background/60 p-2.5 transition-colors hover:border-border"
                    >
                      <button
                        type="button"
                        disabled={!clickable}
                        onClick={() => clickable && handleOpenNotification(n)}
                        className={cn(
                          'flex min-w-0 flex-1 items-start gap-2.5 text-start',
                          clickable ? 'cursor-pointer' : 'cursor-default',
                        )}
                      >
                        <NotificationKindIcon kind={n.kind} />
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <div className="flex items-center gap-1.5 text-[10px] font-medium text-muted-foreground">
                            <span>{kindLabel(n.kind)}</span>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">
                              {formatRelativeTime(n.createdAt, nowMs, isRtl)}
                            </span>
                          </div>
                          <p className="text-xs font-semibold leading-snug text-foreground">
                            {n.title}
                          </p>
                          <p className="text-[11px] leading-snug text-muted-foreground">
                            {n.detail}
                          </p>
                          {n.expiresAt !== null && (
                            <p className="inline-flex items-center gap-1 pt-0.5 text-[10px] text-emerald-600 dark:text-emerald-400">
                              <Clock className="h-2.5 w-2.5" aria-hidden="true" />
                              <span>{formatExpiryRemaining(n.expiresAt, nowMs, isRtl)}</span>
                            </p>
                          )}
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => dismissNotification(n.id)}
                        title={isRtl ? 'حذف الإشعار' : 'Dismiss notification'}
                        aria-label={isRtl ? 'حذف الإشعار' : 'Dismiss notification'}
                        className="shrink-0 rounded-md p-1 text-muted-foreground/75 transition-colors hover:bg-accent hover:text-foreground cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
