import {
  Activity,
  Anchor,
  ArrowUpRight,
  Cable,
  CloudSun,
  Crosshair,
  Droplets,
  Flame,
  Gauge,
  Landmark,
  Leaf,
  Newspaper,
  Orbit,
  PlaneLanding,
  Wind,
  X,
  Zap,
} from 'lucide-react';
import {Button} from '@/components/ui/button';
import {AirportFlightsPanel} from '@/features/atlas/AirportFlightsPanel';
import {formatCoordinate, formatNumber} from '@/lib/utils/format';
import {describeWmoWeatherCode} from '@/services/adapters/weather.adapter';
import {useAtlasStore} from '@/store/useAtlasStore';
import type {
  AirportFeature,
  BiodiversitySighting,
  CountryNewsItem,
  CountryWeather,
  EarthquakeEvent,
  HeritageSite,
  NaturalDisasterEvent,
  PortFeature,
  PowerPlantFeature,
  SatelliteState,
  SubmarineCableFeature,
} from '@/types/atlas';

function getAqiMeta(aqi: number, isRtl: boolean) {
  if (aqi <= 50) return {label: isRtl ? 'هواء جيد' : 'Good Air', textCls: 'text-emerald-600 dark:text-emerald-400', barCls: 'bg-emerald-500'};
  if (aqi <= 100) return {label: isRtl ? 'متوسط' : 'Moderate', textCls: 'text-amber-600 dark:text-amber-400', barCls: 'bg-amber-500'};
  if (aqi <= 150) return {label: isRtl ? 'حساس' : 'Sensitive', textCls: 'text-orange-600 dark:text-orange-400', barCls: 'bg-orange-500'};
  if (aqi <= 200) return {label: isRtl ? 'غير صحي' : 'Unhealthy', textCls: 'text-rose-600 dark:text-rose-400', barCls: 'bg-rose-500'};
  return {label: isRtl ? 'خطير' : 'Hazardous', textCls: 'text-purple-600 dark:text-purple-400', barCls: 'bg-purple-500'};
}

export function CountryWeatherCard({
  weather,
  loading,
  language,
  expanded = false,
}: {
  weather: CountryWeather | null | undefined;
  loading: boolean;
  language: 'en' | 'ar';
  expanded?: boolean;
}) {
  const isRtl = language === 'ar';
  const aqiMeta =
    weather?.usAqi !== null && weather?.usAqi !== undefined
      ? getAqiMeta(weather.usAqi, isRtl)
      : null;

  const todayDaily = weather?.daily?.[0] ?? null;

  return (
    <div className="space-y-3.5">
      <section className="relative overflow-hidden rounded-xl border border-border/80 bg-gradient-to-br from-sky-500/[0.10] via-background/70 to-cyan-500/[0.05] p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
            <CloudSun className="h-4 w-4 text-sky-500 dark:text-sky-400" aria-hidden="true" />
            <span>{isRtl ? 'الطقس وجودة الهواء' : 'Weather & Air Quality'}</span>
          </div>
          {aqiMeta && weather?.usAqi !== null && weather?.usAqi !== undefined && (
            <div className="flex items-center gap-1.5 text-[11px] font-medium whitespace-nowrap">
              <span className={`font-mono font-semibold tabular-nums ${aqiMeta.textCls}`} dir="ltr">
                AQI {Math.round(weather.usAqi)}
              </span>
              <span className="text-muted-foreground" aria-hidden="true">·</span>
              <span className={aqiMeta.textCls}>{aqiMeta.label}</span>
            </div>
          )}
        </div>

        {loading && (
          <div className="mt-3 space-y-2">
            <div className="h-8 w-28 animate-pulse rounded-md bg-muted" />
            <div className="h-4 w-full animate-pulse rounded bg-muted" />
          </div>
        )}

        {!loading && !weather && (
          <p className="mt-2.5 text-xs text-muted-foreground">
            {isRtl ? 'تعذر جلب حالة الطقس حالياً.' : 'Weather data temporarily unavailable.'}
          </p>
        )}

        {weather && (
          <div className="mt-3 space-y-3">
            <div className="flex items-end justify-between gap-3">
              <div>
                <p dir="ltr" className="font-mono text-3xl font-semibold tracking-tight text-foreground tabular-nums leading-none">
                  {weather.temperatureC.toFixed(1)}°
                  <span className="ms-0.5 text-base font-normal text-muted-foreground">C</span>
                </p>
                <p className="mt-1.5 text-xs font-medium text-foreground/85">
                  {describeWmoWeatherCode(weather.weatherCode, language)}
                  {typeof weather.apparentTempC === 'number' && (
                    <span className="ms-1.5 text-muted-foreground">
                      · {isRtl ? 'المحسوسة' : 'Feels'} {weather.apparentTempC.toFixed(0)}°
                    </span>
                  )}
                </p>
              </div>
              {weather.tempMaxC !== null && weather.tempMinC !== null && (
                <p dir="ltr" className="pb-0.5 font-mono text-xs text-muted-foreground tabular-nums">
                  ↑ {weather.tempMaxC.toFixed(0)}° <span className="mx-0.5 opacity-50">/</span> ↓ {weather.tempMinC.toFixed(0)}°
                </p>
              )}
            </div>

            {aqiMeta && weather.usAqi !== null && (
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${aqiMeta.barCls}`}
                  style={{width: `${Math.min(100, Math.max(8, (weather.usAqi / 200) * 100))}%`}}
                />
              </div>
            )}

            <div className="grid grid-cols-3 gap-2 border-t border-border/60 pt-2.5 text-xs">
              <div>
                <p className="flex items-center gap-1 text-[10.5px] text-muted-foreground">
                  <Droplets className="h-3 w-3 text-sky-500 dark:text-sky-400" aria-hidden="true" />
                  {isRtl ? 'الرطوبة' : 'Humidity'}
                </p>
                <p dir="ltr" className="mt-0.5 font-mono text-sm font-semibold text-foreground tabular-nums">
                  {Math.round(weather.humidityPct)}%
                </p>
              </div>
              <div>
                <p className="flex items-center gap-1 text-[10.5px] text-muted-foreground">
                  <Wind className="h-3 w-3 text-cyan-600 dark:text-cyan-400" aria-hidden="true" />
                  {isRtl ? 'الرياح' : 'Wind'}
                </p>
                <p dir="ltr" className="mt-0.5 font-mono text-sm font-semibold text-foreground tabular-nums">
                  {weather.windSpeedKmh.toFixed(0)} <span className="text-[10px] font-normal text-muted-foreground">km/h</span>
                </p>
              </div>
              <div>
                <p className="flex items-center gap-1 text-[10.5px] text-muted-foreground">
                  <Gauge className="h-3 w-3 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                  {isRtl ? 'الضغط' : 'Pressure'}
                </p>
                <p dir="ltr" className="mt-0.5 font-mono text-sm font-semibold text-foreground tabular-nums">
                  {Math.round(weather.pressureHpa)} <span className="text-[10px] font-normal text-muted-foreground">hPa</span>
                </p>
              </div>
            </div>

            {expanded && (typeof weather.windGustKmh === 'number' || typeof todayDaily?.uvIndexMax === 'number' || todayDaily?.sunrise) && (
              <div className="grid grid-cols-3 gap-2 border-t border-border/50 pt-2.5 text-xs">
                <div>
                  <p className="text-[10.5px] text-muted-foreground">
                    {isRtl ? 'هبّات الرياح' : 'Wind Gusts'}
                  </p>
                  <p dir="ltr" className="mt-0.5 font-mono text-xs font-semibold text-foreground tabular-nums">
                    {typeof weather.windGustKmh === 'number' ? `${Math.round(weather.windGustKmh)} km/h` : '—'}
                  </p>
                </div>
                <div>
                  <p className="text-[10.5px] text-muted-foreground">
                    {isRtl ? 'أعلى أشعة UV' : 'Max UV'}
                  </p>
                  <p dir="ltr" className="mt-0.5 font-mono text-xs font-semibold text-amber-600 dark:text-amber-400 tabular-nums">
                    {typeof (weather.uvIndex ?? todayDaily?.uvIndexMax) === 'number'
                      ? (weather.uvIndex ?? todayDaily?.uvIndexMax)!.toFixed(1)
                      : '—'}
                  </p>
                </div>
                <div>
                  <p className="text-[10.5px] text-muted-foreground">
                    {isRtl ? 'شروق / غروب' : 'Sun'}
                  </p>
                  <p dir="ltr" className="mt-0.5 font-mono text-[11px] font-semibold text-foreground tabular-nums">
                    {todayDaily?.sunrise ? todayDaily.sunrise.slice(11, 16) : '—'} /{' '}
                    {todayDaily?.sunset ? todayDaily.sunset.slice(11, 16) : '—'}
                  </p>
                </div>
              </div>
            )}

            {(weather.pm25 !== null || weather.pm10 !== null || weather.ozone !== null) && (
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 border-t border-border/50 pt-2 font-mono text-[10.5px] text-muted-foreground tabular-nums" dir="ltr">
                {weather.pm25 !== null && <span>PM2.5 {weather.pm25.toFixed(1)}</span>}
                {weather.pm10 !== null && <span>· PM10 {weather.pm10.toFixed(1)}</span>}
                {weather.ozone !== null && <span>· O₃ {weather.ozone.toFixed(0)}</span>}
                {weather.no2 !== null && <span>· NO₂ {weather.no2.toFixed(1)}</span>}
              </div>
            )}
          </div>
        )}
      </section>

      {/* 7-Day Forecast List */}
      {expanded && weather?.daily && weather.daily.length > 0 && (
        <section className="space-y-2 rounded-xl border border-border/80 bg-card/65 p-3.5">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-foreground">
              {isRtl ? 'توقعات الطقس لـ 7 أيام' : '7-Day Forecast'}
            </span>
            <span className="font-mono text-[10px] text-muted-foreground">Open-Meteo</span>
          </div>
          <ul className="divide-y divide-border/60">
            {weather.daily.map((day, idx) => {
              const dt = new Date(`${day.date}T12:00:00Z`);
              const dayName =
                idx === 0
                  ? isRtl
                    ? 'اليوم'
                    : 'Today'
                  : dt.toLocaleDateString(isRtl ? 'ar-EG' : 'en-US', {
                      weekday: 'short',
                      day: 'numeric',
                      month: 'short',
                    });
              return (
                <li
                  key={day.date}
                  className="flex items-center justify-between gap-2 py-2 text-xs first:pt-1 last:pb-0"
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-foreground">{dayName}</p>
                    <p className="truncate text-[11px] text-muted-foreground">
                      {describeWmoWeatherCode(day.weatherCode, language)}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-3 font-mono text-[11px] tabular-nums" dir="ltr">
                    {day.precipProbPct !== null && day.precipProbPct > 0 && (
                      <span className="inline-flex items-center gap-0.5 text-sky-500">
                        <Droplets className="h-3 w-3" aria-hidden="true" />
                        {Math.round(day.precipProbPct)}%
                      </span>
                    )}
                    {day.windMaxKmh !== null && (
                      <span className="hidden text-muted-foreground sm:inline">
                        {Math.round(day.windMaxKmh)} km/h
                      </span>
                    )}
                    <span className="w-16 text-end font-semibold text-foreground">
                      {Math.round(day.tempMaxC)}°{' '}
                      <span className="font-normal text-muted-foreground">
                        / {Math.round(day.tempMinC)}°
                      </span>
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}

export function CountryNewsTab({
  items,
  loading,
  error,
  language,
}: {
  items: CountryNewsItem[];
  loading: boolean;
  error: boolean;
  language: 'en' | 'ar';
}) {
  const isRtl = language === 'ar';

  return (
    <div className="space-y-3">
      {loading && (
        <div className="space-y-3 py-1">
          {[1, 2, 3].map((i) => (
            <div key={i} className="flex gap-3 border-b border-border/60 pb-3">
              <div className="h-16 w-20 shrink-0 animate-pulse rounded-lg bg-muted" />
              <div className="flex-1 space-y-2">
                <div className="h-4 w-4/5 animate-pulse rounded bg-muted" />
                <div className="h-3 w-full animate-pulse rounded bg-muted" />
                <div className="h-3 w-1/3 animate-pulse rounded bg-muted" />
              </div>
            </div>
          ))}
        </div>
      )}
      {error && (
        <p className="py-8 text-center text-xs text-rose-500 dark:text-rose-400">
          {isRtl
            ? 'تعذر جلب الأخبار حالياً — حاول مرة أخرى بعد لحظات.'
            : 'Could not load live news right now — please retry in a moment.'}
        </p>
      )}
      {!loading && !error && items.length === 0 && (
        <p className="py-8 text-center text-xs text-muted-foreground">
          {isRtl
            ? 'لا توجد أخبار حديثة مطابقة لهذه الدولة.'
            : 'No recent news articles found for this country.'}
        </p>
      )}

      <ul className="divide-y divide-border/70">
        {items.map((item) => {
          const faviconDomain = item.domain?.includes('.')
            ? item.domain.replace(/^www\./i, '')
            : null;
          return (
            <li key={`${item.sourceName}-${item.pageid}`} className="py-3 first:pt-0 last:pb-1">
              <a
                href={item.url}
                target="_blank"
                rel="noreferrer"
                className="group -mx-1.5 flex items-start gap-3 rounded-lg p-1.5 transition-colors hover:bg-accent/55"
              >
                {/* Thumbnail photo when available, otherwise a crisp publisher favicon badge */}
                {item.imageUrl ? (
                  <div className="relative h-16 w-[84px] shrink-0 overflow-hidden rounded-lg border border-border/70 bg-muted">
                    <img
                      src={item.imageUrl}
                      alt=""
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        const parent = e.currentTarget.parentElement;
                        e.currentTarget.style.display = 'none';
                        if (parent) {
                          const fb = parent.querySelector<HTMLElement>('[data-news-fallback]');
                          if (fb) fb.style.display = 'flex';
                        }
                      }}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                    <div
                      data-news-fallback
                      style={{display: 'none'}}
                      className="absolute inset-0 items-center justify-center bg-muted/70 text-muted-foreground"
                    >
                      <Newspaper className="h-5 w-5 opacity-60" aria-hidden="true" />
                    </div>
                  </div>
                ) : (
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border/70 bg-muted/50 text-muted-foreground">
                    {faviconDomain ? (
                      <>
                        <img
                          src={`https://www.google.com/s2/favicons?domain=${encodeURIComponent(faviconDomain)}&sz=64`}
                          alt=""
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          onError={(e) => {
                            e.currentTarget.style.display = 'none';
                            const next = e.currentTarget.nextElementSibling as HTMLElement | null;
                            if (next) next.style.display = 'block';
                          }}
                          className="h-6 w-6 rounded-sm object-contain"
                        />
                        <Newspaper
                          className="hidden h-5 w-5 opacity-60"
                          aria-hidden="true"
                        />
                      </>
                    ) : (
                      <Newspaper className="h-5 w-5 opacity-60" aria-hidden="true" />
                    )}
                  </div>
                )}

                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="line-clamp-2 text-[13px] font-semibold leading-snug text-foreground transition-colors group-hover:text-primary">
                      {item.title}
                    </h3>
                    <ArrowUpRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary rtl:-scale-x-100 rtl:group-hover:-translate-x-0.5" />
                  </div>

                  {item.snippet && (
                    <p className="line-clamp-2 text-[11.5px] leading-relaxed text-muted-foreground">
                      {item.snippet}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 pt-0.5 text-[10.5px] text-muted-foreground">
                    <span className="inline-flex max-w-[180px] items-center gap-1 truncate font-medium text-primary">
                      <Newspaper className="h-3 w-3 shrink-0" aria-hidden="true" />
                      <span className="truncate">{item.sourceName}</span>
                    </span>
                    {item.timestamp && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span dir="ltr" className="font-mono tabular-nums">
                          {new Date(item.timestamp).toLocaleDateString(
                            isRtl ? 'ar-EG' : 'en-US',
                            {month: 'short', day: 'numeric'},
                          )}
                        </span>
                      </>
                    )}
                  </div>
                </div>
              </a>
            </li>
          );
        })}
      </ul>

      <p className="border-t border-border pt-2.5 text-[10.5px] leading-relaxed text-muted-foreground">
        {isRtl
          ? 'المصدر: Bing News RSS المباشرة مع الملخصات (مع بديل أخبار Google وGDELT).'
          : 'Source: Live Bing News RSS with summaries (Google News & GDELT fallbacks).'}
      </p>
    </div>
  );
}

export function OverlayEntityInspector({
  earthquake,
  disaster,
  airport,
  port,
  powerPlant,
  cable,
  satellite,
  heritage,
  biodiversity,
  language,
  onClose,
}: {
  earthquake: EarthquakeEvent | null;
  disaster: NaturalDisasterEvent | null;
  airport: AirportFeature | null;
  port: PortFeature | null;
  powerPlant: PowerPlantFeature | null;
  cable: SubmarineCableFeature | null;
  satellite: SatelliteState | null;
  heritage: HeritageSite | null;
  biodiversity: BiodiversitySighting | null;
  language: 'en' | 'ar';
  onClose: () => void;
}) {
  const isRtl = language === 'ar';
  const requestFlyTo = useAtlasStore((s) => s.requestFlyTo);

  if (earthquake) {
    return (
      <CardShell
        icon={<Activity className="h-4 w-4 text-rose-400" />}
        badge={`M ${earthquake.magnitude.toFixed(1)}`}
        badgeClass="border-rose-500/40 bg-rose-500/15 text-rose-400"
        subtitle={isRtl ? 'زلزال حي · USGS' : 'Live Earthquake · USGS'}
        title={earthquake.place}
        onClose={onClose}
      >
        <div className="grid grid-cols-2 gap-2">
          <MiniStat label={isRtl ? 'القوة (ريختر)' : 'Magnitude'} value={earthquake.magnitude.toFixed(2)} />
          <MiniStat label={isRtl ? 'العمق' : 'Depth'} value={`${earthquake.depthKm.toFixed(1)} km`} />
          <MiniStat
            label={isRtl ? 'تحذير تسونامي' : 'Tsunami alert'}
            value={earthquake.tsunami ? (isRtl ? 'نعم' : 'Yes') : isRtl ? 'لا' : 'No'}
          />
          <MiniStat
            label={isRtl ? 'الوقت' : 'Time'}
            value={new Date(earthquake.time).toLocaleTimeString()}
          />
        </div>
        <p dir="ltr" className="font-mono text-[11px] text-muted-foreground">
          {formatCoordinate(earthquake.lat, 'lat', 3)}, {formatCoordinate(earthquake.lon, 'lng', 3)}
        </p>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            className="h-8 flex-1 text-xs"
            onClick={() => requestFlyTo(earthquake.lon, earthquake.lat, 6.5)}
          >
            <Crosshair className="h-3.5 w-3.5" />
            {isRtl ? 'تركيز' : 'Center'}
          </Button>
          <Button asChild variant="outline" size="sm" className="h-8 flex-1 text-xs">
            <a href={earthquake.url} target="_blank" rel="noreferrer">
              <ArrowUpRight className="h-3.5 w-3.5" />
              {isRtl ? 'تقرير USGS' : 'USGS Report'}
            </a>
          </Button>
        </div>
      </CardShell>
    );
  }

  if (disaster) {
    return (
      <CardShell
        icon={<Flame className="h-4 w-4 text-orange-400" />}
        badge={disaster.categoryTitle}
        badgeClass="border-orange-500/40 bg-orange-500/15 text-orange-400"
        subtitle={isRtl ? 'حدث طبيعي نشط · NASA EONET' : 'Active Disaster · NASA EONET'}
        title={disaster.title}
        onClose={onClose}
      >
        <p className="text-xs text-muted-foreground">
          {isRtl ? 'آخر رصد:' : 'Latest update:'}{' '}
          <span dir="ltr" className="font-mono text-foreground">
            {new Date(disaster.date).toLocaleString()}
          </span>
        </p>
        <p dir="ltr" className="font-mono text-[11px] text-muted-foreground">
          {formatCoordinate(disaster.lat, 'lat', 3)}, {formatCoordinate(disaster.lon, 'lng', 3)}
        </p>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            className="h-8 flex-1 text-xs"
            onClick={() => requestFlyTo(disaster.lon, disaster.lat, 6)}
          >
            <Crosshair className="h-3.5 w-3.5" />
            {isRtl ? 'تركيز' : 'Center'}
          </Button>
          <Button asChild variant="outline" size="sm" className="h-8 flex-1 text-xs">
            <a href={disaster.url} target="_blank" rel="noreferrer">
              <ArrowUpRight className="h-3.5 w-3.5" />
              {isRtl ? 'المصدر NASA' : 'NASA Link'}
            </a>
          </Button>
        </div>
      </CardShell>
    );
  }

  if (satellite) {
    const catLabel =
      satellite.category === 'iss'
        ? isRtl
          ? 'محطة فضائية'
          : 'Space Station'
        : satellite.category === 'telescope'
          ? isRtl
            ? 'تلسكوب فضائي'
            : 'Space Telescope'
          : satellite.category === 'starlink'
            ? 'Starlink'
            : satellite.category === 'station'
              ? isRtl
                ? 'محطة مدارية'
                : 'Station'
              : isRtl
                ? 'قمر صناعي'
                : 'Satellite';

    return (
      <CardShell
        icon={<Orbit className="h-4 w-4 text-cyan-300" />}
        badge={`NORAD ${satellite.id}`}
        badgeClass="border-cyan-400/40 bg-cyan-500/15 text-cyan-300"
        subtitle={catLabel}
        title={satellite.name}
        onClose={onClose}
      >
        <div className="grid grid-cols-2 gap-2">
          <MiniStat
            label={isRtl ? 'الارتفاع' : 'Altitude'}
            value={`${satellite.altitudeKm.toFixed(1)} km`}
          />
          <MiniStat
            label={isRtl ? 'السرعة' : 'Velocity'}
            value={`${formatNumber(Math.round(satellite.velocityKmh))} km/h`}
          />
          <MiniStat
            label={isRtl ? 'نطاق الرؤية' : 'Footprint'}
            value={`${formatNumber(Math.round(satellite.footprintKm))} km`}
          />
          <MiniStat label={isRtl ? 'التصنيف' : 'Type'} value={catLabel} />
        </div>
        <p dir="ltr" className="font-mono text-[11px] text-muted-foreground">
          {formatCoordinate(satellite.lat, 'lat', 3)}, {formatCoordinate(satellite.lon, 'lng', 3)}
        </p>
        <Button
          variant="outline"
          size="sm"
          className="h-8 w-full text-xs"
          onClick={() => requestFlyTo(satellite.lon, satellite.lat, 3.8)}
        >
          <Crosshair className="h-3.5 w-3.5 text-cyan-300" />
          {isRtl ? 'تتبع موقع القمر الآن' : 'Center on satellite'}
        </Button>
        <p className="text-[10px] text-muted-foreground">
          {isRtl
            ? 'المصدر: tle.ivanstanojevic.me — يُحسب المدار والموقع محلياً عبر satellite.js.'
            : 'Source: tle.ivanstanojevic.me — orbit propagated locally via satellite.js.'}
        </p>
      </CardShell>
    );
  }

  if (airport) {
    return (
      <CardShell
        icon={<PlaneLanding className="h-4 w-4 text-sky-400" />}
        badge={airport.iata ?? airport.icao ?? 'HUB'}
        badgeClass="border-sky-500/40 bg-sky-500/15 text-sky-400"
        subtitle={isRtl ? 'مطار دولي · Natural Earth' : 'Major Airport · Natural Earth'}
        title={airport.name}
        onClose={onClose}
      >
        <div className="grid grid-cols-2 gap-2">
          <MiniStat label="IATA" value={airport.iata ?? '—'} />
          <MiniStat label="ICAO" value={airport.icao ?? '—'} />
        </div>
        <p dir="ltr" className="font-mono text-[11px] text-muted-foreground">
          {formatCoordinate(airport.lat, 'lat', 3)}, {formatCoordinate(airport.lon, 'lng', 3)}
        </p>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            className="h-8 flex-1 text-xs"
            onClick={() => requestFlyTo(airport.lon, airport.lat, 9)}
          >
            <Crosshair className="h-3.5 w-3.5" />
            {isRtl ? 'تركيز' : 'Zoom'}
          </Button>
          {airport.wikipedia && (
            <Button asChild variant="outline" size="sm" className="h-8 flex-1 text-xs">
              <a href={airport.wikipedia} target="_blank" rel="noreferrer">
                <ArrowUpRight className="h-3.5 w-3.5" />
                Wikipedia
              </a>
            </Button>
          )}
        </div>
        <AirportFlightsPanel airport={airport} language={isRtl ? 'ar' : 'en'} />
      </CardShell>
    );
  }

  if (port) {
    return (
      <CardShell
        icon={<Anchor className="h-4 w-4 text-teal-400" />}
        badge="PORT"
        badgeClass="border-teal-500/40 bg-teal-500/15 text-teal-400"
        subtitle={isRtl ? 'ميناء بحري رئيسي · Natural Earth' : 'Major Seaport · Natural Earth'}
        title={port.name}
        onClose={onClose}
      >
        <p dir="ltr" className="font-mono text-[11px] text-muted-foreground">
          {formatCoordinate(port.lat, 'lat', 3)}, {formatCoordinate(port.lon, 'lng', 3)}
        </p>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            className="h-8 flex-1 text-xs"
            onClick={() => requestFlyTo(port.lon, port.lat, 9.5)}
          >
            <Crosshair className="h-3.5 w-3.5" />
            {isRtl ? 'تركيز' : 'Zoom'}
          </Button>
          {port.website && (
            <Button asChild variant="outline" size="sm" className="h-8 flex-1 text-xs">
              <a href={port.website} target="_blank" rel="noreferrer">
                <ArrowUpRight className="h-3.5 w-3.5" />
                {isRtl ? 'الموقع' : 'Website'}
              </a>
            </Button>
          )}
        </div>
      </CardShell>
    );
  }

  if (powerPlant) {
    return (
      <CardShell
        icon={<Zap className="h-4 w-4 text-yellow-400" />}
        badge={powerPlant.primaryFuel}
        badgeClass="border-yellow-500/40 bg-yellow-500/15 text-yellow-400"
        subtitle={isRtl ? 'محطة طاقة كبرى · WRI' : 'Major Power Plant · WRI'}
        title={powerPlant.name}
        onClose={onClose}
      >
        <div className="grid grid-cols-2 gap-2">
          <MiniStat
            label={isRtl ? 'القدرة الإنتاجية' : 'Capacity'}
            value={`${formatNumber(powerPlant.capacityMw)} MW`}
          />
          <MiniStat
            label={isRtl ? 'الدولة' : 'Country'}
            value={powerPlant.countryName || powerPlant.countryCode}
          />
          {powerPlant.commissioningYear && (
            <MiniStat
              label={isRtl ? 'سنة التشغيل' : 'Commissioned'}
              value={String(powerPlant.commissioningYear)}
            />
          )}
          {powerPlant.owner && (
            <MiniStat label={isRtl ? 'المشغّل' : 'Owner'} value={powerPlant.owner} />
          )}
        </div>
        <p dir="ltr" className="font-mono text-[11px] text-muted-foreground">
          {formatCoordinate(powerPlant.lat, 'lat', 3)}, {formatCoordinate(powerPlant.lon, 'lng', 3)}
        </p>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            className="h-8 flex-1 text-xs"
            onClick={() => requestFlyTo(powerPlant.lon, powerPlant.lat, 8.5)}
          >
            <Crosshair className="h-3.5 w-3.5" />
            {isRtl ? 'تركيز' : 'Zoom'}
          </Button>
          {powerPlant.url && (
            <Button asChild variant="outline" size="sm" className="h-8 flex-1 text-xs">
              <a href={powerPlant.url} target="_blank" rel="noreferrer">
                <ArrowUpRight className="h-3.5 w-3.5" />
                {isRtl ? 'المصدر' : 'Source'}
              </a>
            </Button>
          )}
        </div>
      </CardShell>
    );
  }

  if (cable) {
    return (
      <CardShell
        icon={<Cable className="h-4 w-4 text-indigo-400" />}
        badge="FIBER"
        badgeClass="border-indigo-500/40 bg-indigo-500/15 text-indigo-400"
        subtitle={isRtl ? 'كابل إنترنت بحري' : 'Submarine Fiber Cable'}
        title={cable.name}
        onClose={onClose}
      >
        <p className="text-xs leading-relaxed text-muted-foreground">
          {isRtl
            ? 'كابل اتصالات بحري يربط مراكز البيانات والقارات عبر المحيطات لنقل حركة الإنترنت العالمية.'
            : 'Undersea fiber-optic cable carrying international internet and telecommunications traffic.'}
        </p>
        <p dir="ltr" className="font-mono text-[10px] text-muted-foreground">
          ID: {cable.id}
        </p>
      </CardShell>
    );
  }

  if (heritage) {
    const title = isRtl && heritage.nameAr ? heritage.nameAr : heritage.nameEn;
    const desc = isRtl && heritage.descriptionAr ? heritage.descriptionAr : heritage.descriptionEn;
    return (
      <CardShell
        icon={<Landmark className="h-4 w-4 text-amber-300" />}
        badge={heritage.danger ? (isRtl ? 'مهدد بالخطر' : 'In Danger') : heritage.category}
        badgeClass={
          heritage.danger
            ? 'border-rose-500/40 bg-rose-500/15 text-rose-400'
            : 'border-amber-500/40 bg-amber-500/15 text-amber-300'
        }
        subtitle={isRtl ? 'تراث عالمي · UNESCO' : 'World Heritage · UNESCO'}
        title={title}
        onClose={onClose}
      >
        {heritage.imageUrl && (
          <img
            src={heritage.imageUrl}
            alt={title}
            referrerPolicy="no-referrer"
            className="h-36 w-full rounded-md border border-border object-cover bg-muted"
          />
        )}
        {desc && <p className="line-clamp-5 text-xs leading-relaxed text-muted-foreground">{desc}</p>}
        <div className="grid grid-cols-2 gap-2">
          <MiniStat
            label={isRtl ? 'سنة الإدراج' : 'Inscribed'}
            value={heritage.dateInscribed ?? '—'}
          />
          <MiniStat
            label={isRtl ? 'الدول' : 'Countries'}
            value={heritage.isoCodes.join(', ') || '—'}
          />
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            className="h-8 flex-1 text-xs"
            onClick={() => requestFlyTo(heritage.lon, heritage.lat, 8.5)}
          >
            <Crosshair className="h-3.5 w-3.5" />
            {isRtl ? 'تركيز' : 'Zoom'}
          </Button>
          <Button asChild variant="outline" size="sm" className="h-8 flex-1 text-xs">
            <a href={heritage.url} target="_blank" rel="noreferrer">
              <ArrowUpRight className="h-3.5 w-3.5" />
              UNESCO
            </a>
          </Button>
        </div>
      </CardShell>
    );
  }

  if (biodiversity) {
    return (
      <CardShell
        icon={<Leaf className="h-4 w-4 text-lime-400" />}
        badge={biodiversity.kingdom ?? 'Species'}
        badgeClass="border-lime-500/40 bg-lime-500/15 text-lime-400"
        subtitle={isRtl ? 'تنوع بيولوجي · GBIF' : 'Biodiversity Sighting · GBIF'}
        title={biodiversity.vernacularName ?? biodiversity.species}
        onClose={onClose}
      >
        <div className="grid grid-cols-2 gap-2">
          <MiniStat label={isRtl ? 'الاسم العلمي' : 'Scientific name'} value={biodiversity.species} />
          <MiniStat label={isRtl ? 'التاريخ' : 'Observed'} value={biodiversity.eventDate ?? '—'} />
        </div>
        {biodiversity.country && (
          <p className="text-xs text-muted-foreground">
            {isRtl ? 'الدولة:' : 'Country:'}{' '}
            <span className="font-medium text-foreground">{biodiversity.country}</span>
          </p>
        )}
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            className="h-8 flex-1 text-xs"
            onClick={() => requestFlyTo(biodiversity.lon, biodiversity.lat, 8)}
          >
            <Crosshair className="h-3.5 w-3.5" />
            {isRtl ? 'تركيز' : 'Zoom'}
          </Button>
          <Button asChild variant="outline" size="sm" className="h-8 flex-1 text-xs">
            <a href={biodiversity.url} target="_blank" rel="noreferrer">
              <ArrowUpRight className="h-3.5 w-3.5" />
              GBIF
            </a>
          </Button>
        </div>
      </CardShell>
    );
  }

  return null;
}

function CardShell({
  icon,
  badge,
  badgeClass,
  subtitle,
  title,
  onClose,
  children,
}: {
  icon: React.ReactNode;
  badge: string;
  badgeClass: string;
  subtitle: string;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <>
      <div className="flex items-start justify-between gap-3 border-b border-border p-4">
        <div className="flex min-w-0 items-start gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-border bg-muted/50">
            {icon}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <p className="text-[10px] text-muted-foreground">{subtitle}</p>
              <span className={`rounded border px-1 py-0.5 font-mono text-[9px] font-semibold ${badgeClass}`}>
                {badge}
              </span>
            </div>
            <h2 className="mt-0.5 font-display text-sm font-semibold leading-snug text-foreground">
              {title}
            </h2>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="shrink-0 rounded-md p-1 text-muted-foreground hover:bg-accent hover:text-foreground cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
      <div className="space-y-3 p-4">{children}</div>
    </>
  );
}

function MiniStat({label, value}: {label: string; value: string}) {
  return (
    <div className="rounded-md border border-border bg-background/50 p-2">
      <p className="truncate text-[10px] text-muted-foreground">{label}</p>
      <p dir="ltr" className="mt-0.5 truncate font-mono text-xs font-semibold text-foreground tabular-nums">
        {value}
      </p>
    </div>
  );
}
