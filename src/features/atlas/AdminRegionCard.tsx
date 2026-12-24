import {useQuery} from '@tanstack/react-query';
import {Qibla, Coordinates} from 'adhan';
import {
  Activity,
  Anchor,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Compass,
  Crosshair,
  Landmark,
  Map as MapIcon,
  MoonStar,
  Plane,
  PlaneLanding,
  Ship,
  Video,
  X,
  Zap,
} from 'lucide-react';
import {useMemo} from 'react';
import {z} from 'zod';
import {Button} from '@/components/ui/button';
import {CountryWeatherCard} from '@/features/atlas/InspectorEntityCards';
import {analyzeEntitiesInPolygons, type SpatialDatasets} from '@/lib/geo/spatial-analysis';
import {formatCoordinate, formatNumber} from '@/lib/utils/format';
import {computeCityPrayerTimes} from '@/services/adapters/prayer.adapter';
import {buildYouTubeSearchLinks} from '@/services/adapters/videos.adapter';
import {fetchCountryWeatherAndAqi} from '@/services/adapters/weather.adapter';
import {useAtlasStore} from '@/store/useAtlasStore';
import type {AdminRegionSelection, CountryProfile} from '@/types/atlas';

const WikiSummarySchema = z.object({
  title: z.string().nullish(),
  extract: z.string().nullish(),
  thumbnail: z.object({source: z.string()}).nullish(),
  content_urls: z
    .object({desktop: z.object({page: z.string()}).nullish()})
    .nullish(),
});

async function fetchRegionWikiSummary(
  regionName: string,
  countryName: string,
  language: 'en' | 'ar',
  signal?: AbortSignal,
) {
  const candidates: Array<{lang: 'ar' | 'en'; title: string}> =
    language === 'ar'
      ? [
          {lang: 'en', title: `${regionName} Governorate`},
          {lang: 'en', title: `${regionName} Province`},
          {lang: 'en', title: `${regionName}, ${countryName}`},
          {lang: 'en', title: regionName},
        ]
      : [
          {lang: 'en', title: `${regionName} Governorate`},
          {lang: 'en', title: `${regionName} Province`},
          {lang: 'en', title: `${regionName}, ${countryName}`},
          {lang: 'en', title: regionName},
        ];

  // Try searching Arabic Wikipedia first if UI is Arabic so titles like "محافظة حلب" resolve cleanly!
  if (language === 'ar') {
    try {
      const searchUrl = `https://ar.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(regionName)}&srlimit=1&format=json&origin=*`;
      const sr = await fetch(searchUrl, {signal});
      if (sr.ok) {
        const sj = (await sr.json()) as {query?: {search?: Array<{title: string}>}};
        const firstTitle = sj.query?.search?.[0]?.title;
        if (firstTitle) {
          candidates.unshift({lang: 'ar', title: firstTitle});
        }
      }
    } catch {
      // Continue with English candidates
    }
  }

  for (const c of candidates) {
    try {
      const url = `https://${c.lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(c.title.replace(/ /g, '_'))}`;
      const res = await fetch(url, {signal, mode: 'cors'});
      if (!res.ok) continue;
      const parsed = WikiSummarySchema.safeParse(await res.json());
      if (parsed.success && parsed.data.extract && parsed.data.extract.length > 30) {
        return {
          title: parsed.data.title ?? regionName,
          extract: parsed.data.extract,
          thumbnail: parsed.data.thumbnail?.source ?? null,
          url: parsed.data.content_urls?.desktop?.page ?? null,
          lang: c.lang,
        };
      }
    } catch {
      // Try next candidate
    }
  }
  return null;
}

interface AdminRegionCardProps {
  region: AdminRegionSelection;
  parentCountry: CountryProfile | null;
  language: 'en' | 'ar';
  datasets: SpatialDatasets;
  onBackToCountry: () => void;
  onClose: () => void;
}

export function AdminRegionCard({
  region,
  parentCountry,
  language,
  datasets,
  onBackToCountry,
  onClose,
}: AdminRegionCardProps) {
  const isRtl = language === 'ar';
  const requestFitBounds = useAtlasStore((s) => s.requestFitBounds);
  const requestFlyTo = useAtlasStore((s) => s.requestFlyTo);
  const selectAirport = useAtlasStore((s) => s.selectAirport);
  const selectHeritage = useAtlasStore((s) => s.selectHeritage);
  const selectEarthquake = useAtlasStore((s) => s.selectEarthquake);
  const selectPowerPlant = useAtlasStore((s) => s.selectPowerPlant);
  const selectPort = useAtlasStore((s) => s.selectPort);
  const selectAircraft = useAtlasStore((s) => s.selectAircraft);
  const selectVessel = useAtlasStore((s) => s.selectVessel);

  const [lat, lon] = region.centroid;
  const iso2 = parentCountry?.cca2 ?? 'US';

  const weatherQuery = useQuery({
    queryKey: ['atlas', 'region-weather', region.shapeID],
    queryFn: ({signal}) => fetchCountryWeatherAndAqi(lat, lon, signal),
    staleTime: 15 * 60 * 1000,
    retry: 1,
  });

  const wikiQuery = useQuery({
    queryKey: ['atlas', 'region-wiki', region.shapeID, language],
    queryFn: ({signal}) =>
      fetchRegionWikiSummary(
        region.shapeName,
        parentCountry?.nameCommon ?? region.countryName,
        language,
        signal,
      ),
    staleTime: 24 * 60 * 60 * 1000,
    retry: 0,
  });

  const prayerTimes = useMemo(() => computeCityPrayerTimes(lat, lon, iso2), [lat, lon, iso2]);
  const qiblaDeg = useMemo(() => Qibla(new Coordinates(lat, lon)), [lat, lon]);

  const inside = useMemo(
    () => analyzeEntitiesInPolygons([region.feature], datasets),
    [region.feature, datasets],
  );

  const BackIcon = isRtl ? ArrowRight : ArrowLeft;

  const formatTime = (dt: Date) =>
    dt.toLocaleTimeString(isRtl ? 'ar-EG' : 'en-US', {hour: '2-digit', minute: '2-digit'});

  const prayerRows = [
    {label: isRtl ? 'الفجر' : 'Fajr', time: formatTime(prayerTimes.fajr)},
    {label: isRtl ? 'الشروق' : 'Sunrise', time: formatTime(prayerTimes.sunrise)},
    {label: isRtl ? 'الظهر' : 'Dhuhr', time: formatTime(prayerTimes.dhuhr)},
    {label: isRtl ? 'العصر' : 'Asr', time: formatTime(prayerTimes.asr)},
    {label: isRtl ? 'المغرب' : 'Maghrib', time: formatTime(prayerTimes.maghrib)},
    {label: isRtl ? 'العشاء' : 'Isha', time: formatTime(prayerTimes.isha)},
  ];

  return (
    <>
      <header className="relative z-30 shrink-0 border-b border-border/80 bg-gradient-to-br from-amber-500/[0.12] via-card/90 to-sky-500/[0.08] px-3.5 py-3">
        <div className="flex items-start justify-between gap-2.5">
          <div className="flex min-w-0 items-start gap-2.5">
            {parentCountry?.flagPng ? (
              <img
                src={parentCountry.flagPng}
                alt={parentCountry.nameCommon}
                className="mt-0.5 h-8 w-11 shrink-0 rounded border border-border object-cover shadow-xs"
              />
            ) : (
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-amber-500/40 bg-amber-500/15">
                <MapIcon className="h-4 w-4 text-amber-500" aria-hidden="true" />
              </div>
            )}
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5 text-[10.5px] font-medium text-muted-foreground">
                <span className="text-amber-600 dark:text-amber-400">
                  {isRtl ? 'محافظة / منطقة' : 'Province / Region'}
                </span>
                <span aria-hidden="true">·</span>
                <span className="truncate">
                  {parentCountry
                    ? isRtl
                      ? parentCountry.nameArabic
                      : parentCountry.nameCommon
                    : region.countryName}
                </span>
                {region.shapeISO && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span dir="ltr" className="font-mono text-[10px]">
                      {region.shapeISO}
                    </span>
                  </>
                )}
              </div>
              <h2 className="mt-0.5 font-display text-base font-semibold leading-tight text-foreground">
                {region.shapeName}
              </h2>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={() => requestFitBounds(region.bounds, 64)}
              title={isRtl ? 'التركيز على المنطقة' : 'Zoom to region'}
              aria-label={isRtl ? 'التركيز على المنطقة' : 'Zoom to region'}
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              <Crosshair className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label={isRtl ? 'إغلاق' : 'Close'}
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={onBackToCountry}
          className="mt-2.5 inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-border/80 bg-background/70 px-2.5 py-1 text-[11px] font-medium text-foreground transition-colors hover:bg-accent"
        >
          <BackIcon className="h-3.5 w-3.5" aria-hidden="true" />
          {isRtl
            ? `العودة إلى ${parentCountry?.nameArabic ?? region.countryName}`
            : `Back to ${parentCountry?.nameCommon ?? region.countryName}`}
        </button>
      </header>

      <div className="saqr-scroll min-h-0 flex-1 space-y-3.5 overflow-y-auto p-3.5">
        {/* Area & Coordinates */}
        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-xl border border-border/80 bg-card/60 p-2.5">
            <p className="text-[10.5px] text-muted-foreground">
              {isRtl ? 'المساحة التقديرية' : 'Estimated Area'}
            </p>
            <p dir="ltr" className="mt-0.5 font-mono text-sm font-semibold text-foreground tabular-nums">
              {formatNumber(Math.round(region.areaKm2))} <span className="text-[10px] font-normal text-muted-foreground">km²</span>
            </p>
          </div>
          <div className="rounded-xl border border-border/80 bg-card/60 p-2.5">
            <p className="text-[10.5px] text-muted-foreground">
              {isRtl ? 'المركز الجغرافي' : 'Center Coordinates'}
            </p>
            <p dir="ltr" className="mt-0.5 truncate font-mono text-[11.5px] font-semibold text-foreground tabular-nums">
              {formatCoordinate(lat, 'lat', 2)}, {formatCoordinate(lon, 'lng', 2)}
            </p>
          </div>
        </div>

        {/* Wikipedia Overview */}
        {wikiQuery.isLoading && (
          <div className="space-y-2 rounded-xl border border-border/80 bg-card/60 p-3">
            <div className="h-4 w-1/2 animate-pulse rounded bg-muted" />
            <div className="h-14 w-full animate-pulse rounded bg-muted" />
          </div>
        )}
        {wikiQuery.data && (
          <section className="overflow-hidden rounded-xl border border-border/80 bg-card/65">
            {wikiQuery.data.thumbnail && (
              <img
                src={wikiQuery.data.thumbnail}
                alt={wikiQuery.data.title}
                referrerPolicy="no-referrer"
                className="h-36 w-full object-cover bg-muted"
              />
            )}
            <div className="space-y-2 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-semibold text-foreground">{wikiQuery.data.title}</h3>
                {wikiQuery.data.url && (
                  <a
                    href={wikiQuery.data.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-0.5 text-[11px] font-medium text-primary hover:underline"
                  >
                    Wikipedia
                    <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                  </a>
                )}
              </div>
              <p
                dir={wikiQuery.data.lang === 'ar' ? 'rtl' : 'ltr'}
                className="line-clamp-5 text-xs leading-relaxed text-muted-foreground"
              >
                {wikiQuery.data.extract}
              </p>
            </div>
          </section>
        )}

        {/* Entities inside this province */}
        <section className="rounded-xl border border-border/80 bg-card/65 p-3.5">
          <div className="mb-2.5 flex items-center justify-between">
            <h3 className="text-xs font-semibold text-foreground">
              {isRtl ? 'المعالم والبيانات داخل المنطقة' : 'Inside This Region'}
            </h3>
            <span className="font-mono text-[10.5px] text-muted-foreground tabular-nums">
              {inside.totalCount}
            </span>
          </div>
          {inside.totalCount === 0 ? (
            <p className="text-[11px] text-muted-foreground">
              {isRtl
                ? 'لا توجد مطارات أو مواقع تراث أو زلازل مسجلة داخل حدود هذه المنطقة ضمن الطبقات المحمّلة حالياً.'
                : 'No airports, heritage sites, quakes, or live traffic found inside this region from currently loaded datasets.'}
            </p>
          ) : (
            <div className="space-y-2">
              <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                {inside.airports.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      const first = inside.airports[0];
                      requestFlyTo(first.lon, first.lat, 8);
                      selectAirport(first);
                    }}
                    className="flex cursor-pointer items-center justify-between rounded-lg border border-border/70 bg-background/60 px-2.5 py-1.5 hover:bg-accent"
                  >
                    <span className="flex items-center gap-1.5"><PlaneLanding className="h-3.5 w-3.5 text-sky-400" />{isRtl ? 'مطارات' : 'Airports'}</span>
                    <span className="font-mono font-semibold">{inside.airports.length}</span>
                  </button>
                )}
                {inside.heritage.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      const first = inside.heritage[0];
                      requestFlyTo(first.lon, first.lat, 8);
                      selectHeritage(first);
                    }}
                    className="flex cursor-pointer items-center justify-between rounded-lg border border-border/70 bg-background/60 px-2.5 py-1.5 hover:bg-accent"
                  >
                    <span className="flex items-center gap-1.5"><Landmark className="h-3.5 w-3.5 text-amber-400" />{isRtl ? 'تراث' : 'Heritage'}</span>
                    <span className="font-mono font-semibold">{inside.heritage.length}</span>
                  </button>
                )}
                {inside.earthquakes.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      const first = inside.earthquakes[0];
                      requestFlyTo(first.lon, first.lat, 7);
                      selectEarthquake(first);
                    }}
                    className="flex cursor-pointer items-center justify-between rounded-lg border border-border/70 bg-background/60 px-2.5 py-1.5 hover:bg-accent"
                  >
                    <span className="flex items-center gap-1.5"><Activity className="h-3.5 w-3.5 text-rose-400" />{isRtl ? 'زلازل' : 'Quakes'}</span>
                    <span className="font-mono font-semibold">{inside.earthquakes.length}</span>
                  </button>
                )}
                {inside.powerPlants.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      const first = inside.powerPlants[0];
                      requestFlyTo(first.lon, first.lat, 8);
                      selectPowerPlant(first);
                    }}
                    className="flex cursor-pointer items-center justify-between rounded-lg border border-border/70 bg-background/60 px-2.5 py-1.5 hover:bg-accent"
                  >
                    <span className="flex items-center gap-1.5"><Zap className="h-3.5 w-3.5 text-yellow-400" />{isRtl ? 'طاقة' : 'Power'}</span>
                    <span className="font-mono font-semibold">{inside.powerPlants.length}</span>
                  </button>
                )}
                {inside.ports.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      const first = inside.ports[0];
                      requestFlyTo(first.lon, first.lat, 8);
                      selectPort(first);
                    }}
                    className="flex cursor-pointer items-center justify-between rounded-lg border border-border/70 bg-background/60 px-2.5 py-1.5 hover:bg-accent"
                  >
                    <span className="flex items-center gap-1.5"><Anchor className="h-3.5 w-3.5 text-teal-400" />{isRtl ? 'موانئ' : 'Ports'}</span>
                    <span className="font-mono font-semibold">{inside.ports.length}</span>
                  </button>
                )}
                {inside.aircraft.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      const first = inside.aircraft[0];
                      requestFlyTo(first.lon, first.lat, 7);
                      selectAircraft(first);
                    }}
                    className="flex cursor-pointer items-center justify-between rounded-lg border border-border/70 bg-background/60 px-2.5 py-1.5 hover:bg-accent"
                  >
                    <span className="flex items-center gap-1.5"><Plane className="h-3.5 w-3.5 text-amber-400" />{isRtl ? 'طائرات' : 'Aircraft'}</span>
                    <span className="font-mono font-semibold">{inside.aircraft.length}</span>
                  </button>
                )}
                {inside.vessels.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      const first = inside.vessels[0];
                      requestFlyTo(first.lon, first.lat, 8);
                      selectVessel(first);
                    }}
                    className="flex cursor-pointer items-center justify-between rounded-lg border border-border/70 bg-background/60 px-2.5 py-1.5 hover:bg-accent"
                  >
                    <span className="flex items-center gap-1.5"><Ship className="h-3.5 w-3.5 text-emerald-400" />{isRtl ? 'سفن' : 'Vessels'}</span>
                    <span className="font-mono font-semibold">{inside.vessels.length}</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </section>

        {/* Live Weather & Air Quality */}
        <CountryWeatherCard
          weather={weatherQuery.data}
          loading={weatherQuery.isLoading}
          language={language}
        />

        {/* Local Prayer Times & Qibla */}
        <section className="rounded-xl border border-border/80 bg-card/65 p-3.5">
          <div className="mb-2.5 flex items-center justify-between gap-2 text-xs">
            <span className="flex items-center gap-1.5 font-semibold text-foreground">
              <MoonStar className="h-4 w-4 text-emerald-500" aria-hidden="true" />
              {isRtl ? 'أوقات الصلاة في المنطقة' : 'Local Prayer Times'}
            </span>
            <span dir="ltr" className="inline-flex items-center gap-1 font-mono text-[11px] text-emerald-600 dark:text-emerald-400">
              <Compass className="h-3.5 w-3.5" aria-hidden="true" />
              {Math.round(qiblaDeg)}°
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {prayerRows.map((p) => (
              <div key={p.label} className="rounded-lg border border-border/60 bg-background/50 p-2 text-center">
                <p className="text-[10.5px] text-muted-foreground">{p.label}</p>
                <p dir="ltr" className="mt-0.5 font-mono text-xs font-semibold text-foreground tabular-nums">
                  {p.time}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Smart YouTube Search Links for this Province / Governorate */}
        <section className="space-y-2 rounded-xl border border-rose-500/25 bg-gradient-to-br from-rose-500/[0.08] via-transparent to-transparent p-3.5">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
            <Video className="h-3.5 w-3.5 text-rose-500" aria-hidden="true" />
            <span>{isRtl ? `فيديوهات عن ${region.shapeName}` : `Videos of ${region.shapeName}`}</span>
          </p>
          <div className="flex flex-wrap gap-1.5">
            {buildYouTubeSearchLinks(
              `${region.shapeName} ${parentCountry?.nameCommon ?? region.countryName}`,
              language,
            )
              .slice(0, 3)
              .map((link) => (
                <a
                  key={link.id}
                  href={link.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg border border-border/80 bg-card/85 px-2.5 py-1.5 text-[11px] font-medium text-foreground transition-colors hover:border-rose-500/50 hover:bg-rose-500/10"
                >
                  <span>{isRtl ? link.labelAr : link.labelEn}</span>
                  <ArrowUpRight className="h-3 w-3 text-muted-foreground rtl:-scale-x-100" aria-hidden="true" />
                </a>
              ))}
          </div>
        </section>

        <Button
          variant="outline"
          size="sm"
          className="h-9 w-full text-xs"
          onClick={() => requestFitBounds(region.bounds, 64)}
        >
          <Crosshair className="h-3.5 w-3.5" aria-hidden="true" />
          {isRtl ? 'تكبير الخريطة على حدود هذه المنطقة' : 'Fit map to this region'}
        </Button>

        <p className="text-[10.5px] text-muted-foreground">
          {isRtl
            ? 'المصادر: geoBoundaries ADM1 · Open-Meteo · Wikipedia · Adhan JS · YouTube Search.'
            : 'Sources: geoBoundaries ADM1 · Open-Meteo · Wikipedia · Adhan JS · YouTube Search.'}
        </p>
      </div>
    </>
  );
}
