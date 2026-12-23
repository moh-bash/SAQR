import {
  Calendar,
  ChevronDown,
  Clock,
  Coins,
  Compass,
  Crosshair,
  Download,
  ExternalLink,
  History,
  MapPin,
  MoonStar,
  PlaneTakeoff,
  Search,
  Star,
  Sunrise,
} from 'lucide-react';
import {useEffect, useMemo, useState} from 'react';
import {Button} from '@/components/ui/button';
import {Input} from '@/components/ui/input';
import {TimezoneCompareCard} from '@/features/atlas/CountryInsightsWidgets';
import {
  useExchangeRatesQuery,
  useOnThisDayQuery,
  usePublicHolidaysQuery,
  useWorldCitiesQuery,
} from '@/hooks/useAtlasData';
import {
  bearingToCardinal,
  computeDistanceToMakkahKm,
  computeQiblaBearing,
} from '@/lib/geo/qibla';
import {exportPrayerCardPng} from '@/lib/utils/export-country';
import {
  computeCityPrayerTimes,
  getCitiesForCountry,
  type ComputedPrayerTimes,
} from '@/services/adapters/prayer.adapter';
import {useAtlasStore} from '@/store/useAtlasStore';
import {useFavoritesStore} from '@/store/useFavoritesStore';
import {usePreferencesStore} from '@/store/usePreferencesStore';
import type {CountryCity, CountryProfile} from '@/types/atlas';

function formatTimeInOffset(date: Date, timezoneLabel: string | undefined, isRtl: boolean): string {
  // Parse UTC±HH:MM offset from mledoze timezone string if present
  let offsetMinutes: number | null = null;
  if (timezoneLabel) {
    const match = timezoneLabel.match(/UTC([+-])(\d{2}):?(\d{2})?/i);
    if (match) {
      const sign = match[1] === '-' ? -1 : 1;
      const hh = Number(match[2]);
      const mm = Number(match[3] ?? '0');
      if (Number.isFinite(hh) && Number.isFinite(mm)) {
        offsetMinutes = sign * (hh * 60 + mm);
      }
    } else if (/^UTC$/i.test(timezoneLabel.trim())) {
      offsetMinutes = 0;
    }
  }

  if (offsetMinutes !== null) {
    const shifted = new Date(date.getTime() + offsetMinutes * 60_000);
    const h24 = shifted.getUTCHours();
    const m = shifted.getUTCMinutes().toString().padStart(2, '0');
    const isPm = h24 >= 12;
    const h12 = h24 % 12 || 12;
    return `${h12}:${m} ${isPm ? (isRtl ? 'م' : 'PM') : isRtl ? 'ص' : 'AM'}`;
  }

  return date.toLocaleTimeString(isRtl ? 'ar-EG' : 'en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });
}

function formatCountdown(target: Date, now: Date): string {
  const diffSec = Math.max(0, Math.floor((target.getTime() - now.getTime()) / 1000));
  const h = Math.floor(diffSec / 3600);
  const m = Math.floor((diffSec % 3600) / 60);
  const s = diffSec % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function CountryPrayerTab({
  country,
  allCountries = [],
  language,
}: {
  country: CountryProfile;
  allCountries?: CountryProfile[];
  language: 'en' | 'ar';
}) {
  const isRtl = language === 'ar';
  const requestFlyTo = useAtlasStore((s) => s.requestFlyTo);
  const favoriteCities = useFavoritesStore((s) => s.favoriteCities);
  const toggleFavoriteCity = useFavoritesStore((s) => s.toggleFavoriteCity);
  const theme = usePreferencesStore((s) => s.theme);
  const citiesQuery = useWorldCitiesQuery(true);
  const [citySearch, setCitySearch] = useState('');
  const [selectedCityId, setSelectedCityId] = useState<string | null>(null);
  const [citiesOpen, setCitiesOpen] = useState(false);
  const [downloadingCard, setDownloadingCard] = useState(false);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = globalThis.setInterval(() => setNow(new Date()), 1000);
    return () => globalThis.clearInterval(id);
  }, []);

  const countryCities = useMemo(() => {
    const fallback = country.latlng
      ? {
          nameEn: country.capital[0] ?? country.nameCommon,
          nameAr: null,
          lat: country.latlng[0],
          lon: country.latlng[1],
        }
      : undefined;
    return getCitiesForCountry(citiesQuery.data ?? [], country.cca2, country.cca3, fallback);
  }, [citiesQuery.data, country]);

  const activeCity: CountryCity | null = useMemo(() => {
    if (selectedCityId) {
      const found = countryCities.find((c) => c.id === selectedCityId);
      if (found) return found;
    }
    return countryCities[0] ?? null;
  }, [countryCities, selectedCityId]);

  const filteredCities = useMemo(() => {
    const q = citySearch.trim().toLowerCase();
    if (!q) return countryCities;
    return countryCities.filter(
      (c) =>
        c.nameEn.toLowerCase().includes(q) ||
        (c.nameAr?.toLowerCase().includes(q) ?? false) ||
        (c.region?.toLowerCase().includes(q) ?? false),
    );
  }, [citySearch, countryCities]);

  const prayerTimes: ComputedPrayerTimes | null = useMemo(() => {
    if (!activeCity) return null;
    return computeCityPrayerTimes(activeCity.lat, activeCity.lon, country.cca2, now);
  }, [activeCity, country.cca2, now]);

  const tzLabel = country.timezones[0];

  const labels: Record<ComputedPrayerTimes['nextPrayer'], string> = isRtl
    ? {
        fajr: 'الفجر',
        sunrise: 'الشروق',
        dhuhr: 'الظهر',
        asr: 'العصر',
        maghrib: 'المغرب',
        isha: 'العشاء',
      }
    : {
        fajr: 'Fajr',
        sunrise: 'Sunrise',
        dhuhr: 'Dhuhr',
        asr: 'Asr',
        maghrib: 'Maghrib',
        isha: 'Isha',
      };

  const cityDisplayName = (city: CountryCity) =>
    isRtl && city.nameAr ? `${city.nameAr} (${city.nameEn})` : city.nameEn;

  return (
    <div className="space-y-4">
      {/* Active city next prayer hero card */}
      {activeCity && prayerTimes && (
        <section className="space-y-3 rounded-xl border border-emerald-500/30 bg-gradient-to-br from-emerald-500/[0.12] via-emerald-500/[0.04] to-transparent p-3.5">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="flex items-center gap-1.5 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                <MoonStar className="h-3.5 w-3.5" aria-hidden="true" />
                {isRtl ? 'الصلاة القادمة' : 'Next Prayer'}
              </p>
              <h3 className="mt-0.5 truncate font-display text-base font-bold text-foreground">
                {labels[prayerTimes.nextPrayer]} ·{' '}
                {isRtl && activeCity.nameAr ? activeCity.nameAr : activeCity.nameEn}
              </h3>
            </div>
            <div className="shrink-0 text-end">
              <p
                dir="ltr"
                className="font-mono text-lg font-bold tracking-tight text-emerald-600 dark:text-emerald-400 tabular-nums"
              >
                {formatCountdown(prayerTimes.nextPrayerTime, now)}
              </p>
              <p className="font-mono text-[11px] text-muted-foreground tabular-nums" dir="ltr">
                {formatTimeInOffset(prayerTimes.nextPrayerTime, tzLabel, isRtl)}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-1.5">
            {(['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'] as const).map((key) => {
              const isNext = prayerTimes.nextPrayer === key;
              return (
                <div
                  key={key}
                  className={`rounded-lg px-2 py-2 text-center transition-colors ${
                    isNext
                      ? 'bg-emerald-500/20 ring-1 ring-emerald-500/50'
                      : 'bg-card/75 ring-1 ring-border/60'
                  }`}
                >
                  <p className="flex items-center justify-center gap-1 text-[10.5px] font-medium text-muted-foreground">
                    {key === 'sunrise' && <Sunrise className="h-3 w-3 text-amber-500 dark:text-amber-400" />}
                    <span>{labels[key]}</span>
                  </p>
                  <p
                    dir="ltr"
                    className={`mt-0.5 font-mono text-xs font-bold tabular-nums ${
                      isNext ? 'text-emerald-700 dark:text-emerald-300' : 'text-foreground'
                    }`}
                  >
                    {formatTimeInOffset(prayerTimes[key], tzLabel, isRtl)}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-between gap-2 border-t border-border/50 pt-2 text-[10.5px] text-muted-foreground">
            <span className="truncate">
              {isRtl ? prayerTimes.methodLabelAr : prayerTimes.methodLabelEn}
              {tzLabel ? ` · ${tzLabel}` : ''}
            </span>
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="sm"
                className="h-6 px-2 text-[11px]"
                onClick={() => toggleFavoriteCity(activeCity, country)}
              >
                <Star
                  className={`h-3 w-3 ${
                    favoriteCities.some((c) => c.id === activeCity.id)
                      ? 'fill-amber-400 text-amber-500'
                      : ''
                  }`}
                />
                {favoriteCities.some((c) => c.id === activeCity.id)
                  ? isRtl
                    ? 'محفوظة'
                    : 'Saved'
                  : isRtl
                    ? 'حفظ'
                    : 'Pin'}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="h-6 px-2 text-[11px]"
                disabled={downloadingCard}
                onClick={async () => {
                  setDownloadingCard(true);
                  try {
                    const resolvedTheme: 'dark' | 'light' =
                      theme === 'system'
                        ? document.documentElement.classList.contains('dark')
                          ? 'dark'
                          : 'light'
                        : theme;
                    const qDeg = computeQiblaBearing(activeCity.lat, activeCity.lon);
                    const qDist = computeDistanceToMakkahKm(activeCity.lat, activeCity.lon);
                    await exportPrayerCardPng({
                      cityName: isRtl && activeCity.nameAr ? activeCity.nameAr : activeCity.nameEn,
                      countryName: isRtl ? country.nameArabic : country.nameCommon,
                      flagPng: country.flagPng,
                      language,
                      methodLabel: isRtl ? prayerTimes.methodLabelAr : prayerTimes.methodLabelEn,
                      timezoneLabel: tzLabel ?? 'UTC',
                      dateLabel: now.toLocaleDateString(isRtl ? 'ar-EG' : 'en-US', {
                        weekday: 'long',
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                      }),
                      nextPrayerKey: prayerTimes.nextPrayer,
                      times: {
                        fajr: formatTimeInOffset(prayerTimes.fajr, tzLabel, isRtl),
                        sunrise: formatTimeInOffset(prayerTimes.sunrise, tzLabel, isRtl),
                        dhuhr: formatTimeInOffset(prayerTimes.dhuhr, tzLabel, isRtl),
                        asr: formatTimeInOffset(prayerTimes.asr, tzLabel, isRtl),
                        maghrib: formatTimeInOffset(prayerTimes.maghrib, tzLabel, isRtl),
                        isha: formatTimeInOffset(prayerTimes.isha, tzLabel, isRtl),
                      },
                      qiblaDeg: qDeg,
                      qiblaCardinal: bearingToCardinal(qDeg, language),
                      distanceToMakkahKm: qDist,
                      theme: resolvedTheme,
                    });
                  } finally {
                    setDownloadingCard(false);
                  }
                }}
                title={isRtl ? 'تنزيل صورة أوقات الصلاة' : 'Download prayer card PNG'}
              >
                <Download className="h-3 w-3" />
                {isRtl ? 'صورة' : 'PNG'}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="h-6 px-2 text-[11px]"
                onClick={() => requestFlyTo(activeCity.lon, activeCity.lat, 8.5)}
              >
                <Crosshair className="h-3 w-3" />
                {isRtl ? 'الموقع' : 'Map'}
              </Button>
            </div>
          </div>
        </section>
      )}

      {/* Interactive Qibla Compass (powered by Turf.js bearing & distance) */}
      {activeCity && (() => {
        const qiblaDeg = computeQiblaBearing(activeCity.lat, activeCity.lon);
        const distanceKm = computeDistanceToMakkahKm(activeCity.lat, activeCity.lon);
        const cardinal = bearingToCardinal(qiblaDeg, language);
        const ticks = Array.from({length: 12}, (_, i) => i * 30);
        return (
          <section className="flex items-center gap-3.5 rounded-xl border border-amber-500/30 bg-gradient-to-br from-amber-500/[0.09] via-transparent to-transparent p-3.5">
            <div
              className="relative flex h-[72px] w-[72px] shrink-0 items-center justify-center rounded-full border border-amber-500/40 bg-card shadow-inner"
              aria-label={isRtl ? `بوصلة القبلة ${Math.round(qiblaDeg)} درجة` : `Qibla compass ${Math.round(qiblaDeg)} degrees`}
            >
              <svg viewBox="0 0 72 72" className="h-[72px] w-[72px]">
                {ticks.map((deg) => (
                  <line
                    key={deg}
                    x1="36"
                    y1="5"
                    x2="36"
                    y2={deg % 90 === 0 ? '9.5' : '7.5'}
                    stroke={deg === 0 ? '#f59e0b' : 'currentColor'}
                    className={deg === 0 ? '' : 'text-muted-foreground/45'}
                    strokeWidth={deg % 90 === 0 ? '1.6' : '1'}
                    transform={`rotate(${deg} 36 36)`}
                  />
                ))}
                <text x="36" y="16" textAnchor="middle" fill="#f59e0b" fontSize="7" fontWeight="700">
                  {isRtl ? 'ش' : 'N'}
                </text>
                <text x="36" y="61" textAnchor="middle" className="fill-muted-foreground" fontSize="6">
                  {isRtl ? 'ج' : 'S'}
                </text>
                <text x="61" y="38.5" textAnchor="middle" className="fill-muted-foreground" fontSize="6">
                  {isRtl ? 'ق' : 'E'}
                </text>
                <text x="11" y="38.5" textAnchor="middle" className="fill-muted-foreground" fontSize="6">
                  {isRtl ? 'غ' : 'W'}
                </text>
                <g transform={`rotate(${qiblaDeg} 36 36)`}>
                  <polygon points="36,12 40.5,37 36,32.5 31.5,37" fill="#f59e0b" />
                  <polygon points="36,56 39,37 36,40 33,37" fill="#64748b" opacity="0.55" />
                </g>
                <circle cx="36" cy="36" r="3" fill="#fef3c7" stroke="#0f172a" strokeWidth="1" />
              </svg>
            </div>
            <div className="min-w-0 flex-1 space-y-1">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-amber-600 dark:text-amber-300">
                <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{isRtl ? 'اتجاه القبلة' : 'Qibla Direction'}</span>
              </p>
              <p className="font-mono text-lg font-bold text-foreground tabular-nums" dir="ltr">
                {qiblaDeg.toFixed(1)}°{' '}
                <span className="font-sans text-xs font-semibold text-amber-600 dark:text-amber-300">
                  · {cardinal}
                </span>
              </p>
              <p className="text-[11px] text-muted-foreground tabular-nums">
                {isRtl
                  ? `يبعد عن الكعبة ${distanceKm.toLocaleString('en-US')} كم`
                  : `${distanceKm.toLocaleString('en-US')} km to Makkah`}
              </p>
            </div>
          </section>
        );
      })()}

      {/* Collapsible Cities & Regions Accordion */}
      <section className="overflow-hidden rounded-xl border border-border/80 bg-card/55">
        <button
          type="button"
          onClick={() => setCitiesOpen((p) => !p)}
          aria-expanded={citiesOpen}
          className="flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-xs transition-colors hover:bg-accent/55 cursor-pointer"
        >
          <div className="flex min-w-0 items-center gap-2">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-emerald-500" aria-hidden="true" />
            <span className="font-semibold text-foreground">
              {isRtl ? 'مناطق ومدن الدولة' : 'Cities & Regions'}
            </span>
            {activeCity && (
              <span className="truncate text-[11px] text-muted-foreground">
                · {isRtl && activeCity.nameAr ? activeCity.nameAr : activeCity.nameEn}
              </span>
            )}
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <span className="font-mono text-[10.5px] text-muted-foreground tabular-nums">
              {citiesQuery.isLoading
                ? '…'
                : isRtl
                  ? `${countryCities.length} منطقة`
                  : `${countryCities.length}`}
            </span>
            <ChevronDown
              className={`h-4 w-4 text-muted-foreground transition-transform duration-200 ${
                citiesOpen ? 'rotate-180' : ''
              }`}
              aria-hidden="true"
            />
          </div>
        </button>

        {citiesOpen && (
          <div className="space-y-2 border-t border-border/70 p-3">
            <div className="relative">
              <Search
                className="pointer-events-none absolute start-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                value={citySearch}
                onChange={(e) => setCitySearch(e.target.value)}
                placeholder={
                  isRtl
                    ? 'ابحث باسم المدينة أو المحافظة (مثلاً: حلب، حمص)…'
                    : 'Filter city or region…'
                }
                className="h-8 ps-8 text-xs"
              />
            </div>

            <ul className="saqr-scroll max-h-56 space-y-1 overflow-y-auto pe-1">
              {filteredCities.map((city) => {
                const times = computeCityPrayerTimes(city.lat, city.lon, country.cca2, now);
                const selected = activeCity?.id === city.id;
                const pinned = favoriteCities.some((c) => c.id === city.id);
                return (
                  <li
                    key={city.id}
                    className={`flex items-center gap-1 rounded-md border px-2 py-1.5 text-xs transition-colors ${
                      selected
                        ? 'border-emerald-400/70 bg-emerald-500/10 text-foreground'
                        : 'border-border bg-background/45 text-foreground hover:bg-accent/60'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedCityId(city.id);
                        setCitiesOpen(false);
                        requestFlyTo(city.lon, city.lat, 7.6);
                      }}
                      className="flex min-w-0 flex-1 items-center justify-between gap-2 text-start cursor-pointer"
                    >
                      <div className="min-w-0">
                        <p className="flex items-center gap-1.5 truncate font-medium">
                          <MapPin
                            className={`h-3 w-3 shrink-0 ${
                              selected ? 'text-emerald-400' : 'text-muted-foreground'
                            }`}
                          />
                          <span className="truncate">{cityDisplayName(city)}</span>
                        </p>
                        {city.region && (
                          <p className="truncate ps-4 text-[10px] text-muted-foreground">
                            {city.region}
                          </p>
                        )}
                      </div>
                      <div className="shrink-0 text-end font-mono text-[10px] tabular-nums" dir="ltr">
                        <p className="font-semibold text-emerald-600 dark:text-emerald-400">
                          {labels[times.nextPrayer]} {formatTimeInOffset(times.nextPrayerTime, tzLabel, isRtl)}
                        </p>
                        <p className="text-muted-foreground">
                          {isRtl ? 'مغرب' : 'Mgh'} {formatTimeInOffset(times.maghrib, tzLabel, isRtl)}
                        </p>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleFavoriteCity(city, country)}
                      title={
                        pinned
                          ? isRtl
                            ? 'إزالة من المفضلة'
                            : 'Unpin city'
                          : isRtl
                            ? 'حفظ المدينة'
                            : 'Pin city'
                      }
                      aria-label={
                        pinned
                          ? isRtl
                            ? 'إزالة من المفضلة'
                            : 'Unpin city'
                          : isRtl
                            ? 'حفظ المدينة'
                            : 'Pin city'
                      }
                      className="shrink-0 rounded p-1 text-muted-foreground transition-colors hover:bg-accent hover:text-amber-500 cursor-pointer"
                    >
                      <Star className={`h-3.5 w-3.5 ${pinned ? 'fill-amber-400 text-amber-500' : ''}`} />
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </section>

      {/* Dual Timezone & Synchronized Prayer Schedule */}
      {allCountries.length > 0 && (
        <TimezoneCompareCard
          targetCountry={country}
          targetCity={activeCity}
          allCountries={allCountries}
          language={language}
          showSyncedPrayer
        />
      )}

      <p className="border-t border-border pt-2 text-[10px] leading-relaxed text-muted-foreground">
        {isRtl
          ? 'حساب فلكي فوري محلياً عبر مكتبة adhan بدون حدود طلبات، مع مدن ومحافظات Natural Earth.'
          : 'Computed astronomically in-browser via adhan-js with Natural Earth cities/regions.'}
      </p>
    </div>
  );
}

const TARGET_FX_CODES = ['USD', 'EUR', 'GBP', 'SAR', 'AED', 'TRY', 'EGP', 'JPY'];

export function CountryTravelTab({
  country,
  language,
}: {
  country: CountryProfile;
  language: 'en' | 'ar';
}) {
  const isRtl = language === 'ar';
  const baseCurrency = country.currencies[0]?.code ?? null;
  const [amount, setAmount] = useState('100');

  const fxQuery = useExchangeRatesQuery(baseCurrency);
  const holidaysQuery = usePublicHolidaysQuery(country.cca2);

  const numericAmount = Number(amount);
  const validAmount = Number.isFinite(numericAmount) && numericAmount > 0 ? numericAmount : 0;

  const todayIso = new Date().toISOString().slice(0, 10);
  const holidays = holidaysQuery.data ?? [];
  const nextHoliday = holidays.find((h) => h.date >= todayIso) ?? null;

  return (
    <div className="space-y-4">
      {/* Live Currency Exchange Rates */}
      <section className="space-y-3 rounded-xl border border-amber-500/25 bg-gradient-to-br from-amber-500/[0.08] via-transparent to-transparent p-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
            <Coins className="h-4 w-4 text-amber-600 dark:text-amber-400" aria-hidden="true" />
            <span>{isRtl ? 'أسعار الصرف المباشرة' : 'Live Currency Exchange'}</span>
          </div>
          {baseCurrency && (
            <span dir="ltr" className="font-mono text-xs font-bold text-amber-600 dark:text-amber-400">
              {baseCurrency}
            </span>
          )}
        </div>

        {!baseCurrency && (
          <p className="text-xs text-muted-foreground">
            {isRtl ? 'لا تتوفر عملة محددة لهذه الدولة.' : 'No currency code listed for this country.'}
          </p>
        )}

        {fxQuery.isLoading && (
          <div className="grid grid-cols-2 gap-1.5">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-8 animate-pulse rounded-lg bg-muted" />
            ))}
          </div>
        )}

        {fxQuery.data && baseCurrency && (
          <>
            <div className="flex items-center gap-2">
              <Input
                type="number"
                min="0"
                step="any"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                dir="ltr"
                className="h-9 font-mono text-sm font-semibold"
              />
              <span dir="ltr" className="shrink-0 font-mono text-xs font-bold text-foreground">
                {baseCurrency}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              {TARGET_FX_CODES.filter((code) => code !== baseCurrency).map((code) => {
                const rate = fxQuery.data?.rates[code];
                if (typeof rate !== 'number') return null;
                const converted = validAmount * rate;
                return (
                  <div
                    key={code}
                    className="flex items-center justify-between rounded-lg bg-card/75 px-2.5 py-2 text-xs ring-1 ring-border/60"
                  >
                    <span dir="ltr" className="font-mono font-medium text-muted-foreground">
                      {code}
                    </span>
                    <span dir="ltr" className="font-mono font-bold text-foreground tabular-nums">
                      {converted >= 1000
                        ? converted.toLocaleString('en-US', {maximumFractionDigits: 1})
                        : converted >= 1
                          ? converted.toFixed(2)
                          : converted.toFixed(4)}
                    </span>
                  </div>
                );
              })}
            </div>

            <p dir="ltr" className="text-[10.5px] text-muted-foreground">
              {fxQuery.data.provider === 'frankfurter' ? 'Frankfurter (ECB)' : 'Open ER-API'} ·{' '}
              {fxQuery.data.date}
            </p>
          </>
        )}
      </section>

      {/* Quick Travel Facts */}
      <section className="grid grid-cols-2 gap-2.5 text-xs">
        <div className="rounded-xl border border-border/80 bg-muted/35 p-3">
          <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
            <PlaneTakeoff className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" aria-hidden="true" />
            {isRtl ? 'مفتاح الاتصال' : 'Calling Code'}
          </p>
          <p dir="ltr" className="mt-1 font-mono text-sm font-bold text-foreground tabular-nums">
            {country.callingCodes.join(', ') || '—'}
          </p>
        </div>
        <div className="rounded-xl border border-border/80 bg-muted/35 p-3">
          <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
            <Clock className="h-3.5 w-3.5 text-cyan-600 dark:text-cyan-400" aria-hidden="true" />
            {isRtl ? 'التوقيت المحلي' : 'Timezone'}
          </p>
          <p dir="ltr" className="mt-1 truncate font-mono text-sm font-bold text-foreground tabular-nums">
            {country.timezones[0] ?? 'UTC'}
          </p>
        </div>
      </section>

      {/* Official Public Holidays (Nager.Date) */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="flex items-center gap-1.5 font-semibold text-foreground">
            <Calendar className="h-4 w-4 text-rose-600 dark:text-rose-400" aria-hidden="true" />
            {isRtl
              ? `الأعياد والعطل الرسمية (${new Date().getFullYear()})`
              : `Public Holidays (${new Date().getFullYear()})`}
          </span>
          {holidays.length > 0 && (
            <span className="font-mono text-[11px] text-muted-foreground tabular-nums">{holidays.length}</span>
          )}
        </div>

        {holidaysQuery.isLoading && (
          <p className="py-3 text-center text-xs text-muted-foreground">
            {isRtl ? 'جارٍ جلب العطل الرسمية من Nager.Date…' : 'Fetching holidays from Nager.Date…'}
          </p>
        )}

        {!holidaysQuery.isLoading && holidays.length === 0 && (
          <p className="rounded-xl border border-border/80 bg-muted/30 p-3 text-xs text-muted-foreground">
            {isRtl
              ? 'لا تتوفر قائمة عطل رسمية لهذه الدولة في قاعدة Nager.Date حالياً.'
              : 'Public holiday calendar is not yet listed in Nager.Date for this country.'}
          </p>
        )}

        {nextHoliday && (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/[0.08] px-3.5 py-2.5 text-xs">
            <p className="text-[11px] font-medium text-rose-600 dark:text-rose-400">
              {isRtl ? 'العطلة القادمة' : 'Upcoming Holiday'}
            </p>
            <div className="mt-0.5 flex items-center justify-between gap-2">
              <span className="font-semibold text-foreground">
                {isRtl ? nextHoliday.localName : nextHoliday.name}
              </span>
              <span dir="ltr" className="font-mono text-xs font-semibold text-rose-600 dark:text-rose-300 tabular-nums">
                {nextHoliday.date}
              </span>
            </div>
          </div>
        )}

        {holidays.length > 0 && (
          <ul className="saqr-scroll max-h-56 divide-y divide-border/70 overflow-y-auto rounded-xl border border-border/80 bg-background/40">
            {holidays.map((h) => (
              <li
                key={`${h.date}-${h.name}`}
                className="flex items-center justify-between gap-2 px-3 py-2.5 text-xs"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium text-foreground">
                    {isRtl ? h.localName : h.name}
                  </p>
                  {isRtl && h.localName !== h.name && (
                    <p className="truncate text-[10.5px] text-muted-foreground">{h.name}</p>
                  )}
                </div>
                <span dir="ltr" className="shrink-0 font-mono text-[11px] text-muted-foreground tabular-nums">
                  {h.date}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

export function CountryOnThisDayTab({
  country,
  language,
}: {
  country: CountryProfile;
  language: 'en' | 'ar';
}) {
  const isRtl = language === 'ar';
  const query = useOnThisDayQuery(country, language);
  const events = query.data ?? [];
  const todayLabel = new Date().toLocaleDateString(isRtl ? 'ar-EG' : 'en-US', {
    month: 'long',
    day: 'numeric',
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2.5 rounded-xl border border-indigo-500/25 bg-gradient-to-br from-indigo-500/[0.10] via-transparent to-transparent p-3.5">
        <History className="h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-300" aria-hidden="true" />
        <div className="min-w-0">
          <p className="text-xs font-semibold text-foreground">
            {isRtl ? `في مثل هذا اليوم — ${todayLabel}` : `On This Day — ${todayLabel}`}
          </p>
          <p className="mt-0.5 text-[11px] text-muted-foreground">
            {isRtl
              ? `أحداث تاريخية مرتبطة بـ ${country.nameArabic} والعالم`
              : `Events matching ${country.nameCommon} and notable global history`}
          </p>
        </div>
      </div>

      {query.isLoading && (
        <div className="space-y-2 py-2">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-16 animate-pulse rounded-md bg-muted" />
          ))}
        </div>
      )}

      {query.isError && (
        <p className="py-6 text-center text-xs text-rose-400">
          {isRtl ? 'تعذر تحميل الأحداث التاريخية حالياً.' : 'Unable to load historical events.'}
        </p>
      )}

      {!query.isLoading && !query.isError && events.length === 0 && (
        <p className="py-6 text-center text-xs text-muted-foreground">
          {isRtl ? 'لا توجد أحداث متوفرة لهذا اليوم.' : 'No events available for today.'}
        </p>
      )}

      <ul className="relative space-y-3 ps-4 before:absolute before:inset-y-2 before:start-[5px] before:w-px before:bg-border/80">
        {events.map((ev, idx) => (
          <li key={`${ev.year}-${idx}`} className="relative">
            <span
              aria-hidden="true"
              className={`absolute -start-4 top-1.5 h-2.5 w-2.5 rounded-full border-2 border-card ${
                ev.matchedCountry ? 'bg-emerald-500' : 'bg-indigo-500'
              }`}
            />
            <div className="space-y-1 border-b border-border/60 pb-3 last:border-b-0">
              <div className="flex items-center gap-2 text-xs">
                <span
                  dir="ltr"
                  className="font-mono text-sm font-bold text-indigo-600 dark:text-indigo-300 tabular-nums"
                >
                  {ev.year}
                </span>
                {ev.matchedCountry && (
                  <>
                    <span className="text-muted-foreground" aria-hidden="true">·</span>
                    <span className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                      {isRtl ? 'مرتبط بالدولة' : 'Country match'}
                    </span>
                  </>
                )}
              </div>
              <p className="text-[12.5px] leading-relaxed text-foreground/95">{ev.text}</p>
              {ev.url && (
                <a
                  href={ev.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 pt-0.5 text-[11px] font-medium text-primary hover:underline"
                >
                  <span>{ev.title || (isRtl ? 'اقرأ في ويكيبيديا' : 'Read on Wikipedia')}</span>
                  <ExternalLink className="h-3 w-3 rtl:-scale-x-100" />
                </a>
              )}
            </div>
          </li>
        ))}
      </ul>

      <p className="border-t border-border pt-2.5 text-[10.5px] leading-relaxed text-muted-foreground">
        {isRtl
          ? 'المصدر: Wikimedia / Wikipedia On This Day API المفتوحة.'
          : 'Source: Wikimedia / Wikipedia Open On This Day API.'}
      </p>
    </div>
  );
}
