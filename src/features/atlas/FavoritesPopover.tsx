import {Clock, Coins, MapPin, MoonStar, Plane, Ship, Star, Trash2, X} from 'lucide-react';
import {useEffect, useRef, useState} from 'react';
import {useExchangeRatesQuery} from '@/hooks/useAtlasData';
import {formatClockAtOffset, getBrowserUtcOffsetMinutes, parseUtcOffsetMinutes} from '@/lib/geo/timezone';
import {computeCityPrayerTimes} from '@/services/adapters/prayer.adapter';
import {useAtlasStore} from '@/store/useAtlasStore';
import {useFavoritesStore, type FavoriteCountry} from '@/store/useFavoritesStore';

function FavoriteCountryRow({
  fav,
  now,
  isRtl,
  onSelect,
  onRemove,
}: {
  fav: FavoriteCountry;
  now: Date;
  isRtl: boolean;
  onSelect: () => void;
  onRemove: () => void;
}) {
  const offset = parseUtcOffsetMinutes(fav.timezone) ?? getBrowserUtcOffsetMinutes(now);
  const localClock = formatClockAtOffset(now, offset, isRtl);
  const prayer = computeCityPrayerTimes(fav.lat, fav.lon, fav.cca2, now);
  const nextTime = formatClockAtOffset(prayer.nextPrayerTime, offset, isRtl);
  const fxQuery = useExchangeRatesQuery(fav.currencyCode);
  const usdRate =
    fav.currencyCode && fav.currencyCode !== 'USD'
      ? fxQuery.data?.rates['USD']
      : null;

  const prayerLabels = isRtl
    ? {fajr: 'فجر', sunrise: 'شروق', dhuhr: 'ظهر', asr: 'عصر', maghrib: 'مغرب', isha: 'عشاء'}
    : {fajr: 'Fajr', sunrise: 'Rise', dhuhr: 'Dhuhr', asr: 'Asr', maghrib: 'Mgh', isha: 'Isha'};

  return (
    <li className="group flex items-center gap-2.5 rounded-lg border border-border/70 bg-background/55 p-2.5 transition-colors hover:border-primary/40 hover:bg-accent/55">
      <button
        type="button"
        onClick={onSelect}
        className="flex min-w-0 flex-1 items-center gap-2.5 text-start cursor-pointer"
      >
        {fav.flagPng && (
          <img
            src={fav.flagPng}
            alt=""
            referrerPolicy="no-referrer"
            className="h-7 w-10 shrink-0 rounded-[4px] border border-black/10 object-cover dark:border-white/10"
          />
        )}
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-xs font-semibold text-foreground">
              {isRtl ? fav.nameArabic : fav.nameCommon}
            </span>
            <span dir="ltr" className="inline-flex shrink-0 items-center gap-1 font-mono text-[10.5px] font-medium text-foreground/85 tabular-nums">
              <Clock className="h-2.5 w-2.5 text-primary" aria-hidden="true" />
              {localClock}
            </span>
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[10.5px] text-muted-foreground">
            <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
              <MoonStar className="h-2.5 w-2.5" aria-hidden="true" />
              {prayerLabels[prayer.nextPrayer]} {nextTime}
            </span>
            {fav.currencyCode && typeof usdRate === 'number' && (
              <span dir="ltr" className="inline-flex items-center gap-1 font-mono tabular-nums">
                <Coins className="h-2.5 w-2.5 text-amber-500" aria-hidden="true" />
                1 {fav.currencyCode} = ${usdRate < 0.01 ? usdRate.toFixed(4) : usdRate.toFixed(2)}
              </span>
            )}
          </div>
        </div>
      </button>
      <button
        type="button"
        onClick={onRemove}
        title={isRtl ? 'إزالة من المفضلة' : 'Remove bookmark'}
        aria-label={isRtl ? 'إزالة من المفضلة' : 'Remove bookmark'}
        className="shrink-0 rounded-md p-1 text-muted-foreground/70 transition-colors hover:bg-rose-500/15 hover:text-rose-500 cursor-pointer"
      >
        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    </li>
  );
}

export function FavoritesPopover({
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
  const [now, setNow] = useState(() => new Date());
  const containerRef = useRef<HTMLDivElement | null>(null);

  const favoriteCountries = useFavoritesStore((s) => s.favoriteCountries);
  const favoriteCities = useFavoritesStore((s) => s.favoriteCities);
  const trackedAircraft = useFavoritesStore((s) => s.trackedAircraft);
  const trackedVessels = useFavoritesStore((s) => s.trackedVessels);
  const removeFavoriteCountry = useFavoritesStore((s) => s.removeFavoriteCountry);
  const removeFavoriteCity = useFavoritesStore((s) => s.removeFavoriteCity);
  const removeTrackedAircraft = useFavoritesStore((s) => s.removeTrackedAircraft);
  const removeTrackedVessel = useFavoritesStore((s) => s.removeTrackedVessel);

  const selectCountry = useAtlasStore((s) => s.selectCountry);
  const requestFlyTo = useAtlasStore((s) => s.requestFlyTo);

  useEffect(() => {
    if (!open) return;
    setNow(new Date());
    const id = globalThis.setInterval(() => setNow(new Date()), 30_000);
    return () => globalThis.clearInterval(id);
  }, [open]);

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
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  });

  const totalCount =
    favoriteCountries.length +
    favoriteCities.length +
    trackedAircraft.length +
    trackedVessels.length;

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((p) => !p)}
        title={isRtl ? 'المفضلة (الدول والمدن المحفوظة)' : 'Saved Favorites'}
        aria-label={isRtl ? 'المفضلة' : 'Favorites'}
        aria-expanded={open}
        className={`flex h-10 shrink-0 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium shadow-sm backdrop-blur-xl transition-colors cursor-pointer whitespace-nowrap ${
          open || totalCount > 0
            ? 'border-amber-500/40 bg-card/90 text-foreground hover:bg-accent'
            : 'border-border/90 bg-card/88 text-muted-foreground hover:text-foreground'
        }`}
      >
        <Star
          className={`h-4 w-4 ${totalCount > 0 ? 'fill-amber-400 text-amber-500' : ''}`}
          aria-hidden="true"
        />
        <span className="hidden sm:inline">{isRtl ? 'المفضلة' : 'Saved'}</span>
        {totalCount > 0 && (
          <span dir="ltr" className="font-mono text-[10.5px] font-semibold text-amber-600 dark:text-amber-400 tabular-nums">
            {totalCount}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label={isRtl ? 'قائمة المفضلة' : 'Saved locations'}
          className="fixed inset-x-3 top-[4.25rem] z-50 max-h-[65dvh] overflow-hidden rounded-xl border border-border/90 bg-card/98 shadow-2xl backdrop-blur-xl sm:absolute sm:inset-x-auto sm:start-0 sm:top-12 sm:w-[348px] sm:max-h-[70vh]"
        >
          <div className="flex items-center justify-between border-b border-border/80 px-3.5 py-2.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" aria-hidden="true" />
              <span>{isRtl ? 'المواقع والدول المحفوظة' : 'Saved Countries & Cities'}</span>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close"
              className="rounded-md p-1 text-muted-foreground hover:bg-accent hover:text-foreground cursor-pointer"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="saqr-scroll max-h-[65vh] space-y-3 overflow-y-auto p-3">
            {totalCount === 0 && (
              <p className="py-6 text-center text-xs leading-relaxed text-muted-foreground">
                {isRtl
                  ? 'اضغط على أيقونة النجمة بجانب أي دولة أو مدينة لحفظها والوصول السريع إلى ساعتها وصلاتها وعملتها.'
                  : 'Click the star icon next to any country or city to pin its live clock, prayers, and exchange rate here.'}
              </p>
            )}

            {favoriteCountries.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-[11px] font-medium text-muted-foreground">
                  {isRtl ? 'الدول المثبتة' : 'Pinned Countries'} ({favoriteCountries.length})
                </p>
                <ul className="space-y-1.5">
                  {favoriteCountries.map((fav) => (
                    <FavoriteCountryRow
                      key={fav.cca2}
                      fav={fav}
                      now={now}
                      isRtl={isRtl}
                      onSelect={() => {
                        selectCountry(fav.ccn3, 'info', fav.nameCommon);
                        requestFlyTo(fav.lon, fav.lat, 4.6);
                        setOpen(false);
                      }}
                      onRemove={() => removeFavoriteCountry(fav.cca2)}
                    />
                  ))}
                </ul>
              </div>
            )}

            {favoriteCities.length > 0 && (
              <div className="space-y-1.5 border-t border-border/60 pt-2.5">
                <p className="text-[11px] font-medium text-muted-foreground">
                  {isRtl ? 'المدن المحفوظة' : 'Pinned Cities'} ({favoriteCities.length})
                </p>
                <ul className="space-y-1.5">
                  {favoriteCities.map((city) => {
                    const offset =
                      parseUtcOffsetMinutes(city.timezone) ?? getBrowserUtcOffsetMinutes(now);
                    const prayer = computeCityPrayerTimes(city.lat, city.lon, city.countryCca2, now);
                    return (
                      <li
                        key={city.id}
                        className="flex items-center gap-2 rounded-lg border border-border/70 bg-background/55 px-2.5 py-2 text-xs hover:bg-accent/55"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            selectCountry(city.countryCcn3, 'prayer', city.countryNameEn);
                            requestFlyTo(city.lon, city.lat, 7.6);
                            setOpen(false);
                          }}
                          className="flex min-w-0 flex-1 items-center justify-between gap-2 text-start cursor-pointer"
                        >
                          <div className="min-w-0">
                            <p className="flex items-center gap-1 truncate font-medium text-foreground">
                              <MapPin className="h-3 w-3 shrink-0 text-emerald-500" />
                              <span className="truncate">
                                {isRtl && city.nameAr ? city.nameAr : city.nameEn}
                              </span>
                            </p>
                            <p className="truncate ps-4 text-[10.5px] text-muted-foreground">
                              {isRtl ? city.countryNameAr : city.countryNameEn}
                            </p>
                          </div>
                          <span dir="ltr" className="shrink-0 font-mono text-[10.5px] text-emerald-600 dark:text-emerald-400 tabular-nums">
                            {formatClockAtOffset(prayer.nextPrayerTime, offset, isRtl)}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => removeFavoriteCity(city.id)}
                          aria-label={isRtl ? 'إزالة المدينة' : 'Remove city'}
                          className="rounded p-1 text-muted-foreground hover:text-rose-500 cursor-pointer"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}

            {(trackedAircraft.length > 0 || trackedVessels.length > 0) && (
              <div className="space-y-1.5 border-t border-border/60 pt-2.5">
                <p className="text-[11px] font-medium text-muted-foreground">
                  {isRtl ? 'تنبيهات الطائرات والسفن' : 'Tracked Flights & Vessels'} (
                  {trackedAircraft.length + trackedVessels.length})
                </p>
                <ul className="space-y-1.5">
                  {trackedAircraft.map((ac) => (
                    <li
                      key={ac.hex}
                      className="flex items-center gap-2 rounded-lg border border-amber-500/30 bg-amber-500/[0.06] px-2.5 py-2 text-xs"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          requestFlyTo(ac.lastLon, ac.lastLat, 7.2);
                          setOpen(false);
                        }}
                        className="flex min-w-0 flex-1 items-center gap-2 text-start cursor-pointer"
                      >
                        <Plane className="h-3.5 w-3.5 shrink-0 text-amber-500" />
                        <div className="min-w-0">
                          <p dir="ltr" className="truncate font-mono font-semibold text-foreground">
                            {ac.callsign}
                          </p>
                          <p className="truncate text-[10px] text-muted-foreground">
                            {ac.alertZoneLabel
                              ? isRtl
                                ? `تنبيه هبوط + نطاق ${ac.alertZoneLabel}`
                                : `Landing + ${ac.alertZoneLabel}`
                              : isRtl
                                ? 'تنبيه عند الهبوط'
                                : 'Landing alert'}
                          </p>
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => removeTrackedAircraft(ac.hex)}
                        aria-label={isRtl ? 'إلغاء تتبع الطائرة' : 'Unpin aircraft'}
                        className="rounded p-1 text-muted-foreground hover:text-rose-500 cursor-pointer"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </li>
                  ))}
                  {trackedVessels.map((v) => (
                    <li
                      key={v.mmsi}
                      className="flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/[0.06] px-2.5 py-2 text-xs"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          requestFlyTo(v.lastLon, v.lastLat, 8.2);
                          setOpen(false);
                        }}
                        className="flex min-w-0 flex-1 items-center gap-2 text-start cursor-pointer"
                      >
                        <Ship className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-foreground">{v.name}</p>
                          <p className="truncate text-[10px] text-muted-foreground">
                            {v.alertZoneLabel
                              ? isRtl
                                ? `تنبيه عند دخول ${v.alertZoneLabel}`
                                : `Zone: ${v.alertZoneLabel}`
                              : `MMSI ${v.mmsi}`}
                          </p>
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => removeTrackedVessel(v.mmsi)}
                        aria-label={isRtl ? 'إلغاء تتبع السفينة' : 'Unpin vessel'}
                        className="rounded p-1 text-muted-foreground hover:text-rose-500 cursor-pointer"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
