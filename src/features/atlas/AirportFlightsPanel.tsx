import bearing from '@turf/bearing';
import distance from '@turf/distance';
import {ArrowDownRight, ArrowUpRight, Loader2, Plane, RefreshCw} from 'lucide-react';
import {useMemo, useState} from 'react';
import {useLiveAircraftQuery} from '@/hooks/useAtlasData';
import {normalizeBearing} from '@/lib/geo/measure';
import {cn} from '@/lib/utils/cn';
import {useAtlasStore} from '@/store/useAtlasStore';
import type {AirportFeature, LiveAircraft} from '@/types/atlas';
import type {LanguageMode} from '@/types/preferences';

type FlightPhase = 'departing' | 'arriving' | 'nearby';

interface ClassifiedFlight {
  aircraft: LiveAircraft;
  distanceKm: number;
  phase: FlightPhase;
}

function angleDiff(a: number, b: number): number {
  const diff = Math.abs(normalizeBearing(a) - normalizeBearing(b));
  return diff > 180 ? 360 - diff : diff;
}

function classifyAirportFlights(
  airport: AirportFeature,
  aircraftList: LiveAircraft[],
): ClassifiedFlight[] {
  const airportPt = {type: 'Point' as const, coordinates: [airport.lon, airport.lat]};
  const out: ClassifiedFlight[] = [];

  for (const ac of aircraftList) {
    const acPt = {type: 'Point' as const, coordinates: [ac.lon, ac.lat]};
    const distKm = distance(airportPt, acPt, {units: 'kilometers'});
    if (distKm > 150) continue;

    const bearingToAirport = normalizeBearing(bearing(acPt, airportPt));
    const headingDiffToAirport = angleDiff(ac.trackDeg, bearingToAirport);
    const vrate = ac.verticalRateFpm ?? 0;
    const alt = ac.altitudeFt ?? 0;

    let phase: FlightPhase = 'nearby';
    if (alt < 20_000 && vrate > 250) {
      phase = 'departing';
    } else if (alt < 20_000 && vrate < -250) {
      phase = 'arriving';
    } else if (alt < 12_000 && distKm < 90) {
      phase = headingDiffToAirport < 65 ? 'arriving' : headingDiffToAirport > 115 ? 'departing' : 'nearby';
    }

    out.push({aircraft: ac, distanceKm: distKm, phase});
  }

  return out.sort((a, b) => a.distanceKm - b.distanceKm);
}

export function AirportFlightsPanel({
  airport,
  language,
}: {
  airport: AirportFeature;
  language: LanguageMode;
}) {
  const isRtl = language === 'ar';
  const selectAircraft = useAtlasStore((s) => s.selectAircraft);
  const requestFlyTo = useAtlasStore((s) => s.requestFlyTo);
  const [refreshNonce, setRefreshNonce] = useState(0);
  const [tab, setTab] = useState<'all' | 'departing' | 'arriving'>('all');

  const query = useLiveAircraftQuery(
    true,
    {
      lat: airport.lat,
      lon: airport.lon,
      zoom: 8.5,
      bbox: [airport.lat - 1.35, airport.lon - 1.65, airport.lat + 1.35, airport.lon + 1.65],
    },
    refreshNonce,
  );

  const classified = useMemo(
    () => classifyAirportFlights(airport, query.data ?? []),
    [airport, query.data],
  );

  const departingCount = useMemo(
    () => classified.filter((f) => f.phase === 'departing').length,
    [classified],
  );
  const arrivingCount = useMemo(
    () => classified.filter((f) => f.phase === 'arriving').length,
    [classified],
  );

  const visible = useMemo(() => {
    if (tab === 'all') return classified.slice(0, 18);
    return classified.filter((f) => f.phase === tab).slice(0, 18);
  }, [classified, tab]);

  return (
    <section className="space-y-2 border-t border-border/70 pt-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-[11px] font-semibold text-foreground">
          <Plane className="h-3.5 w-3.5 text-amber-400" />
          <span>{isRtl ? 'لوحة الطائرات القريبة' : 'Nearby Live Flights'}</span>
          <span dir="ltr" className="font-mono text-[10px] font-normal text-muted-foreground">
            ({classified.length})
          </span>
        </div>
        <button
          type="button"
          onClick={() => setRefreshNonce(Date.now())}
          disabled={query.isFetching}
          title={isRtl ? 'تحديث الرحلات' : 'Refresh flights'}
          className="inline-flex items-center gap-1 rounded border border-border px-1.5 py-0.5 text-[10px] text-muted-foreground transition-colors hover:text-foreground cursor-pointer disabled:opacity-50"
        >
          <RefreshCw className={cn('h-2.5 w-2.5', query.isFetching && 'animate-spin')} />
          {isRtl ? 'تحديث' : 'Refresh'}
        </button>
      </div>

      {/* Phase filter tabs */}
      <div className="grid grid-cols-3 gap-1 rounded-md border border-border bg-muted/40 p-0.5 text-[10.5px]">
        {(
          [
            {id: 'all', label: isRtl ? `الكل (${classified.length})` : `All (${classified.length})`},
            {
              id: 'departing',
              label: isRtl ? `مغادرة (${departingCount})` : `Dep (${departingCount})`,
            },
            {
              id: 'arriving',
              label: isRtl ? `قادمة (${arrivingCount})` : `Arr (${arrivingCount})`,
            },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={cn(
              'rounded px-1.5 py-1 font-medium transition-colors cursor-pointer whitespace-nowrap',
              tab === item.id
                ? 'bg-card text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      {query.isLoading ? (
        <div className="flex items-center justify-center gap-2 py-4 text-[11px] text-muted-foreground">
          <Loader2 className="h-3.5 w-3.5 animate-spin text-amber-400" />
          <span>{isRtl ? 'جارٍ مسح المجال الجوي…' : 'Scanning airspace…'}</span>
        </div>
      ) : query.isError ? (
        <p className="py-2 text-[11px] text-muted-foreground">
          {isRtl
            ? 'تعذر الوصول لبث الطائرات حالياً حول هذا المطار.'
            : 'Live aircraft feed temporarily unavailable around this airport.'}
        </p>
      ) : visible.length === 0 ? (
        <p className="py-2 text-[11px] text-muted-foreground">
          {isRtl
            ? 'لا توجد طائرات مطابقة ضمن نطاق 150 كم حالياً.'
            : 'No matching aircraft detected within 150 km right now.'}
        </p>
      ) : (
        <ul className="saqr-scroll max-h-56 divide-y divide-border/60 overflow-y-auto rounded-lg border border-border/70 bg-background/40">
          {visible.map(({aircraft, distanceKm, phase}) => (
            <li key={aircraft.hex}>
              <button
                type="button"
                onClick={() => {
                  selectAircraft(aircraft);
                  requestFlyTo(aircraft.lon, aircraft.lat, 8.2);
                }}
                className="flex w-full items-center justify-between gap-2 px-2.5 py-1.5 text-start transition-colors hover:bg-accent/70 cursor-pointer"
              >
                <div className="flex min-w-0 items-center gap-2">
                  <span
                    className={cn(
                      'flex h-5 w-5 shrink-0 items-center justify-center rounded',
                      phase === 'departing'
                        ? 'bg-emerald-500/15 text-emerald-400'
                        : phase === 'arriving'
                          ? 'bg-sky-500/15 text-sky-400'
                          : 'bg-muted text-muted-foreground',
                    )}
                    title={
                      phase === 'departing'
                        ? isRtl
                          ? 'مغادرة'
                          : 'Departing'
                        : phase === 'arriving'
                          ? isRtl
                            ? 'قادمة'
                            : 'Arriving'
                          : isRtl
                            ? 'قريبة'
                            : 'Nearby'
                    }
                  >
                    {phase === 'departing' ? (
                      <ArrowUpRight className="h-3 w-3" />
                    ) : phase === 'arriving' ? (
                      <ArrowDownRight className="h-3 w-3" />
                    ) : (
                      <Plane className="h-3 w-3" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <p dir="ltr" className="truncate font-mono text-[11px] font-semibold text-foreground">
                      {aircraft.callsign || aircraft.hex.toUpperCase()}
                    </p>
                    <p className="truncate text-[10px] text-muted-foreground">
                      {phase === 'departing'
                        ? isRtl
                          ? 'صعود / مغادرة'
                          : 'Departing'
                        : phase === 'arriving'
                          ? isRtl
                            ? 'هبوط / قادمة'
                            : 'Arriving'
                          : isRtl
                            ? 'عبور قريب'
                            : 'Nearby'}
                      {aircraft.aircraftType ? ` · ${aircraft.aircraftType}` : ''}
                    </p>
                  </div>
                </div>

                <div dir="ltr" className="shrink-0 text-end font-mono text-[10px] tabular-nums">
                  <p className="text-foreground">
                    {aircraft.altitudeFt != null ? `${Math.round(aircraft.altitudeFt).toLocaleString()} ft` : '—'}
                  </p>
                  <p className="text-muted-foreground">
                    {Math.round(distanceKm)} km
                    {aircraft.groundSpeedKt != null ? ` · ${Math.round(aircraft.groundSpeedKt)} kt` : ''}
                  </p>
                </div>
              </button>
            </li>
          ))}
        </ul>
      )}
      <p className="text-[9.5px] leading-snug text-muted-foreground/85">
        {isRtl
          ? 'تصنيف المغادرة والوصول محسوب تلقائياً من الارتفاع ومعدل الصعود/الهبوط ضمن نطاق 150 كم (ADS-B حي).'
          : 'Arrivals & departures inferred live from altitude & vertical rate within 150 km (open ADS-B).'}
      </p>
    </section>
  );
}
