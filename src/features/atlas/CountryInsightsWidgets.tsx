import {
  Activity,
  AlertTriangle,
  ArrowLeftRight,
  Clock,
  CloudFog,
  Crosshair,
  Download,
  ExternalLink,
  MoonStar,
  RotateCcw,
  Wind,
} from 'lucide-react';
import {useEffect, useMemo, useState} from 'react';
import type {ProximityAlert} from '@/lib/geo/proximity-alerts';
import {
  formatClockAtOffset,
  formatTimeDifferenceLabel,
  formatUtcOffsetLabel,
  getBrowserUtcOffsetMinutes,
  parseUtcOffsetMinutes,
} from '@/lib/geo/timezone';
import {exportTimezoneCardPng} from '@/lib/utils/export-country';
import {computeCityPrayerTimes} from '@/services/adapters/prayer.adapter';
import {useAtlasStore} from '@/store/useAtlasStore';
import {useFavoritesStore} from '@/store/useFavoritesStore';
import {usePreferencesStore} from '@/store/usePreferencesStore';
import type {CountryProfile} from '@/types/atlas';

export function CountryAlertStrip({
  alerts,
  language,
}: {
  alerts: ProximityAlert[];
  language: 'en' | 'ar';
}) {
  const isRtl = language === 'ar';
  const requestFlyTo = useAtlasStore((s) => s.requestFlyTo);

  if (alerts.length === 0) return null;

  return (
    <section className="space-y-1.5">
      {alerts.map((alert) => {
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
            key={alert.id}
            className={`flex items-start gap-2.5 rounded-xl border px-3 py-2.5 text-xs ${
              high
                ? 'border-rose-500/35 bg-rose-500/[0.08] text-rose-700 dark:text-rose-200'
                : 'border-amber-500/35 bg-amber-500/[0.08] text-amber-800 dark:text-amber-200'
            }`}
          >
            <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <p className="font-semibold leading-tight">
                {isRtl ? alert.titleAr : alert.titleEn}
              </p>
              <p className="mt-0.5 truncate text-[11px] opacity-85">
                {isRtl ? alert.detailAr : alert.detailEn}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              {typeof alert.lon === 'number' && typeof alert.lat === 'number' && (
                <button
                  type="button"
                  onClick={() => requestFlyTo(alert.lon!, alert.lat!, 6.5)}
                  title={isRtl ? 'الانتقال إلى الموقع' : 'Focus location'}
                  aria-label={isRtl ? 'الانتقال إلى الموقع' : 'Focus location'}
                  className="rounded-md p-1 transition-colors hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
                >
                  <Crosshair className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
              {alert.url && (
                <a
                  href={alert.url}
                  target="_blank"
                  rel="noreferrer"
                  title={isRtl ? 'فتح المصدر' : 'Open source'}
                  className="rounded-md p-1 transition-colors hover:bg-black/10 dark:hover:bg-white/10"
                >
                  <ExternalLink className="h-3.5 w-3.5 rtl:-scale-x-100" aria-hidden="true" />
                </a>
              )}
            </div>
          </div>
        );
      })}
    </section>
  );
}

export function TimezoneCompareCard({
  targetCountry,
  targetCity,
  allCountries,
  language,
  showSyncedPrayer = true,
}: {
  targetCountry: CountryProfile;
  targetCity?: {nameAr: string | null; nameEn: string; lat: number; lon: number} | null;
  allCountries: CountryProfile[];
  language: 'en' | 'ar';
  showSyncedPrayer?: boolean;
}) {
  const isRtl = language === 'ar';
  const homeIso2 = useFavoritesStore((s) => s.homeCountryIso2);
  const setHomeCountryIso2 = useFavoritesStore((s) => s.setHomeCountryIso2);
  const theme = usePreferencesStore((s) => s.theme);
  const [hourShift, setHourShift] = useState(0);
  const [exporting, setExporting] = useState(false);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = globalThis.setInterval(() => setNow(new Date()), 30_000);
    return () => globalThis.clearInterval(id);
  }, []);

  const homeCountry = useMemo(
    () => (homeIso2 ? allCountries.find((c) => c.cca2 === homeIso2) ?? null : null),
    [allCountries, homeIso2],
  );

  const sortedCountries = useMemo(
    () =>
      [...allCountries].sort((a, b) =>
        isRtl
          ? a.nameArabic.localeCompare(b.nameArabic, 'ar')
          : a.nameCommon.localeCompare(b.nameCommon, 'en'),
      ),
    [allCountries, isRtl],
  );

  const browserOffset = getBrowserUtcOffsetMinutes(now);
  const homeOffset = homeCountry
    ? parseUtcOffsetMinutes(homeCountry.timezones[0]) ?? browserOffset
    : browserOffset;
  const targetOffset = parseUtcOffsetMinutes(targetCountry.timezones[0]) ?? 0;

  const shiftedDate = useMemo(
    () => new Date(now.getTime() + hourShift * 3_600_000),
    [now, hourShift],
  );

  const diffLabel = formatTimeDifferenceLabel(targetOffset, homeOffset, isRtl);

  const syncedPrayers = useMemo(() => {
    if (!showSyncedPrayer) return null;
    const lat = targetCity?.lat ?? targetCountry.latlng[0];
    const lon = targetCity?.lon ?? targetCountry.latlng[1];
    return computeCityPrayerTimes(lat, lon, targetCountry.cca2, now);
  }, [showSyncedPrayer, targetCity, targetCountry, now]);

  const prayerLabels = isRtl
    ? {fajr: 'الفجر', dhuhr: 'الظهر', asr: 'العصر', maghrib: 'المغرب', isha: 'العشاء'}
    : {fajr: 'Fajr', dhuhr: 'Dhuhr', asr: 'Asr', maghrib: 'Maghrib', isha: 'Isha'};

  return (
    <section className="space-y-3 rounded-xl border border-sky-500/25 bg-gradient-to-br from-sky-500/[0.08] via-transparent to-indigo-500/[0.04] p-3.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
          <ArrowLeftRight className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" aria-hidden="true" />
          <span>{isRtl ? 'مقارنة فرق التوقيت' : 'Timezone Comparison'}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="font-mono text-[11px] font-semibold text-sky-700 dark:text-sky-300 tabular-nums">
            {diffLabel}
          </span>
          <button
            type="button"
            disabled={exporting}
            title={isRtl ? 'تنزيل صورة مقارنة التوقيت' : 'Download timezone comparison PNG'}
            aria-label={isRtl ? 'تنزيل صورة مقارنة التوقيت' : 'Download timezone comparison PNG'}
            onClick={async () => {
              setExporting(true);
              try {
                const resolvedTheme: 'dark' | 'light' =
                  theme === 'system'
                    ? document.documentElement.classList.contains('dark')
                      ? 'dark'
                      : 'light'
                    : theme;
                await exportTimezoneCardPng({
                  language,
                  homeLabel: homeCountry
                    ? isRtl
                      ? homeCountry.nameArabic
                      : homeCountry.nameCommon
                    : isRtl
                      ? 'توقيتك المحلي'
                      : 'Your Time',
                  homeClock: formatClockAtOffset(shiftedDate, homeOffset, isRtl),
                  homeUtcOffset: formatUtcOffsetLabel(homeOffset),
                  targetLabel: targetCity
                    ? isRtl && targetCity.nameAr
                      ? targetCity.nameAr
                      : targetCity.nameEn
                    : isRtl
                      ? targetCountry.nameArabic
                      : targetCountry.nameCommon,
                  targetClock: formatClockAtOffset(shiftedDate, targetOffset, isRtl, {
                    includeDayDiffFrom: homeOffset,
                  }),
                  targetUtcOffset: formatUtcOffsetLabel(targetOffset),
                  diffLabel,
                  syncedPrayers: syncedPrayers
                    ? (['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as const).map((k) => ({
                        label: prayerLabels[k],
                        targetTime: formatClockAtOffset(syncedPrayers[k], targetOffset, isRtl),
                        homeTime: formatClockAtOffset(syncedPrayers[k], homeOffset, isRtl),
                      }))
                    : undefined,
                  theme: resolvedTheme,
                });
              } finally {
                setExporting(false);
              }
            }}
            className="flex h-6 w-6 items-center justify-center rounded-md text-sky-700 transition-colors hover:bg-sky-500/15 dark:text-sky-300 cursor-pointer disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Reference Home Country Selector */}
      <div className="flex items-center gap-2 text-xs">
        <label htmlFor="saqr-home-tz" className="shrink-0 text-[11px] text-muted-foreground">
          {isRtl ? 'بلدك المرجعي:' : 'Your location:'}
        </label>
        <select
          id="saqr-home-tz"
          value={homeIso2 ?? ''}
          onChange={(e) => setHomeCountryIso2(e.target.value || null)}
          className="h-8 min-w-0 flex-1 rounded-lg border border-border bg-card px-2.5 text-xs text-foreground outline-none focus:border-primary"
        >
          <option value="">
            {isRtl
              ? `توقيت الجهاز (${formatUtcOffsetLabel(browserOffset)})`
              : `Device Time (${formatUtcOffsetLabel(browserOffset)})`}
          </option>
          {sortedCountries.map((c) => (
            <option key={c.cca2} value={c.cca2}>
              {isRtl ? c.nameArabic : c.nameCommon} ({c.timezones[0] ?? 'UTC'})
            </option>
          ))}
        </select>
      </div>

      {/* Dual Clock Comparison */}
      <div className="grid grid-cols-2 gap-2.5">
        <div className="rounded-lg bg-card/80 p-2.5 ring-1 ring-border/70">
          <p className="truncate text-[10.5px] font-medium text-muted-foreground">
            {homeCountry
              ? isRtl
                ? homeCountry.nameArabic
                : homeCountry.nameCommon
              : isRtl
                ? 'توقيتك المحلي'
                : 'Your Time'}
          </p>
          <p dir="ltr" className="mt-1 font-mono text-base font-bold text-foreground tabular-nums">
            {formatClockAtOffset(shiftedDate, homeOffset, isRtl)}
          </p>
          <p dir="ltr" className="mt-0.5 font-mono text-[10px] text-muted-foreground">
            {formatUtcOffsetLabel(homeOffset)}
          </p>
        </div>

        <div className="rounded-lg bg-sky-500/10 p-2.5 ring-1 ring-sky-500/35">
          <p className="truncate text-[10.5px] font-medium text-sky-700 dark:text-sky-300">
            {targetCity
              ? isRtl && targetCity.nameAr
                ? targetCity.nameAr
                : targetCity.nameEn
              : isRtl
                ? targetCountry.nameArabic
                : targetCountry.nameCommon}
          </p>
          <p dir="ltr" className="mt-1 font-mono text-base font-bold text-foreground tabular-nums">
            {formatClockAtOffset(shiftedDate, targetOffset, isRtl, {
              includeDayDiffFrom: homeOffset,
            })}
          </p>
          <p dir="ltr" className="mt-0.5 font-mono text-[10px] text-muted-foreground">
            {formatUtcOffsetLabel(targetOffset)}
          </p>
        </div>
      </div>

      {/* Interactive Hour Scrubber */}
      <div className="space-y-1">
        <div className="flex items-center justify-between text-[10.5px] text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3 w-3" aria-hidden="true" />
            {hourShift === 0
              ? isRtl
                ? 'الآن (اسحب لمعاينة أي ساعة)'
                : 'Live (drag to preview any hour)'
              : isRtl
                ? `بعد ${hourShift > 0 ? `+${hourShift}` : hourShift} ساعة`
                : `Offset ${hourShift > 0 ? `+${hourShift}` : hourShift}h`}
          </span>
          {hourShift !== 0 && (
            <button
              type="button"
              onClick={() => setHourShift(0)}
              className="inline-flex items-center gap-1 text-primary hover:underline cursor-pointer"
            >
              <RotateCcw className="h-2.5 w-2.5" aria-hidden="true" />
              {isRtl ? 'الآن' : 'Now'}
            </button>
          )}
        </div>
        <input
          type="range"
          min={-12}
          max={12}
          step={1}
          value={hourShift}
          onChange={(e) => setHourShift(Number(e.target.value))}
          aria-label={isRtl ? 'تغيير الساعة للمقارنة' : 'Shift hour for comparison'}
          className="h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-muted accent-primary"
        />
      </div>

      {/* Synchronized Prayer Times Table */}
      {syncedPrayers && (
        <div className="space-y-1.5 border-t border-border/60 pt-2.5">
          <p className="flex items-center gap-1.5 text-[11px] font-semibold text-foreground">
            <MoonStar className="h-3 w-3 text-emerald-500" aria-hidden="true" />
            {isRtl
              ? 'أوقات الصلاة المتزامنة (بالتوقيتين)'
              : 'Synchronized Prayer Times'}
          </p>
          <div className="divide-y divide-border/50 text-[11px]">
            {(['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as const).map((key) => (
              <div key={key} className="grid grid-cols-3 items-center py-1.5">
                <span className="font-medium text-foreground">{prayerLabels[key]}</span>
                <span dir="ltr" className="text-center font-mono text-sky-700 dark:text-sky-300 tabular-nums">
                  {formatClockAtOffset(syncedPrayers[key], targetOffset, isRtl)}
                </span>
                <span dir="ltr" className="text-end font-mono text-muted-foreground tabular-nums">
                  {formatClockAtOffset(syncedPrayers[key], homeOffset, isRtl)}
                </span>
              </div>
            ))}
            <div className="grid grid-cols-3 pt-1 text-[9.5px] text-muted-foreground/80">
              <span />
              <span className="text-center">
                {isRtl ? targetCountry.nameArabic : targetCountry.cca2}
              </span>
              <span className="text-end">
                {homeCountry ? (isRtl ? homeCountry.nameArabic : homeCountry.cca2) : isRtl ? 'توقيتك' : 'Yours'}
              </span>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
