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
  Newspaper,
  Orbit,
  PlaneLanding,
  Wind,
  X,
  Zap,
} from 'lucide-react';
import {Button} from '@/components/ui/button';
import {formatCoordinate, formatNumber} from '@/lib/utils/format';
import {describeWmoWeatherCode} from '@/services/adapters/weather.adapter';
import {useAtlasStore} from '@/store/useAtlasStore';
import type {
  AirportFeature,
  CountryNewsItem,
  CountryWeather,
  EarthquakeEvent,
  NaturalDisasterEvent,
  PortFeature,
  PowerPlantFeature,
  SatelliteState,
  SubmarineCableFeature,
} from '@/types/atlas';

function getAqiMeta(aqi: number, isRtl: boolean) {
  if (aqi <= 50) return {label: isRtl ? 'جيد' : 'Good', cls: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'};
  if (aqi <= 100) return {label: isRtl ? 'متوسط' : 'Moderate', cls: 'bg-amber-500/15 text-amber-400 border-amber-500/30'};
  if (aqi <= 150) return {label: isRtl ? 'حساس' : 'USG', cls: 'bg-orange-500/15 text-orange-400 border-orange-500/30'};
  if (aqi <= 200) return {label: isRtl ? 'غير صحي' : 'Unhealthy', cls: 'bg-rose-500/15 text-rose-400 border-rose-500/30'};
  return {label: isRtl ? 'خطير' : 'Hazardous', cls: 'bg-purple-500/15 text-purple-400 border-purple-500/30'};
}

export function CountryWeatherCard({
  weather,
  loading,
  language,
}: {
  weather: CountryWeather | null | undefined;
  loading: boolean;
  language: 'en' | 'ar';
}) {
  const isRtl = language === 'ar';

  return (
    <section className="space-y-2.5 rounded-md border border-border bg-background/45 p-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
          <CloudSun className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
          <span>{isRtl ? 'الطقس وجودة الهواء (مباشر)' : 'Live Weather & Air Quality'}</span>
        </div>
        {weather?.usAqi !== null && weather?.usAqi !== undefined && (
          <span
            className={`rounded border px-1.5 py-0.5 font-mono text-[10px] font-semibold ${getAqiMeta(weather.usAqi, isRtl).cls}`}
          >
            AQI {Math.round(weather.usAqi)} · {getAqiMeta(weather.usAqi, isRtl).label}
          </span>
        )}
      </div>

      {loading && (
        <p className="text-[11px] text-muted-foreground">
          {isRtl ? 'جارٍ جلب الطقس وجودة الهواء من Open-Meteo…' : 'Fetching live weather from Open-Meteo…'}
        </p>
      )}

      {!loading && !weather && (
        <p className="text-[11px] text-muted-foreground">
          {isRtl ? 'تعذر جلب حالة الطقس حالياً.' : 'Weather data temporarily unavailable.'}
        </p>
      )}

      {weather && (
        <>
          <div className="flex items-baseline justify-between gap-2">
            <div>
              <p dir="ltr" className="font-mono text-2xl font-bold text-foreground tabular-nums">
                {weather.temperatureC.toFixed(1)}°C
              </p>
              <p className="text-xs text-muted-foreground">
                {describeWmoWeatherCode(weather.weatherCode, language)}
              </p>
            </div>
            {weather.tempMaxC !== null && weather.tempMinC !== null && (
              <p dir="ltr" className="font-mono text-[11px] text-muted-foreground tabular-nums">
                ↑ {weather.tempMaxC.toFixed(0)}° / ↓ {weather.tempMinC.toFixed(0)}°
              </p>
            )}
          </div>

          <div className="grid grid-cols-3 gap-1.5 text-[11px]">
            <div className="rounded border border-border/70 bg-card/50 px-2 py-1.5">
              <p className="flex items-center gap-1 text-[10px] text-muted-foreground">
                <Droplets className="h-3 w-3 text-sky-400" />
                {isRtl ? 'الرطوبة' : 'Humidity'}
              </p>
              <p dir="ltr" className="mt-0.5 font-mono font-semibold text-foreground">
                {Math.round(weather.humidityPct)}%
              </p>
            </div>
            <div className="rounded border border-border/70 bg-card/50 px-2 py-1.5">
              <p className="flex items-center gap-1 text-[10px] text-muted-foreground">
                <Wind className="h-3 w-3 text-cyan-400" />
                {isRtl ? 'الرياح' : 'Wind'}
              </p>
              <p dir="ltr" className="mt-0.5 font-mono font-semibold text-foreground">
                {weather.windSpeedKmh.toFixed(0)} km/h
              </p>
            </div>
            <div className="rounded border border-border/70 bg-card/50 px-2 py-1.5">
              <p className="flex items-center gap-1 text-[10px] text-muted-foreground">
                <Gauge className="h-3 w-3 text-amber-400" />
                {isRtl ? 'الضغط' : 'Pressure'}
              </p>
              <p dir="ltr" className="mt-0.5 font-mono font-semibold text-foreground">
                {Math.round(weather.pressureHpa)} hPa
              </p>
            </div>
          </div>

          {(weather.pm25 !== null || weather.pm10 !== null || weather.ozone !== null) && (
            <div className="flex flex-wrap gap-x-3 gap-y-1 border-t border-border/60 pt-2 font-mono text-[10px] text-muted-foreground" dir="ltr">
              {weather.pm25 !== null && <span>PM2.5: {weather.pm25.toFixed(1)} µg/m³</span>}
              {weather.pm10 !== null && <span>PM10: {weather.pm10.toFixed(1)} µg/m³</span>}
              {weather.ozone !== null && <span>O₃: {weather.ozone.toFixed(0)} µg/m³</span>}
              {weather.no2 !== null && <span>NO₂: {weather.no2.toFixed(1)} µg/m³</span>}
            </div>
          )}
        </>
      )}
    </section>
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
        <p className="py-6 text-center text-xs text-muted-foreground">
          {isRtl ? 'جارٍ جلب الأخبار المفتوحة لهذه الدولة…' : 'Loading open-source news for this country…'}
        </p>
      )}
      {error && (
        <p className="py-6 text-center text-xs text-rose-400">
          {isRtl ? 'تعذر جلب الأخبار حالياً.' : 'Could not reach Wikinews right now.'}
        </p>
      )}
      {!loading && !error && items.length === 0 && (
        <p className="py-6 text-center text-xs text-muted-foreground">
          {isRtl ? 'لا توجد مقالات أخبار حديثة مطابقة لهذه الدولة.' : 'No matching news articles found for this country.'}
        </p>
      )}

      <ul className="space-y-2">
        {items.map((item) => (
          <li key={`${item.sourceName}-${item.pageid}`}>
            <a
              href={item.url}
              target="_blank"
              rel="noreferrer"
              className="group block space-y-1.5 rounded-md border border-border bg-background/45 p-3 transition-colors hover:border-primary/60 hover:bg-accent/50"
            >
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-xs font-semibold leading-snug text-foreground group-hover:text-primary">
                  {item.title}
                </h3>
                <ArrowUpRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground group-hover:text-primary rtl:-scale-x-100" />
              </div>
              {item.snippet && (
                <p className="line-clamp-3 text-[11px] leading-relaxed text-muted-foreground">
                  {item.snippet}…
                </p>
              )}
              <div className="flex items-center justify-between gap-2 pt-0.5 text-[10px] text-muted-foreground/85">
                <span className="inline-flex items-center gap-1 font-medium text-primary/90">
                  <Newspaper className="h-3 w-3" />
                  {item.sourceName}
                </span>
                {item.timestamp && (
                  <span dir="ltr" className="font-mono">
                    {new Date(item.timestamp).toLocaleDateString(isRtl ? 'ar-EG' : 'en-US')}
                  </span>
                )}
              </div>
            </a>
          </li>
        ))}
      </ul>

      <p className="border-t border-border pt-2.5 text-[10px] leading-relaxed text-muted-foreground">
        {isRtl
          ? 'المصدر: ويكي الأخبار (Wikinews — CC BY 2.5). اضغط على أي خبر لفتح المقال الكامل من مصدره.'
          : 'Source: Wikinews Open API (CC BY 2.5). Click any summary to open the full article.'}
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
    return (
      <CardShell
        icon={<Orbit className="h-4 w-4 text-cyan-300" />}
        badge={`NORAD ${satellite.id}`}
        badgeClass="border-cyan-400/40 bg-cyan-500/15 text-cyan-300"
        subtitle={isRtl ? 'محطة فضائية مباشرة' : 'Live Orbital Tracker'}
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
          <MiniStat label={isRtl ? 'الإضاءة' : 'Visibility'} value={satellite.visibility} />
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
          {isRtl ? 'تتبع موقع المحطة الآن' : 'Center on ISS'}
        </Button>
        <p className="text-[10px] text-muted-foreground">
          {isRtl
            ? 'المصدر: WhereTheISS.at — يُحدَّث الموقع والمسار المداري كل 10 ثوانٍ.'
            : 'Source: WhereTheISS.at — live position & orbital ground track update every 10s.'}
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
