import {
  Activity,
  Anchor,
  Globe2,
  Landmark,
  MapPin,
  Orbit,
  Plane,
  PlaneLanding,
  Search,
  Ship,
  X,
  Zap,
} from 'lucide-react';
import {useMemo, useRef, useEffect} from 'react';
import {useI18n} from '@/hooks/useI18n';
import {computeDistanceKm} from '@/lib/geo/qibla';
import {cn} from '@/lib/utils/cn';
import {useAtlasStore} from '@/store/useAtlasStore';
import type {
  AirportFeature,
  CountryCity,
  CountryProfile,
  EarthquakeEvent,
  HeritageSite,
  LiveAircraft,
  LiveVessel,
  PortFeature,
  PowerPlantFeature,
  SatelliteState,
} from '@/types/atlas';

interface UnifiedSearchPaletteProps {
  open: boolean;
  query: string;
  onQueryChange: (q: string) => void;
  onClose: () => void;
  countries: CountryProfile[];
  airports: AirportFeature[];
  ports: PortFeature[];
  cities: CountryCity[];
  aircraft: LiveAircraft[];
  vessels: LiveVessel[];
  satellites: SatelliteState[];
  heritageSites: HeritageSite[];
  powerPlants: PowerPlantFeature[];
  earthquakes: EarthquakeEvent[];
}

interface SearchHit {
  id: string;
  kind:
    | 'country'
    | 'airport'
    | 'port'
    | 'city'
    | 'aircraft'
    | 'vessel'
    | 'satellite'
    | 'heritage'
    | 'powerPlant'
    | 'earthquake';
  title: string;
  subtitle: string;
  meta: string;
  sourceLabel: string;
  flagPng?: string;
  onSelect: () => void;
}

export function UnifiedSearchPalette({
  open,
  query,
  onQueryChange,
  onClose,
  countries,
  airports,
  ports,
  cities,
  aircraft,
  vessels,
  satellites,
  heritageSites,
  powerPlants,
  earthquakes,
}: UnifiedSearchPaletteProps) {
  const {isRtl} = useI18n();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const selectCountry = useAtlasStore((s) => s.selectCountry);
  const selectAirport = useAtlasStore((s) => s.selectAirport);
  const selectPort = useAtlasStore((s) => s.selectPort);
  const selectAircraft = useAtlasStore((s) => s.selectAircraft);
  const selectVessel = useAtlasStore((s) => s.selectVessel);
  const selectSatellite = useAtlasStore((s) => s.selectSatellite);
  const selectHeritage = useAtlasStore((s) => s.selectHeritage);
  const selectPowerPlant = useAtlasStore((s) => s.selectPowerPlant);
  const selectEarthquake = useAtlasStore((s) => s.selectEarthquake);
  const setLayer = useAtlasStore((s) => s.setLayer);
  const requestFlyTo = useAtlasStore((s) => s.requestFlyTo);

  useEffect(() => {
    if (open) {
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open]);

  const hits = useMemo<SearchHit[]>(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const results: SearchHit[] = [];

    // 1. Countries
    for (const c of countries) {
      if (
        c.nameCommon.toLowerCase().includes(q) ||
        c.nameArabic.toLowerCase().includes(q) ||
        c.cca2.toLowerCase() === q ||
        c.cca3.toLowerCase() === q ||
        c.capital.some((cap) => cap.toLowerCase().includes(q))
      ) {
        results.push({
          id: `country-${c.cca3}`,
          kind: 'country',
          title: isRtl ? c.nameArabic : c.nameCommon,
          subtitle: `${c.capital[0] ?? c.region} · ${c.cca2}/${c.cca3}`,
          meta: isRtl ? 'دولة' : 'Country',
          sourceLabel: 'mledoze · Wikidata · WB',
          flagPng: c.flagPng,
          onSelect: () => {
            selectCountry(c.ccn3 || c.cca3, 'info', c.nameCommon);
            requestFlyTo(c.latlng[1], c.latlng[0], 4.6);
          },
        });
      }
      if (results.length >= 6) break;
    }

    // 2. Airports (with nearby live flights count powered by Turf.js!)
    let airportHits = 0;
    for (const ap of airports) {
      if (
        ap.name.toLowerCase().includes(q) ||
        (ap.iata?.toLowerCase().includes(q) ?? false) ||
        (ap.icao?.toLowerCase().includes(q) ?? false)
      ) {
        const nearbyFlights = aircraft.filter(
          (ac) => computeDistanceKm(ap.lat, ap.lon, ac.lat, ac.lon) <= 180,
        ).length;
        results.push({
          id: `airport-${ap.id}`,
          kind: 'airport',
          title: `${ap.name}${ap.iata ? ` (${ap.iata})` : ''}`,
          subtitle: [
            ap.icao ? `ICAO: ${ap.icao}` : null,
            nearbyFlights > 0
              ? isRtl
                ? `${nearbyFlights} رحلة حية قريبة`
                : `${nearbyFlights} nearby live flights`
              : `${ap.lat.toFixed(2)}, ${ap.lon.toFixed(2)}`,
          ]
            .filter(Boolean)
            .join(' · '),
          meta: isRtl ? 'مطار' : 'Airport',
          sourceLabel: 'Natural Earth · adsb.fi',
          onSelect: () => {
            setLayer('airports', true);
            selectAirport(ap);
            requestFlyTo(ap.lon, ap.lat, 8.2);
          },
        });
        airportHits += 1;
        if (airportHits >= 5) break;
      }
    }

    // 3. Live Aircraft
    let acHits = 0;
    for (const ac of aircraft) {
      if (
        ac.callsign.toLowerCase().includes(q) ||
        ac.hex.toLowerCase().includes(q) ||
        (ac.registration?.toLowerCase().includes(q) ?? false) ||
        (ac.aircraftType?.toLowerCase().includes(q) ?? false)
      ) {
        results.push({
          id: `ac-${ac.hex}`,
          kind: 'aircraft',
          title: ac.callsign,
          subtitle: `${ac.aircraftType ?? ac.hex.toUpperCase()}${ac.altitudeFt ? ` · ${ac.altitudeFt} ft` : ''}`,
          meta: isRtl ? 'طائرة حية' : 'Flight',
          sourceLabel: `${ac.source} · adsbdb`,
          onSelect: () => {
            setLayer('aircraft', true);
            selectAircraft(ac);
            requestFlyTo(ac.lon, ac.lat, 7.5);
          },
        });
        acHits += 1;
        if (acHits >= 4) break;
      }
    }

    // 4. World Cities (jumps directly to Prayer Times & Qibla!)
    let cityHits = 0;
    for (const city of cities) {
      if (
        city.nameEn.toLowerCase().includes(q) ||
        (city.nameAr?.toLowerCase().includes(q) ?? false)
      ) {
        const host = countries.find((c) => c.cca2 === city.iso2);
        results.push({
          id: `city-${city.id}`,
          kind: 'city',
          title: isRtl && city.nameAr ? `${city.nameAr} (${city.nameEn})` : city.nameEn,
          subtitle: [city.region, host ? (isRtl ? host.nameArabic : host.nameCommon) : city.iso2]
            .filter(Boolean)
            .join(' · '),
          meta: isRtl ? 'مدينة' : 'City',
          sourceLabel: 'Natural Earth · Adhan',
          flagPng: host?.flagPng,
          onSelect: () => {
            if (host?.ccn3) {
              selectCountry(host.ccn3, 'prayer', host.nameCommon);
            }
            requestFlyTo(city.lon, city.lat, 8.2);
          },
        });
        cityHits += 1;
        if (cityHits >= 4) break;
      }
    }

    // 5. Satellites
    let satHits = 0;
    for (const sat of satellites) {
      if (sat.name.toLowerCase().includes(q) || String(sat.id).includes(q)) {
        results.push({
          id: `sat-${sat.id}`,
          kind: 'satellite',
          title: sat.name,
          subtitle: `NORAD ${sat.id} · ${Math.round(sat.altitudeKm)} km`,
          meta: isRtl ? 'قمر صناعي' : 'Satellite',
          sourceLabel: 'TLE API · satellite.js',
          onSelect: () => {
            setLayer('satellites', true);
            selectSatellite(sat);
            requestFlyTo(sat.lon, sat.lat, 3.6);
          },
        });
        satHits += 1;
        if (satHits >= 3) break;
      }
    }

    // 6. Live Vessels
    let shipHits = 0;
    for (const v of vessels) {
      if (
        v.name.toLowerCase().includes(q) ||
        v.mmsi.includes(q) ||
        (v.destination?.toLowerCase().includes(q) ?? false)
      ) {
        results.push({
          id: `vessel-${v.mmsi}`,
          kind: 'vessel',
          title: v.name,
          subtitle: `MMSI ${v.mmsi}${v.destination ? ` → ${v.destination}` : ''}`,
          meta: isRtl ? 'سفينة' : 'Vessel',
          sourceLabel: v.source === 'digitraffic' ? 'Digitraffic AIS' : 'Open Waters AIS',
          onSelect: () => {
            setLayer('ships', true);
            selectVessel(v);
            requestFlyTo(v.lon, v.lat, 8.5);
          },
        });
        shipHits += 1;
        if (shipHits >= 3) break;
      }
    }

    // 7. UNESCO Heritage Sites
    let heritageHits = 0;
    for (const h of heritageSites) {
      if (
        h.nameEn.toLowerCase().includes(q) ||
        (h.nameAr?.toLowerCase().includes(q) ?? false)
      ) {
        results.push({
          id: `heritage-${h.id}`,
          kind: 'heritage',
          title: isRtl && h.nameAr ? h.nameAr : h.nameEn,
          subtitle: `${h.category}${h.dateInscribed ? ` · ${h.dateInscribed}` : ''}`,
          meta: isRtl ? 'تراث عالمي' : 'UNESCO',
          sourceLabel: 'UNESCO WHC',
          onSelect: () => {
            setLayer('heritage', true);
            selectHeritage(h);
            requestFlyTo(h.lon, h.lat, 7.5);
          },
        });
        heritageHits += 1;
        if (heritageHits >= 3) break;
      }
    }

    // 8. Seaports
    let portHits = 0;
    for (const p of ports) {
      if (p.name.toLowerCase().includes(q)) {
        results.push({
          id: `port-${p.id}`,
          kind: 'port',
          title: p.name,
          subtitle: `${p.lat.toFixed(2)}, ${p.lon.toFixed(2)}`,
          meta: isRtl ? 'ميناء' : 'Port',
          sourceLabel: 'Natural Earth',
          onSelect: () => {
            setLayer('ports', true);
            selectPort(p);
            requestFlyTo(p.lon, p.lat, 8.5);
          },
        });
        portHits += 1;
        if (portHits >= 3) break;
      }
    }

    // 9. Power Plants
    let plantHits = 0;
    for (const pl of powerPlants) {
      if (pl.name.toLowerCase().includes(q) || pl.primaryFuel.toLowerCase().includes(q)) {
        results.push({
          id: `plant-${pl.id}`,
          kind: 'powerPlant',
          title: pl.name,
          subtitle: `${pl.countryName} · ${Math.round(pl.capacityMw)} MW (${pl.primaryFuel})`,
          meta: isRtl ? 'محطة طاقة' : 'Power Plant',
          sourceLabel: 'WRI GPPD',
          onSelect: () => {
            setLayer('powerPlants', true);
            selectPowerPlant(pl);
            requestFlyTo(pl.lon, pl.lat, 7.5);
          },
        });
        plantHits += 1;
        if (plantHits >= 2) break;
      }
    }

    // 10. Earthquakes
    let eqHits = 0;
    for (const eq of earthquakes) {
      if (eq.place.toLowerCase().includes(q)) {
        results.push({
          id: `eq-${eq.id}`,
          kind: 'earthquake',
          title: `M${eq.magnitude.toFixed(1)} · ${eq.place}`,
          subtitle: new Date(eq.time).toLocaleString(isRtl ? 'ar-EG' : 'en-US'),
          meta: isRtl ? 'زلزال' : 'Quake',
          sourceLabel: 'USGS',
          onSelect: () => {
            setLayer('earthquakes', true);
            selectEarthquake(eq);
            requestFlyTo(eq.lon, eq.lat, 6.5);
          },
        });
        eqHits += 1;
        if (eqHits >= 2) break;
      }
    }

    return results.slice(0, 20);
  }, [
    aircraft,
    airports,
    cities,
    countries,
    earthquakes,
    heritageSites,
    isRtl,
    ports,
    powerPlants,
    query,
    requestFlyTo,
    satellites,
    selectAircraft,
    selectAirport,
    selectCountry,
    selectEarthquake,
    selectHeritage,
    selectPort,
    selectPowerPlant,
    selectSatellite,
    selectVessel,
    setLayer,
    vessels,
  ]);

  if (!open) return null;

  const renderIcon = (kind: SearchHit['kind']) => {
    switch (kind) {
      case 'country':
        return <Globe2 className="h-3.5 w-3.5 text-primary" />;
      case 'airport':
        return <PlaneLanding className="h-3.5 w-3.5 text-sky-400" />;
      case 'aircraft':
        return <Plane className="h-3.5 w-3.5 text-amber-400" />;
      case 'city':
        return <MapPin className="h-3.5 w-3.5 text-emerald-400" />;
      case 'satellite':
        return <Orbit className="h-3.5 w-3.5 text-cyan-300" />;
      case 'vessel':
        return <Ship className="h-3.5 w-3.5 text-emerald-400" />;
      case 'heritage':
        return <Landmark className="h-3.5 w-3.5 text-amber-300" />;
      case 'port':
        return <Anchor className="h-3.5 w-3.5 text-teal-400" />;
      case 'powerPlant':
        return <Zap className="h-3.5 w-3.5 text-yellow-400" />;
      case 'earthquake':
        return <Activity className="h-3.5 w-3.5 text-rose-400" />;
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/55 px-3 pt-16 backdrop-blur-sm sm:pt-20"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={isRtl ? 'البحث الموحد' : 'Unified search'}
        className="flex w-full max-w-xl flex-col overflow-hidden rounded-xl border border-border bg-card/98 text-card-foreground shadow-2xl"
      >
        <div className="flex items-center gap-2.5 border-b border-border px-4 py-3">
          <Search className="h-4 w-4 shrink-0 text-primary" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder={
              isRtl
                ? 'ابحث عن دولة، مطار (DXB)، مدينة، طائرة، سفينة، قمر صناعي، موقع تراث…'
                : 'Search countries, airports (DXB), cities, flights, vessels, satellites, heritage…'
            }
            className="w-full bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label={isRtl ? 'إغلاق' : 'Close'}
            className="rounded-md p-1 text-muted-foreground hover:bg-accent hover:text-foreground cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="saqr-scroll max-h-[60vh] overflow-y-auto p-2">
          {query.trim().length === 0 ? (
            <div className="space-y-3 p-4 text-center">
              <p className="text-xs font-medium text-foreground">
                {isRtl ? 'بحث موحّد عبر كل كيانات الخريطة' : 'Unified Search Across All Entities'}
              </p>
              <div className="flex flex-wrap justify-center gap-1.5">
                {(isRtl
                  ? ['سوريا', 'حلب', 'DXB', 'ISS', 'روسيا', 'تدمر', 'Cairo']
                  : ['Syria', 'Aleppo', 'DXB', 'ISS', 'Russia', 'Palmyra', 'Cairo']
                ).map((sample) => (
                  <button
                    key={sample}
                    type="button"
                    onClick={() => onQueryChange(sample)}
                    className="rounded-md border border-border bg-background/60 px-2.5 py-1 text-[11px] font-medium text-muted-foreground transition-colors hover:border-primary/60 hover:text-foreground cursor-pointer"
                  >
                    {sample}
                  </button>
                ))}
              </div>
              <p className="text-[10.5px] text-muted-foreground">
                {isRtl
                  ? 'يتم البحث الفوري في الدول والمطارات والمدن والطائرات والسفن والأقمار والتراث والموانئ والزلازل.'
                  : 'Searches loaded countries, airports, cities, live flights, vessels, satellites, UNESCO sites, ports & quakes.'}
              </p>
            </div>
          ) : hits.length === 0 ? (
            <p className="py-10 text-center text-xs text-muted-foreground">
              {isRtl ? 'لا توجد نتائج مطابقة.' : 'No matching entities found.'}
            </p>
          ) : (
            <ul className="space-y-1">
              {hits.map((hit) => (
                <li key={hit.id}>
                  <button
                    type="button"
                    onClick={() => {
                      hit.onSelect();
                      onClose();
                    }}
                    className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-start transition-colors hover:bg-accent cursor-pointer"
                  >
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-border bg-background/70">
                      {hit.flagPng ? (
                        <img
                          src={hit.flagPng}
                          alt=""
                          referrerPolicy="no-referrer"
                          className="h-4 w-6 rounded-[2px] border border-border object-cover"
                        />
                      ) : (
                        renderIcon(hit.kind)
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-foreground">{hit.title}</p>
                      <p className="truncate text-[10.5px] text-muted-foreground">{hit.subtitle}</p>
                    </div>
                    <div className="hidden shrink-0 text-end sm:block">
                      <span
                        className={cn(
                          'inline-block rounded border border-border bg-background/60 px-1.5 py-0.5 text-[9.5px] font-medium text-foreground/90',
                        )}
                      >
                        {hit.meta}
                      </span>
                      <p className="mt-0.5 font-mono text-[9px] text-muted-foreground/80">
                        {hit.sourceLabel}
                      </p>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-border bg-muted/30 px-4 py-2 text-[10px] text-muted-foreground">
          <span>
            {hits.length > 0
              ? isRtl
                ? `${hits.length} نتيجة`
                : `${hits.length} results`
              : isRtl
                ? 'Esc للإغلاق'
                : 'Press Esc to close'}
          </span>
          <span className="font-mono" dir="ltr">
            SAQR صقر · Unified Index
          </span>
        </div>
      </div>
    </div>
  );
}
