import {
  Database,
  Filter,
  Layers,
  Plane,
  RotateCcw,
  Scale,
  Search,
  Settings,
  Ship,
  X,
} from 'lucide-react';
import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {BrandMark} from '@/components/layout/BrandMark';
import {APP_CONFIG} from '@/config/app.config';
import {AtlasAudioPlayer} from '@/features/atlas/AtlasAudioPlayer';
import {AtlasInspectorDrawer} from '@/features/atlas/AtlasInspectorDrawer';
import {AtlasMapCanvas} from '@/features/atlas/AtlasMapCanvas';
import {AtlasSidePanel} from '@/features/atlas/AtlasSidePanel';
import {CountryCompareModal} from '@/features/atlas/CountryCompareModal';
import {
  useAircraftEnrichmentQuery,
  useCountriesQuery,
  useCountryCamerasQuery,
  useCountryRadioQuery,
  useDigitrafficVesselsQuery,
  useDisastersQuery,
  useEarthquakesQuery,
  useIssQuery,
  useLiveAircraftQuery,
  useMajorAirportsQuery,
  useMajorPortsQuery,
  useMajorPowerPlantsQuery,
  useSubmarineCablesQuery,
} from '@/hooks/useAtlasData';
import {useDocumentTitle} from '@/hooks/useDocumentTitle';
import {useI18n} from '@/hooks/useI18n';
import {ATLAS_STRINGS} from '@/i18n/atlas-strings';
import {cn} from '@/lib/utils/cn';
import {openVesselStream} from '@/services/adapters/vessels.service';
import {useAtlasStore} from '@/store/useAtlasStore';
import type {LiveVessel, StreamConnectionState} from '@/types/atlas';

export function AtlasPage() {
  const {language, isRtl} = useI18n();
  const s = ATLAS_STRINGS[language];
  useDocumentTitle('Atlas');

  const layers = useAtlasStore((state) => state.layers);
  const toggleLayer = useAtlasStore((state) => state.toggleLayer);
  const activePanel = useAtlasStore((state) => state.activePanel);
  const togglePanel = useAtlasStore((state) => state.togglePanel);
  const selectedCountryCcn3 = useAtlasStore((state) => state.selectedCountryCcn3);
  const selectedAircraft = useAtlasStore((state) => state.selectedAircraft);
  const selectedVessel = useAtlasStore((state) => state.selectedVessel);
  const selectCountry = useAtlasStore((state) => state.selectCountry);
  const openCompare = useAtlasStore((state) => state.openCompare);
  const clearSelection = useAtlasStore((state) => state.clearSelection);
  const requestFlyTo = useAtlasStore((state) => state.requestFlyTo);
  const hasInspectorSelection = useAtlasStore((state) =>
    Boolean(
      state.selectedCountryCcn3 ||
        state.selectedAircraft ||
        state.selectedVessel ||
        state.selectedEarthquake ||
        state.selectedDisaster ||
        state.selectedAirport ||
        state.selectedPort ||
        state.selectedPowerPlant ||
        state.selectedCable ||
        state.selectedSatellite,
    ),
  );

  const [mapView, setMapView] = useState<{
    lat: number;
    lon: number;
    zoom: number;
    bbox: [number, number, number, number];
  }>({
    lat: APP_CONFIG.defaultMapView.latitude,
    lon: APP_CONFIG.defaultMapView.longitude,
    zoom: APP_CONFIG.defaultMapView.zoom,
    bbox: [55.0, 15.0, 64.0, 29.0],
  });

  const [aircraftRefreshNonce, setAircraftRefreshNonce] = useState(0);
  const [vesselRefreshNonce, setVesselRefreshNonce] = useState(0);

  // Compact corner search bar state (never obstructs map center)
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchText, setSearchText] = useState('');
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  // Live AIS Vessel WebSocket state
  const [vesselStatus, setVesselStatus] = useState<StreamConnectionState>('idle');
  const [vesselStatusNote, setVesselStatusNote] = useState<string | undefined>(undefined);
  const [wsVessels, setWsVessels] = useState<LiveVessel[]>([]);
  const vesselMapRef = useRef(new Map<string, LiveVessel>());

  const countriesQuery = useCountriesQuery();
  const selectedCountry = selectedCountryCcn3
    ? (countriesQuery.byCcn3.get(selectedCountryCcn3) ?? null)
    : null;

  // Radio stations and public cameras are strictly scoped to the currently selected country
  const selectedCountryRadioQuery = useCountryRadioQuery(selectedCountry?.cca2 ?? null);
  const selectedCountryCamerasQuery = useCountryCamerasQuery(selectedCountry?.cca2 ?? null);

  const aircraftQuery = useLiveAircraftQuery(
    layers.aircraft,
    {lat: mapView.lat, lon: mapView.lon},
    aircraftRefreshNonce,
  );

  // Digitraffic open CC BY 4.0 live Baltic AIS vessels (CORS *, ~320 ships with rich metadata)
  const digitrafficQuery = useDigitrafficVesselsQuery(layers.ships, vesselRefreshNonce);

  // Lazy open-source overlay feeds (fetched ONLY when toggled ON)
  const earthquakesQuery = useEarthquakesQuery(layers.earthquakes);
  const disastersQuery = useDisastersQuery(layers.disasters);
  const issQuery = useIssQuery(layers.satellites);
  const airportsQuery = useMajorAirportsQuery(layers.airports);
  const portsQuery = useMajorPortsQuery(layers.ports);
  const cablesQuery = useSubmarineCablesQuery(layers.cables);
  const powerPlantsQuery = useMajorPowerPlantsQuery(layers.powerPlants);

  // Merge Digitraffic REST + Open Waters WebSocket vessels cleanly by MMSI
  const mergedVessels = useMemo(() => {
    if (!layers.ships) return [];
    const byMmsi = new Map<string, LiveVessel>();
    for (const v of digitrafficQuery.data ?? []) {
      byMmsi.set(v.mmsi, v);
    }
    for (const v of wsVessels) {
      const existing = byMmsi.get(v.mmsi);
      if (!existing) {
        byMmsi.set(v.mmsi, v);
      } else {
        const newer = v.updatedAt >= existing.updatedAt ? v : existing;
        const older = newer === v ? existing : v;
        byMmsi.set(v.mmsi, {
          ...older,
          ...newer,
          name: newer.name.startsWith('MMSI ') && !older.name.startsWith('MMSI ')
            ? older.name
            : newer.name,
          destination: newer.destination ?? older.destination,
          eta: newer.eta ?? older.eta,
          imo: newer.imo ?? older.imo,
          callSign: newer.callSign ?? older.callSign,
          shipTypeCode: newer.shipTypeCode ?? older.shipTypeCode,
          draughtM: newer.draughtM ?? older.draughtM,
          lengthM: newer.lengthM ?? older.lengthM,
          beamM: newer.beamM ?? older.beamM,
        });
      }
    }
    return Array.from(byMmsi.values());
  }, [digitrafficQuery.data, layers.ships, wsVessels]);

  // Keep the currently inspected aircraft & vessel continuously updated from live feeds
  const liveSelectedAircraft = useMemo(() => {
    if (!selectedAircraft) return null;
    const latest = (aircraftQuery.data ?? []).find((ac) => ac.hex === selectedAircraft.hex);
    return latest ?? selectedAircraft;
  }, [aircraftQuery.data, selectedAircraft]);

  const liveSelectedVessel = useMemo(() => {
    if (!selectedVessel) return null;
    const latest = mergedVessels.find((v) => v.mmsi === selectedVessel.mmsi);
    return latest ?? selectedVessel;
  }, [mergedVessels, selectedVessel]);

  // Fetch route (origin/destination), airline, model & photo once for selected aircraft
  const aircraftEnrichmentQuery = useAircraftEnrichmentQuery(liveSelectedAircraft);

  // Keyboard shortcuts: Ctrl/Cmd+K opens search, Escape closes search or selection
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setSearchOpen(true);
        requestAnimationFrame(() => searchInputRef.current?.focus());
        return;
      }
      if (event.key === 'Escape') {
        if (searchOpen) {
          setSearchOpen(false);
          setSearchText('');
          searchInputRef.current?.blur();
        } else if (hasInspectorSelection) {
          clearSelection();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [clearSelection, hasInspectorSelection, searchOpen]);

  useEffect(() => {
    if (searchOpen) {
      requestAnimationFrame(() => searchInputRef.current?.focus());
    }
  }, [searchOpen]);

  // Bucketed viewport center so panning re-subscribes Open Waters WS cleanly without jitter
  const wsLatBucket = Math.round(mapView.lat * 2) / 2;
  const wsLonBucket = Math.round(mapView.lon * 2) / 2;

  // Open live WebSocket stream strictly when user enables the Ships layer (debounced on pan)
  useEffect(() => {
    if (!layers.ships) {
      vesselMapRef.current.clear();
      setWsVessels([]);
      setVesselStatus('idle');
      setVesselStatusNote(undefined);
      return;
    }

    let closeFn: (() => void) | null = null;
    const timer = globalThis.setTimeout(() => {
      closeFn = openVesselStream(mapView.bbox, {
        onStatus: (status, message) => {
          setVesselStatus(status);
          setVesselStatusNote(message);
        },
        onVessel: (vessel) => {
          const prev = vesselMapRef.current.get(vessel.mmsi);
          const merged: LiveVessel = prev
            ? {
                ...prev,
                ...vessel,
                name:
                  vessel.name.startsWith('MMSI ') && !prev.name.startsWith('MMSI ')
                    ? prev.name
                    : vessel.name,
                destination: vessel.destination ?? prev.destination,
                eta: vessel.eta ?? prev.eta,
                imo: vessel.imo ?? prev.imo,
                callSign: vessel.callSign ?? prev.callSign,
                shipTypeCode: vessel.shipTypeCode ?? prev.shipTypeCode,
                draughtM: vessel.draughtM ?? prev.draughtM,
                lengthM: vessel.lengthM ?? prev.lengthM,
                beamM: vessel.beamM ?? prev.beamM,
              }
            : vessel;
          vesselMapRef.current.set(vessel.mmsi, merged);
          if (vesselMapRef.current.size > 300) {
            const oldest = vesselMapRef.current.keys().next().value;
            if (oldest) vesselMapRef.current.delete(oldest);
          }
          setWsVessels(Array.from(vesselMapRef.current.values()));
        },
      });
    }, 600);

    return () => {
      globalThis.clearTimeout(timer);
      closeFn?.();
    };
    // Re-subscribe when ships toggled, user refreshes, or viewport center shifts noticeably
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [layers.ships, vesselRefreshNonce, wsLatBucket, wsLonBucket]);

  const handleCenterChange = useCallback(
    (next: {
      lat: number;
      lon: number;
      zoom: number;
      bbox: [number, number, number, number];
    }) => {
      setMapView(next);
    },
    [],
  );

  const searchMatches = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    if (!q) return [];
    return (countriesQuery.data ?? [])
      .filter(
        (c) =>
          c.nameCommon.toLowerCase().includes(q) ||
          c.nameArabic.toLowerCase().includes(q) ||
          c.cca2.toLowerCase() === q ||
          c.cca3.toLowerCase() === q ||
          c.capital.some((cap) => cap.toLowerCase().includes(q)),
      )
      .slice(0, 8);
  }, [countriesQuery.data, searchText]);

  const handleResetView = () => {
    requestFlyTo(
      APP_CONFIG.defaultMapView.longitude,
      APP_CONFIG.defaultMapView.latitude,
      APP_CONFIG.defaultMapView.zoom,
    );
  };

  const aircraftCount = aircraftQuery.data?.length ?? 0;
  const effectiveVesselStatus: StreamConnectionState =
    mergedVessels.length > 0 ? 'connected' : vesselStatus;

  return (
    <div className="relative h-dvh w-full overflow-hidden bg-background text-foreground">
      {/* Full-screen Interactive World Map */}
      <AtlasMapCanvas
        countries={countriesQuery.data ?? []}
        radioStations={selectedCountry ? (selectedCountryRadioQuery.data ?? []) : []}
        cameras={selectedCountry ? (selectedCountryCamerasQuery.data ?? []) : []}
        aircraft={layers.aircraft ? (aircraftQuery.data ?? []) : []}
        vessels={mergedVessels}
        earthquakes={layers.earthquakes ? (earthquakesQuery.data ?? []) : []}
        disasters={layers.disasters ? (disastersQuery.data ?? []) : []}
        airports={layers.airports ? (airportsQuery.data ?? []) : []}
        ports={layers.ports ? (portsQuery.data ?? []) : []}
        cablesGeoJson={layers.cables ? (cablesQuery.data ?? null) : null}
        powerPlants={layers.powerPlants ? (powerPlantsQuery.data ?? []) : []}
        satellite={layers.satellites ? (issQuery.data ?? null) : null}
        selectedAircraft={liveSelectedAircraft}
        selectedVessel={liveSelectedVessel}
        aircraftRoute={aircraftEnrichmentQuery.data ?? null}
        onCenterChange={handleCenterChange}
      />

      {/* Minimal Floating Top-Start Corner Chrome (leaves map center completely unobstructed) */}
      <header className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start justify-start p-3 sm:p-4">
        <div className="pointer-events-auto relative flex items-center gap-2">
          {/* Brand Pill */}
          <div className="flex h-10 shrink-0 items-center gap-2.5 rounded-lg border border-border/90 bg-card/88 px-3.5 shadow-sm backdrop-blur-xl">
            <BrandMark />
            <span className="font-display text-sm font-semibold tracking-tight text-foreground whitespace-nowrap">
              {APP_CONFIG.name}
            </span>
          </div>

          {/* Expandable Corner Search Control */}
          <div className="relative">
            {!searchOpen ? (
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                aria-label={s.searchPlaceholder}
                title={`${s.searchPlaceholder} (Ctrl+K)`}
                className="flex h-10 items-center gap-2 rounded-lg border border-border/90 bg-card/88 px-3 text-xs text-muted-foreground shadow-sm backdrop-blur-xl transition-colors hover:border-primary/60 hover:text-foreground cursor-pointer"
              >
                <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">{isRtl ? 'بحث…' : 'Search…'}</span>
                <kbd
                  dir="ltr"
                  className="hidden rounded border border-border bg-muted/70 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground lg:inline"
                >
                  ⌘K
                </kbd>
              </button>
            ) : (
              <div className="flex h-10 w-[min(calc(100vw-11rem),280px)] items-center gap-2 rounded-lg border border-primary/70 bg-card/95 px-3 shadow-md backdrop-blur-xl sm:w-72">
                <Search className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                <input
                  ref={searchInputRef}
                  value={searchText}
                  onBlur={() => {
                    setTimeout(() => {
                      if (!searchText.trim()) {
                        setSearchOpen(false);
                      }
                    }, 160);
                  }}
                  onChange={(e) => setSearchText(e.target.value)}
                  placeholder={s.searchPlaceholder}
                  aria-label={s.searchPlaceholder}
                  className="w-full bg-transparent text-xs text-foreground placeholder:text-muted-foreground focus:outline-none sm:text-sm"
                />
                <button
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    setSearchText('');
                    setSearchOpen(false);
                  }}
                  aria-label={s.closePanel}
                  className="rounded p-0.5 text-muted-foreground hover:bg-accent hover:text-foreground cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            {searchOpen && searchText.trim().length > 0 && (
              <div className="absolute start-0 top-11 z-30 w-[min(calc(100vw-2rem),320px)] overflow-hidden rounded-lg border border-border bg-popover/98 shadow-xl backdrop-blur-xl">
                {searchMatches.length === 0 ? (
                  <p className="px-3.5 py-3 text-xs text-muted-foreground">{s.searchNoResults}</p>
                ) : (
                  <ul className="max-h-72 divide-y divide-border overflow-y-auto">
                    {searchMatches.map((country) => (
                      <li key={country.cca3}>
                        <button
                          type="button"
                          onMouseDown={(e) => {
                            e.preventDefault();
                            if (country.ccn3) {
                              selectCountry(country.ccn3, 'info');
                              requestFlyTo(country.latlng[1], country.latlng[0], 4.6);
                            }
                            setSearchText('');
                            setSearchOpen(false);
                          }}
                          className="flex w-full items-center gap-2.5 px-3.5 py-2.5 text-start text-xs transition-colors hover:bg-accent cursor-pointer"
                        >
                          {country.flagPng && (
                            <img
                              src={country.flagPng}
                              alt=""
                              referrerPolicy="no-referrer"
                              className="h-3.5 w-5 shrink-0 rounded-[2px] border border-border object-cover"
                            />
                          )}
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-medium text-foreground">
                              {isRtl ? country.nameArabic : country.nameCommon}
                            </p>
                            {country.capital[0] && (
                              <p className="truncate text-[10px] text-muted-foreground">
                                {country.capital[0]}
                              </p>
                            )}
                          </div>
                          <span className="ms-auto font-mono text-[10px] text-muted-foreground">
                            {country.cca2}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Floating Side Control Panel & Country Inspector */}
      <div className="pointer-events-none absolute inset-x-0 top-16 bottom-20 z-20 flex items-start justify-between gap-3 px-3 sm:px-4">
        <div className={cn(hasInspectorSelection && 'hidden md:block')}>
          <AtlasSidePanel
            countries={countriesQuery.data ?? []}
            selectedCountryRadioCount={selectedCountryRadioQuery.data?.length ?? 0}
            selectedCountryCameraCount={selectedCountryCamerasQuery.data?.length ?? 0}
            aircraftCount={aircraftCount}
            aircraftLoading={aircraftQuery.isFetching}
            aircraftError={aircraftQuery.isError}
            aircraftUpdatedAt={aircraftQuery.dataUpdatedAt}
            vesselCount={mergedVessels.length}
            vesselStatus={effectiveVesselStatus}
            vesselStatusNote={vesselStatusNote}
            vesselUpdatedAt={digitrafficQuery.dataUpdatedAt}
            earthquakesCount={earthquakesQuery.data?.length ?? 0}
            earthquakesLoading={earthquakesQuery.isFetching}
            disastersCount={disastersQuery.data?.length ?? 0}
            disastersLoading={disastersQuery.isFetching}
            issActive={Boolean(issQuery.data)}
            issLoading={issQuery.isFetching && !issQuery.data}
            cablesCount={cablesQuery.data?.features.length ?? 0}
            cablesLoading={cablesQuery.isFetching}
            powerPlantsCount={powerPlantsQuery.data?.length ?? 0}
            powerPlantsLoading={powerPlantsQuery.isFetching}
            airportsCount={airportsQuery.data?.length ?? 0}
            airportsLoading={airportsQuery.isFetching}
            portsCount={portsQuery.data?.length ?? 0}
            portsLoading={portsQuery.isFetching}
            onRefreshAircraft={() => setAircraftRefreshNonce(Date.now())}
            onRefreshShips={() => {
              vesselMapRef.current.clear();
              setWsVessels([]);
              setVesselRefreshNonce((n) => n + 1);
            }}
          />
        </div>

        <div className="ms-auto">
          <AtlasInspectorDrawer
            countriesByCcn3={countriesQuery.byCcn3}
            countriesByCca3={countriesQuery.byCca3}
            countriesLoading={countriesQuery.isLoading}
            countriesError={countriesQuery.isError}
            onRetryCountries={() => countriesQuery.refetch()}
            selectedAircraft={liveSelectedAircraft}
            selectedVessel={liveSelectedVessel}
            aircraftEnrichment={aircraftEnrichmentQuery.data ?? null}
            aircraftEnrichmentLoading={aircraftEnrichmentQuery.isFetching}
          />
        </div>
      </div>

      {/* Floating Bottom Mini Radio Player + Quiet Hint + Toolbar Dock */}
      <div className="pointer-events-none absolute inset-x-0 bottom-3 z-30 flex flex-col items-center gap-2 px-3">
        <AtlasAudioPlayer />

        {!hasInspectorSelection && activePanel === 'none' && (
          <p className="hidden rounded-md border border-border/70 bg-card/75 px-3 py-1 text-[11px] text-muted-foreground backdrop-blur-md sm:block">
            {s.clickCountryHint}
          </p>
        )}

        <nav
          aria-label="Map tools dock"
          className="pointer-events-auto flex max-w-full items-center gap-0.5 overflow-x-auto rounded-xl border border-border/90 bg-card/90 p-1 shadow-lg backdrop-blur-xl"
        >
          <DockButton
            active={activePanel === 'layers'}
            onClick={() => togglePanel('layers')}
            icon={<Layers className="h-4 w-4" />}
            label={s.dock.layers}
          />
          <DockButton
            active={activePanel === 'filters'}
            onClick={() => togglePanel('filters')}
            icon={<Filter className="h-4 w-4" />}
            label={s.dock.filters}
          />
          <div className="mx-1 h-5 w-px shrink-0 bg-border" aria-hidden="true" />
          <DockButton
            active={layers.aircraft}
            accentClassName="text-amber-400"
            count={layers.aircraft && aircraftCount > 0 ? aircraftCount : undefined}
            onClick={() => {
              const turningOn = !layers.aircraft;
              toggleLayer('aircraft');
              if (turningOn && mapView.zoom < 3.2) {
                requestFlyTo(10.0, 48.5, 4.8);
              }
            }}
            icon={<Plane className="h-4 w-4" />}
            label={s.dock.aircraft}
          />
          <DockButton
            active={layers.ships}
            accentClassName="text-emerald-400"
            count={layers.ships && mergedVessels.length > 0 ? mergedVessels.length : undefined}
            onClick={() => {
              const turningOn = !layers.ships;
              toggleLayer('ships');
              if (turningOn && mapView.zoom < 3.5) {
                requestFlyTo(22.8, 59.8, 5.6);
              }
            }}
            icon={<Ship className="h-4 w-4" />}
            label={s.dock.ships}
          />
          <div className="mx-1 h-5 w-px shrink-0 bg-border" aria-hidden="true" />
          <DockButton
            active={false}
            onClick={() => openCompare(selectedCountry?.cca2 ?? undefined)}
            icon={<Scale className="h-4 w-4" />}
            label={s.dock.compare}
          />
          <DockButton
            active={activePanel === 'sources'}
            onClick={() => togglePanel('sources')}
            icon={<Database className="h-4 w-4" />}
            label={s.dock.sources}
          />
          <DockButton
            active={activePanel === 'settings'}
            onClick={() => togglePanel('settings')}
            icon={<Settings className="h-4 w-4" />}
            label={s.dock.settings}
          />
          <button
            type="button"
            onClick={handleResetView}
            title={s.resetView}
            aria-label={s.resetView}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </nav>
      </div>

      {/* Side-by-Side ECharts Country Comparison Modal */}
      <CountryCompareModal countries={countriesQuery.data ?? []} />
    </div>
  );
}

function DockButton({
  active,
  onClick,
  icon,
  label,
  accentClassName,
  count,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
  accentClassName?: string;
  count?: number;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        'flex h-9 shrink-0 items-center gap-1.5 rounded-lg px-3 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer',
        active
          ? 'bg-accent text-foreground'
          : 'text-muted-foreground hover:bg-accent/60 hover:text-foreground',
      )}
    >
      <span className={cn(active && (accentClassName ?? 'text-primary'))}>{icon}</span>
      <span className="hidden sm:inline">{label}</span>
      {typeof count === 'number' && (
        <span
          dir="ltr"
          className={cn(
            'rounded bg-background/70 px-1.5 py-0.5 font-mono text-[10px] tabular-nums',
            accentClassName ?? 'text-primary',
          )}
        >
          {count}
        </span>
      )}
    </button>
  );
}
