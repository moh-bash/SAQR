import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Camera,
  CarFront,
  Clock,
  Crosshair,
  ExternalLink,
  Globe,
  Landmark,
  Minus,
  Navigation,
  Pause,
  Play,
  Plane,
  Radio,
  Scale,
  Search,
  Ship,
  TrendingUp,
  UserCheck,
  X,
} from 'lucide-react';
import {useEffect, useMemo, useState} from 'react';
import {Button} from '@/components/ui/button';
import {Input} from '@/components/ui/input';
import {CameraStreamPlayer} from '@/features/atlas/CameraStreamPlayer';
import {
  CountryNewsTab,
  CountryWeatherCard,
  OverlayEntityInspector,
} from '@/features/atlas/InspectorEntityCards';
import {
  useCountryCamerasQuery,
  useCountryIndicatorsQuery,
  useCountryNewsQuery,
  useCountryRadioQuery,
  useCountryWeatherQuery,
  useCountryWikidataQuery,
} from '@/hooks/useAtlasData';
import {CAMERA_SUPPORTED_COUNTRIES, isCameraCountrySupported} from '@/services/adapters/cameras.adapter';
import {useI18n} from '@/hooks/useI18n';
import {ATLAS_STRINGS} from '@/i18n/atlas-strings';
import {
  decodeAisNavStatus,
  decodeAisShipType,
  getCountryFromMmsi,
} from '@/lib/maritime/ais-helpers';
import {cn} from '@/lib/utils/cn';
import {formatCompactNumber, formatCoordinate, formatNumber} from '@/lib/utils/format';
import {useAtlasStore} from '@/store/useAtlasStore';
import {usePreferencesStore} from '@/store/usePreferencesStore';
import type {
  AircraftEnrichment,
  CountryProfile,
  InspectorPanelTab,
  LiveAircraft,
  LiveVessel,
  WorldBankMetric,
} from '@/types/atlas';

interface AtlasInspectorDrawerProps {
  countriesByCcn3: Map<string, CountryProfile>;
  countriesByCca3: Map<string, CountryProfile>;
  countriesLoading: boolean;
  countriesError?: boolean;
  onRetryCountries?: () => void;
  selectedAircraft?: LiveAircraft | null;
  selectedVessel?: LiveVessel | null;
  aircraftEnrichment?: AircraftEnrichment | null;
  aircraftEnrichmentLoading?: boolean;
}

const ECONOMY_KEYS = new Set<WorldBankMetric['labelKey']>([
  'gdp',
  'gdpPerCapita',
  'gdpGrowth',
  'inflation',
  'unemployment',
  'exportsPctGdp',
]);

export function AtlasInspectorDrawer({
  countriesByCcn3,
  countriesByCca3,
  countriesLoading,
  countriesError = false,
  onRetryCountries,
  selectedAircraft: propAircraft,
  selectedVessel: propVessel,
  aircraftEnrichment = null,
  aircraftEnrichmentLoading = false,
}: AtlasInspectorDrawerProps) {
  const {language, isRtl} = useI18n();
  const s = ATLAS_STRINGS[language].inspector;
  const unitSystem = usePreferencesStore((state) => state.unitSystem);

  const selectedCcn3 = useAtlasStore((state) => state.selectedCountryCcn3);
  const storeAircraft = useAtlasStore((state) => state.selectedAircraft);
  const storeVessel = useAtlasStore((state) => state.selectedVessel);
  const selectedEarthquake = useAtlasStore((state) => state.selectedEarthquake);
  const selectedDisaster = useAtlasStore((state) => state.selectedDisaster);
  const selectedAirport = useAtlasStore((state) => state.selectedAirport);
  const selectedPort = useAtlasStore((state) => state.selectedPort);
  const selectedPowerPlant = useAtlasStore((state) => state.selectedPowerPlant);
  const selectedCable = useAtlasStore((state) => state.selectedCable);
  const selectedSatellite = useAtlasStore((state) => state.selectedSatellite);
  const selectedCameraId = useAtlasStore((state) => state.selectedCameraId);
  const selectCameraId = useAtlasStore((state) => state.selectCameraId);
  const tab = useAtlasStore((state) => state.inspectorTab);
  const setTab = useAtlasStore((state) => state.setInspectorTab);
  const clearSelection = useAtlasStore((state) => state.clearSelection);
  const selectCountry = useAtlasStore((state) => state.selectCountry);
  const openCompare = useAtlasStore((state) => state.openCompare);
  const requestFlyTo = useAtlasStore((state) => state.requestFlyTo);
  const requestFitBounds = useAtlasStore((state) => state.requestFitBounds);

  const selectedAircraft = propAircraft !== undefined ? propAircraft : storeAircraft;
  const selectedVessel = propVessel !== undefined ? propVessel : storeVessel;

  const playingStation = useAtlasStore((state) => state.playingStation);
  const isRadioPlaying = useAtlasStore((state) => state.isRadioPlaying);
  const playStation = useAtlasStore((state) => state.playStation);
  const toggleRadioPlayback = useAtlasStore((state) => state.toggleRadioPlayback);

  const [stationFilter, setStationFilter] = useState('');
  const [cameraFilter, setCameraFilter] = useState('');
  const [failedPhotoUrl, setFailedPhotoUrl] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  // Tick every second only while inspecting a live moving aircraft or vessel
  useEffect(() => {
    if (!selectedAircraft && !selectedVessel) return;
    setNowMs(Date.now());
    const id = globalThis.setInterval(() => setNowMs(Date.now()), 1000);
    return () => globalThis.clearInterval(id);
  }, [selectedAircraft, selectedVessel]);

  const country = selectedCcn3 ? (countriesByCcn3.get(selectedCcn3) ?? null) : null;

  // Prefetch all open-source country datasets immediately on click for instant tabs
  const wikidataQuery = useCountryWikidataQuery(country, language);
  const radioQuery = useCountryRadioQuery(country?.cca2 ?? null);
  const camerasQuery = useCountryCamerasQuery(country?.cca2 ?? null);
  const indicatorsQuery = useCountryIndicatorsQuery(country?.cca2 ?? null);
  const weatherQuery = useCountryWeatherQuery(country);
  const newsQuery = useCountryNewsQuery(country, language);

  const filteredStations = useMemo(() => {
    const q = stationFilter.trim().toLowerCase();
    const list = radioQuery.data ?? [];
    if (!q) return list;
    return list.filter(
      (st) =>
        st.name.toLowerCase().includes(q) ||
        st.state.toLowerCase().includes(q) ||
        st.tags.some((tag) => tag.toLowerCase().includes(q)),
    );
  }, [radioQuery.data, stationFilter]);

  const filteredCameras = useMemo(() => {
    const q = cameraFilter.trim().toLowerCase();
    const list = camerasQuery.data ?? [];
    if (!q) return list;
    return list.filter(
      (cam) =>
        cam.name.toLowerCase().includes(q) || cam.attribution.toLowerCase().includes(q),
    );
  }, [cameraFilter, camerasQuery.data]);

  const activeCamera = useMemo(() => {
    if (!selectedCameraId) return null;
    return (camerasQuery.data ?? []).find((c) => c.id === selectedCameraId) ?? null;
  }, [camerasQuery.data, selectedCameraId]);

  const economyMetrics = useMemo(
    () => (indicatorsQuery.data ?? []).filter((m) => ECONOMY_KEYS.has(m.labelKey)),
    [indicatorsQuery.data],
  );
  const socialMetrics = useMemo(
    () => (indicatorsQuery.data ?? []).filter((m) => !ECONOMY_KEYS.has(m.labelKey)),
    [indicatorsQuery.data],
  );

  const hasOverlayEntity = Boolean(
    selectedEarthquake ||
      selectedDisaster ||
      selectedAirport ||
      selectedPort ||
      selectedPowerPlant ||
      selectedCable ||
      selectedSatellite,
  );

  if (!selectedCcn3 && !selectedAircraft && !selectedVessel && !hasOverlayEntity) {
    return null;
  }

  const formatArea = (km2: number) => {
    if (km2 <= 0) return '—';
    if (unitSystem === 'imperial') {
      return `${formatNumber(Math.round(km2 * 0.386102))} mi²`;
    }
    return `${formatNumber(Math.round(km2))} km²`;
  };

  const formatIndicator = (value: number | null, unit: 'usd' | 'percent' | 'years') => {
    if (value === null) return '—';
    if (unit === 'usd') return `$${formatCompactNumber(value)}`;
    if (unit === 'percent') return `${value.toFixed(1)}%`;
    return `${value.toFixed(1)} ${isRtl ? 'سنة' : 'yrs'}`;
  };

  const formatLiveAge = (updatedAt: number) => {
    const sec = Math.max(0, Math.floor((nowMs - updatedAt) / 1000));
    const timeStr = new Date(updatedAt).toLocaleTimeString();
    const ageStr = sec < 3 ? s.justNow : s.secondsAgo(sec);
    return `${timeStr} (${ageStr})`;
  };

  const wd = wikidataQuery.data;
  const resolvedPopulation =
    (country?.population && country.population > 0 ? country.population : null) ??
    wd?.wikidataPopulation ??
    null;
  const resolvedArea =
    (country?.area && country.area > 0 ? country.area : null) ?? wd?.wikidataArea ?? null;
  const resolvedCapital =
    (isRtl && wd?.capitalLocalized) || country?.capital.join(', ') || wd?.capitalLocalized || '—';
  const gdpMetric = economyMetrics.find((m) => m.labelKey === 'gdp');

  const handleFocusFlightRoute = () => {
    if (!selectedAircraft) return;
    const pts: [number, number][] = [[selectedAircraft.lon, selectedAircraft.lat]];
    if (aircraftEnrichment?.origin) {
      pts.push([aircraftEnrichment.origin.lon, aircraftEnrichment.origin.lat]);
    }
    if (aircraftEnrichment?.destination) {
      pts.push([aircraftEnrichment.destination.lon, aircraftEnrichment.destination.lat]);
    }
    if (pts.length < 2) {
      requestFlyTo(selectedAircraft.lon, selectedAircraft.lat, 7);
      return;
    }
    const lons = pts.map((p) => p[0]);
    const lats = pts.map((p) => p[1]);
    requestFitBounds(
      [
        [Math.min(...lons), Math.min(...lats)],
        [Math.max(...lons), Math.max(...lats)],
      ],
      80,
    );
  };

  const vesselFlag = selectedVessel ? getCountryFromMmsi(selectedVessel.mmsi) : null;
  const vesselTypeLabel = selectedVessel
    ? decodeAisShipType(selectedVessel.shipTypeCode, language) ?? selectedVessel.shipType
    : null;
  const vesselNavStatus = selectedVessel
    ? decodeAisNavStatus(selectedVessel.navStatusCode, language)
    : null;

  const photoUrl = aircraftEnrichment?.photoThumbnailUrl;
  const showPhoto = Boolean(photoUrl && photoUrl !== failedPhotoUrl);

  return (
    <aside
      aria-label="Entity inspector"
      className="pointer-events-auto flex max-h-[calc(100dvh-10rem)] w-[calc(100vw-1.5rem)] max-w-[390px] flex-col overflow-hidden rounded-lg border border-border bg-card/95 text-card-foreground shadow-xl backdrop-blur-md"
    >
      {/* Overlay Point / Line Entities (Quake, Disaster, ISS, Airport, Port, Power Plant, Cable) */}
      {hasOverlayEntity && (
        <OverlayEntityInspector
          earthquake={selectedEarthquake}
          disaster={selectedDisaster}
          airport={selectedAirport}
          port={selectedPort}
          powerPlant={selectedPowerPlant}
          cable={selectedCable}
          satellite={selectedSatellite}
          language={language}
          onClose={clearSelection}
        />
      )}

      {/* Aircraft Inspector */}
      {selectedAircraft && (
        <>
          <div className="flex items-start justify-between gap-3 border-b border-border p-4">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-amber-400/30 bg-amber-400/10 text-amber-400">
                <Plane className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] text-muted-foreground">{s.aircraftTitle}</p>
                <h2 dir="ltr" className="truncate font-mono text-base font-semibold text-foreground">
                  {selectedAircraft.callsign}
                </h2>
                {aircraftEnrichment?.airlineName && (
                  <p className="truncate text-[11px] text-amber-400/90">
                    {aircraftEnrichment.airlineName}
                  </p>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={clearSelection}
              aria-label="Close"
              className="shrink-0 rounded-md p-1 text-muted-foreground hover:bg-accent hover:text-foreground cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex-1 space-y-3.5 overflow-y-auto p-4">
            {/* Real aircraft photo thumbnail (if available via adsbdb) */}
            {showPhoto && photoUrl && (
              <div className="overflow-hidden rounded-md border border-border bg-muted/40">
                <img
                  src={photoUrl}
                  alt={aircraftEnrichment?.aircraftModel ?? selectedAircraft.callsign}
                  referrerPolicy="no-referrer"
                  onError={() => setFailedPhotoUrl(photoUrl)}
                  className="h-36 w-full object-cover"
                />
              </div>
            )}

            {/* Origin → Destination Route Card */}
            <section className="rounded-md border border-border bg-background/55 p-3">
              {aircraftEnrichmentLoading ? (
                <p className="text-center text-[11px] text-muted-foreground">{s.loadingRoute}</p>
              ) : aircraftEnrichment?.origin || aircraftEnrichment?.destination ? (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="text-[10px] text-muted-foreground">{s.origin}</p>
                      <p dir="ltr" className="font-mono text-base font-bold text-amber-400">
                        {aircraftEnrichment.origin?.iata ||
                          aircraftEnrichment.origin?.icao ||
                          '—'}
                      </p>
                      <p className="truncate text-[11px] text-foreground">
                        {aircraftEnrichment.origin?.municipality ||
                          aircraftEnrichment.origin?.name ||
                          s.unknown}
                      </p>
                    </div>
                    <div className="flex flex-col items-center gap-0.5 px-1 text-muted-foreground">
                      <Plane className="h-4 w-4 text-primary" />
                      <ArrowRight className="h-3 w-3 rtl:-scale-x-100" />
                    </div>
                    <div className="min-w-0 flex-1 text-end">
                      <p className="text-[10px] text-muted-foreground">{s.destination}</p>
                      <p dir="ltr" className="font-mono text-base font-bold text-sky-400">
                        {aircraftEnrichment.destination?.iata ||
                          aircraftEnrichment.destination?.icao ||
                          '—'}
                      </p>
                      <p className="truncate text-[11px] text-foreground">
                        {aircraftEnrichment.destination?.municipality ||
                          aircraftEnrichment.destination?.name ||
                          s.unknown}
                      </p>
                    </div>
                  </div>
                  {(aircraftEnrichment.origin?.name || aircraftEnrichment.destination?.name) && (
                    <div className="grid grid-cols-2 gap-2 border-t border-border/70 pt-2 text-[10px] text-muted-foreground">
                      <p className="truncate" title={aircraftEnrichment.origin?.name}>
                        {aircraftEnrichment.origin?.name}
                      </p>
                      <p className="truncate text-end" title={aircraftEnrichment.destination?.name}>
                        {aircraftEnrichment.destination?.name}
                      </p>
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-center text-[11px] text-muted-foreground">{s.noRouteFound}</p>
              )}
            </section>

            {/* Quick actions */}
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                className="h-8 flex-1 text-xs"
                onClick={() => requestFlyTo(selectedAircraft.lon, selectedAircraft.lat, 7.5)}
              >
                <Crosshair className="h-3.5 w-3.5" />
                {isRtl ? 'تتبع الطائرة' : 'Center'}
              </Button>
              {(aircraftEnrichment?.origin || aircraftEnrichment?.destination) && (
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8 flex-1 text-xs"
                  onClick={handleFocusFlightRoute}
                >
                  <Navigation className="h-3.5 w-3.5 text-sky-400" />
                  {s.focusRoute}
                </Button>
              )}
            </div>

            {/* Live telemetry tiles */}
            <div className="grid grid-cols-2 gap-2">
              <StatTile
                label={s.altitude}
                value={
                  selectedAircraft.altitudeFt !== null
                    ? `${formatNumber(selectedAircraft.altitudeFt)} ${s.feet}`
                    : '—'
                }
                subValue={
                  selectedAircraft.altitudeFt !== null
                    ? `${formatNumber(Math.round(selectedAircraft.altitudeFt * 0.3048))} ${s.meters}`
                    : undefined
                }
              />
              <StatTile
                label={s.speed}
                value={
                  selectedAircraft.groundSpeedKt !== null
                    ? `${formatNumber(selectedAircraft.groundSpeedKt)} ${s.knots}`
                    : '—'
                }
                subValue={
                  selectedAircraft.groundSpeedKt !== null
                    ? `${formatNumber(Math.round(selectedAircraft.groundSpeedKt * 1.852))} ${s.kmh}`
                    : undefined
                }
              />
              <StatTile
                label={s.heading}
                value={`${Math.round(selectedAircraft.trackDeg)}°`}
              />
              <StatTile
                label={s.verticalRate}
                value={
                  selectedAircraft.verticalRateFpm !== null
                    ? `${selectedAircraft.verticalRateFpm > 0 ? '+' : ''}${formatNumber(selectedAircraft.verticalRateFpm)} ${s.fpm}`
                    : '—'
                }
                subValue={
                  selectedAircraft.verticalRateFpm !== null
                    ? selectedAircraft.verticalRateFpm > 100
                      ? s.climbing
                      : selectedAircraft.verticalRateFpm < -100
                        ? s.descending
                        : s.levelFlight
                    : undefined
                }
                icon={
                  selectedAircraft.verticalRateFpm !== null ? (
                    selectedAircraft.verticalRateFpm > 100 ? (
                      <ArrowUpRight className="h-3 w-3 text-emerald-400" />
                    ) : selectedAircraft.verticalRateFpm < -100 ? (
                      <ArrowDownRight className="h-3 w-3 text-amber-400" />
                    ) : (
                      <Minus className="h-3 w-3 text-muted-foreground" />
                    )
                  ) : undefined
                }
              />
            </div>

            {/* Detailed metadata */}
            <dl className="divide-y divide-border text-xs">
              {(aircraftEnrichment?.aircraftModel || selectedAircraft.aircraftType) && (
                <DetailRow
                  label={s.model}
                  value={aircraftEnrichment?.aircraftModel ?? selectedAircraft.aircraftType}
                />
              )}
              {aircraftEnrichment?.manufacturer && (
                <DetailRow label={s.manufacturer} value={aircraftEnrichment.manufacturer} />
              )}
              {(aircraftEnrichment?.registration || selectedAircraft.registration) && (
                <DetailRow
                  label={s.registration}
                  value={aircraftEnrichment?.registration ?? selectedAircraft.registration}
                  mono
                  dirLtr
                />
              )}
              {aircraftEnrichment?.registeredOwner && (
                <DetailRow label={s.owner} value={aircraftEnrichment.registeredOwner} />
              )}
              {aircraftEnrichment?.airlineName && (
                <DetailRow
                  label={s.airline}
                  value={[aircraftEnrichment.airlineName, aircraftEnrichment.airlineCountry]
                    .filter(Boolean)
                    .join(' · ')}
                />
              )}
              <DetailRow label={s.icaoHex} value={selectedAircraft.hex.toUpperCase()} mono dirLtr />
              {selectedAircraft.squawk && (
                <DetailRow label={s.squawk} value={selectedAircraft.squawk} mono dirLtr />
              )}
              <DetailRow
                label={s.coordinates}
                value={`${formatCoordinate(selectedAircraft.lat, 'lat', 3)}, ${formatCoordinate(selectedAircraft.lon, 'lng', 3)}`}
                mono
                dirLtr
              />
              <DetailRow
                label={s.lastUpdated}
                value={
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3 w-3 text-emerald-400" />
                    {formatLiveAge(selectedAircraft.updatedAt)}
                  </span>
                }
                mono
                dirLtr
              />
              <DetailRow
                label={s.dataSource}
                value={`${selectedAircraft.source} · adsbdb`}
                mono
                dirLtr
                accent
              />
            </dl>
          </div>
        </>
      )}

      {/* Vessel Inspector */}
      {selectedVessel && (
        <>
          <div className="flex items-start justify-between gap-3 border-b border-border p-4">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-emerald-400/30 bg-emerald-400/10 text-emerald-400">
                <Ship className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] text-muted-foreground">{s.vesselTitle}</p>
                <h2 className="truncate font-display text-base font-semibold text-foreground">
                  {selectedVessel.name}
                </h2>
                {vesselFlag && (
                  <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                    <img
                      src={`https://flagcdn.com/w40/${vesselFlag.iso2.toLowerCase()}.png`}
                      alt=""
                      referrerPolicy="no-referrer"
                      className="h-3 w-4 rounded-[1px] border border-border object-cover"
                    />
                    <span>{isRtl ? vesselFlag.ar : vesselFlag.en}</span>
                  </p>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={clearSelection}
              aria-label="Close"
              className="shrink-0 rounded-md p-1 text-muted-foreground hover:bg-accent hover:text-foreground cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex-1 space-y-3.5 overflow-y-auto p-4">
            {/* Destination & ETA Highlight Card */}
            <section className="rounded-md border border-emerald-500/25 bg-emerald-500/5 p-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[10px] text-muted-foreground">{s.destination}</p>
                  <p className="mt-0.5 truncate font-display text-sm font-semibold text-foreground">
                    {selectedVessel.destination || s.unknown}
                  </p>
                </div>
                <div className="shrink-0 text-end">
                  <p className="text-[10px] text-muted-foreground">{s.eta}</p>
                  <p dir="ltr" className="mt-0.5 font-mono text-xs font-medium text-emerald-400">
                    {selectedVessel.eta || '—'}
                  </p>
                </div>
              </div>
              {vesselNavStatus && (
                <p className="mt-2 border-t border-border/60 pt-2 text-[11px] text-muted-foreground">
                  {s.navStatus}: <span className="font-medium text-foreground">{vesselNavStatus}</span>
                </p>
              )}
            </section>

            {/* Quick Center Action */}
            <Button
              variant="outline"
              size="sm"
              className="h-8 w-full text-xs"
              onClick={() => requestFlyTo(selectedVessel.lon, selectedVessel.lat, 9)}
            >
              <Crosshair className="h-3.5 w-3.5 text-emerald-400" />
              {isRtl ? 'التركيز على السفينة' : 'Center on vessel'}
            </Button>

            {/* Live telemetry tiles */}
            <div className="grid grid-cols-2 gap-2">
              <StatTile
                label={s.speed}
                value={
                  selectedVessel.sog !== null
                    ? `${selectedVessel.sog.toFixed(1)} ${s.knots}`
                    : '—'
                }
                subValue={
                  selectedVessel.sog !== null
                    ? `${(selectedVessel.sog * 1.852).toFixed(1)} ${s.kmh}`
                    : undefined
                }
              />
              <StatTile
                label={s.course}
                value={selectedVessel.cog !== null ? `${Math.round(selectedVessel.cog)}°` : '—'}
              />
              <StatTile
                label={s.heading}
                value={
                  selectedVessel.heading !== null ? `${Math.round(selectedVessel.heading)}°` : '—'
                }
              />
              <StatTile
                label={s.draught}
                value={
                  selectedVessel.draughtM !== null ? `${selectedVessel.draughtM} ${s.meters}` : '—'
                }
              />
            </div>

            {/* Detailed metadata */}
            <dl className="divide-y divide-border text-xs">
              <DetailRow label={s.shipType} value={vesselTypeLabel ?? '—'} />
              {vesselFlag && (
                <DetailRow
                  label={s.flag}
                  value={isRtl ? vesselFlag.ar : vesselFlag.en}
                />
              )}
              <DetailRow label={s.mmsi} value={selectedVessel.mmsi} mono dirLtr />
              {selectedVessel.imo && (
                <DetailRow label={s.imo} value={selectedVessel.imo} mono dirLtr />
              )}
              {selectedVessel.callSign && (
                <DetailRow label={s.callSign} value={selectedVessel.callSign} mono dirLtr />
              )}
              {(selectedVessel.lengthM || selectedVessel.beamM) && (
                <DetailRow
                  label={s.dimensions}
                  value={`${selectedVessel.lengthM ?? '—'} ${s.meters} × ${selectedVessel.beamM ?? '—'} ${s.meters}`}
                  mono
                  dirLtr
                />
              )}
              <DetailRow
                label={s.coordinates}
                value={`${formatCoordinate(selectedVessel.lat, 'lat', 3)}, ${formatCoordinate(selectedVessel.lon, 'lng', 3)}`}
                mono
                dirLtr
              />
              <DetailRow
                label={s.lastUpdated}
                value={
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3 w-3 text-emerald-400" />
                    {formatLiveAge(selectedVessel.updatedAt)}
                  </span>
                }
                mono
                dirLtr
              />
              <DetailRow
                label={s.dataSource}
                value={
                  selectedVessel.source === 'digitraffic'
                    ? 'Digitraffic AIS (CC BY 4.0)'
                    : 'Open Waters AIS (WS)'
                }
                mono
                dirLtr
                accent
              />
            </dl>
          </div>
        </>
      )}

      {/* Country Inspector */}
      {selectedCcn3 && (
        <>
          <div className="flex items-start justify-between gap-3 border-b border-border p-4">
            <div className="flex min-w-0 items-center gap-3">
              {country?.flagPng && (
                <img
                  src={country.flagPng}
                  alt={country.flagAlt}
                  referrerPolicy="no-referrer"
                  className="h-10 w-14 shrink-0 rounded-sm border border-border object-cover"
                />
              )}
              <div className="min-w-0">
                <h2 className="truncate font-display text-base font-semibold text-foreground">
                  {country
                    ? isRtl
                      ? country.nameArabic
                      : country.nameCommon
                    : countriesLoading
                      ? s.loadingCountry
                      : selectedCcn3}
                </h2>
                {country && (
                  <p className="truncate text-xs text-muted-foreground">
                    {isRtl ? country.nameCommon : wd?.continentLocalized || country.region}
                    {resolvedCapital !== '—' ? ` · ${resolvedCapital}` : ''}
                  </p>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={clearSelection}
              aria-label="Close"
              className="shrink-0 rounded-md p-1 text-muted-foreground hover:bg-accent hover:text-foreground cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {country && (
            <>
              <div
                role="tablist"
                className="flex items-center gap-0.5 overflow-x-auto border-b border-border bg-muted/40 p-1"
              >
                {(['info', 'economy', 'news', 'radio', 'cameras'] as InspectorPanelTab[]).map((tKey) => (
                  <button
                    key={tKey}
                    type="button"
                    role="tab"
                    aria-selected={tab === tKey}
                    onClick={() => setTab(tKey)}
                    className={cn(
                      'flex-1 rounded px-1.5 py-1.5 text-[10.5px] font-medium transition-colors cursor-pointer whitespace-nowrap',
                      tab === tKey
                        ? 'bg-card text-foreground'
                        : 'text-muted-foreground hover:text-foreground',
                    )}
                  >
                    {s.tabs[tKey]}
                    {tKey === 'news' && newsQuery.data && newsQuery.data.length > 0
                      ? ` (${newsQuery.data.length})`
                      : ''}
                    {tKey === 'radio' && radioQuery.data ? ` (${radioQuery.data.length})` : ''}
                    {tKey === 'cameras' && camerasQuery.data && camerasQuery.data.length > 0
                      ? ` (${camerasQuery.data.length})`
                      : ''}
                  </button>
                ))}
              </div>

              <div className="flex-1 overflow-y-auto p-4">
                {/* Tab 1: Complete Country Profile */}
                {tab === 'info' && (
                  <div className="space-y-4">
                    {/* Quick Action Bar */}
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-8 flex-1 text-xs"
                        onClick={() => requestFlyTo(country.latlng[1], country.latlng[0], 4.6)}
                      >
                        <Crosshair className="h-3.5 w-3.5" />
                        {s.flyTo}
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-8 text-xs"
                        onClick={() => openCompare(country.cca2)}
                      >
                        <Scale className="h-3.5 w-3.5 text-primary" />
                        {isRtl ? 'مقارنة' : 'Compare'}
                      </Button>
                      {country.googleMapsUrl && (
                        <Button asChild variant="ghost" size="sm" className="h-8 text-xs">
                          <a href={country.googleMapsUrl} target="_blank" rel="noreferrer">
                            <ExternalLink className="h-3.5 w-3.5 rtl:-scale-x-100" />
                            {s.openInMaps}
                          </a>
                        </Button>
                      )}
                    </div>

                    {/* Live Weather & Air Quality (Open-Meteo) */}
                    <CountryWeatherCard
                      weather={weatherQuery.data}
                      loading={weatherQuery.isLoading}
                      language={language}
                    />

                    {/* Key Metrics Grid */}
                    <div className="grid grid-cols-2 gap-2">
                      <StatTile
                        label={s.population}
                        value={resolvedPopulation ? formatCompactNumber(resolvedPopulation) : '—'}
                      />
                      <StatTile label={s.area} value={resolvedArea ? formatArea(resolvedArea) : '—'} />
                      <StatTile
                        label={s.indicatorLabels.gdp}
                        value={gdpMetric?.value ? `$${formatCompactNumber(gdpMetric.value)}` : '—'}
                      />
                      <StatTile
                        label={s.drivingSide}
                        value={wd?.drivingSide ?? (wikidataQuery.isLoading ? '…' : '—')}
                      />
                    </div>

                    {/* Leadership & Governance Highlight */}
                    <section className="space-y-2 rounded-md border border-border bg-background/45 p-3">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                        <UserCheck className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                        <span>{s.leadershipSectionTitle}</span>
                      </div>

                      {wikidataQuery.isLoading && (
                        <p className="text-[11px] text-muted-foreground">{s.loadingDetails}</p>
                      )}

                      <dl className="divide-y divide-border/70 text-xs">
                        <DetailRow
                          label={s.headOfState}
                          value={wd?.headOfState ?? '—'}
                        />
                        {wd?.headOfGovernment && wd.headOfGovernment !== wd.headOfState && (
                          <DetailRow label={s.headOfGovernment} value={wd.headOfGovernment} />
                        )}
                        <DetailRow
                          label={s.governmentForm}
                          value={wd?.governmentForm ?? '—'}
                        />
                        <DetailRow
                          label={s.drivingSide}
                          value={
                            <span className="inline-flex items-center gap-1 font-medium text-foreground">
                              <CarFront className="h-3.5 w-3.5 text-accent-cyan" aria-hidden="true" />
                              {wd?.drivingSide ?? '—'}
                            </span>
                          }
                        />
                        {wd?.inceptionDate && (
                          <DetailRow label={s.inceptionDate} value={wd.inceptionDate} mono dirLtr />
                        )}
                        {wd?.nationalAnthem && (
                          <DetailRow label={s.nationalAnthem} value={wd.nationalAnthem} />
                        )}
                        {wd?.motto && <DetailRow label={s.motto} value={wd.motto} />}
                      </dl>
                    </section>

                    {/* Wikipedia Summary */}
                    {wd?.wikipediaSummary && (
                      <section className="space-y-1.5 rounded-md border border-border bg-muted/30 p-3">
                        <p className="text-xs leading-relaxed text-muted-foreground">
                          {wd.wikipediaSummary}
                        </p>
                        {wd.wikipediaUrl && (
                          <a
                            href={wd.wikipediaUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline"
                          >
                            {s.wikipediaLink}
                            <ArrowUpRight className="h-3 w-3 rtl:-scale-x-100" />
                          </a>
                        )}
                      </section>
                    )}

                    {/* Detailed Open-Source Profile */}
                    <section className="space-y-2">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                        <Landmark className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                        <span>{s.profileSectionTitle}</span>
                      </div>
                      <dl className="divide-y divide-border text-xs">
                        <DetailRow label={s.officialName} value={country.nameOfficial} />
                        <DetailRow label={s.capital} value={resolvedCapital} />
                        <DetailRow
                          label={s.currencies}
                          value={
                            country.currencies
                              .map((c) => `${c.name} (${c.code}${c.symbol ? ` ${c.symbol}` : ''})`)
                              .join(', ') || '—'
                          }
                        />
                        <DetailRow label={s.languages} value={country.languages.join(', ') || '—'} />
                        <DetailRow
                          label={s.region}
                          value={
                            [wd?.continentLocalized || country.region, country.subregion]
                              .filter(Boolean)
                              .join(' · ') || '—'
                          }
                        />
                        <DetailRow
                          label={s.geographyStatus}
                          value={country.landlocked ? s.landlocked : s.coastal}
                        />
                        <DetailRow
                          label={s.callingCode}
                          value={country.callingCodes.join(', ') || '—'}
                          mono
                          dirLtr
                        />
                        <DetailRow
                          label={s.tld}
                          value={country.tld.join(', ') || '—'}
                          mono
                          dirLtr
                        />
                        <DetailRow
                          label={s.codes}
                          value={`${country.cca2} / ${country.cca3}${country.ccn3 ? ` / ${country.ccn3}` : ''}`}
                          mono
                          dirLtr
                        />
                        {country.cioc && (
                          <DetailRow label={s.olympicCode} value={country.cioc} mono dirLtr />
                        )}
                        {country.demonym && (
                          <DetailRow label={s.demonym} value={country.demonym} />
                        )}
                        <DetailRow label={s.unMember} value={country.unMember ? s.yes : s.no} />
                        <DetailRow
                          label={s.independent}
                          value={country.independent ? s.yes : s.no}
                        />
                        <DetailRow
                          label={s.coordinates}
                          value={`${formatCoordinate(country.latlng[0], 'lat', 2)}, ${formatCoordinate(country.latlng[1], 'lng', 2)}`}
                          mono
                          dirLtr
                        />
                        {wd?.officialWebsite && (
                          <DetailRow
                            label={s.officialWebsite}
                            value={
                              <a
                                href={wd.officialWebsite}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 text-primary hover:underline"
                              >
                                <Globe className="h-3 w-3" />
                                <span dir="ltr" className="truncate max-w-[150px]">
                                  {wd.officialWebsite.replace(/^https?:\/\//, '').replace(/\/$/, '')}
                                </span>
                              </a>
                            }
                          />
                        )}
                      </dl>
                    </section>

                    {/* Neighboring Countries */}
                    <section className="space-y-2 border-t border-border pt-3">
                      <p className="text-xs font-medium text-muted-foreground">{s.borders}</p>
                      {country.borders.length === 0 ? (
                        <p className="text-xs text-muted-foreground">{s.noBorders}</p>
                      ) : (
                        <div className="flex flex-wrap gap-1.5">
                          {country.borders.map((code3) => {
                            const neighbor = countriesByCca3.get(code3);
                            if (!neighbor) return null;
                            return (
                              <button
                                key={code3}
                                type="button"
                                onClick={() => {
                                  if (neighbor.ccn3) {
                                    selectCountry(neighbor.ccn3, 'info');
                                    requestFlyTo(neighbor.latlng[1], neighbor.latlng[0], 4.2);
                                  }
                                }}
                                className="rounded border border-border bg-background/60 px-2 py-1 text-xs text-foreground transition-colors hover:border-primary hover:bg-accent cursor-pointer"
                              >
                                {isRtl ? neighbor.nameArabic : neighbor.nameCommon}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </section>

                    {/* Shortcuts to this country's radio stations & public cameras */}
                    <div className="grid grid-cols-2 gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        className="text-xs"
                        onClick={() => setTab('radio')}
                      >
                        <Radio className="h-3.5 w-3.5 text-accent-cyan" />
                        {s.tabs.radio}
                        {radioQuery.data ? ` (${radioQuery.data.length})` : ''}
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="text-xs"
                        onClick={() => setTab('cameras')}
                      >
                        <Camera className="h-3.5 w-3.5 text-purple-400" />
                        {s.tabs.cameras}
                        {camerasQuery.data && camerasQuery.data.length > 0
                          ? ` (${camerasQuery.data.length})`
                          : ''}
                      </Button>
                    </div>

                    <p className="text-[11px] text-muted-foreground">{s.openDataSourceNote}</p>
                  </div>
                )}

                {/* Tab 2: Economy & Development Indicators */}
                {tab === 'economy' && (
                  <div className="space-y-4">
                    {indicatorsQuery.isLoading && (
                      <p className="py-6 text-center text-xs text-muted-foreground">
                        {s.indicatorsLoading}
                      </p>
                    )}

                    {!indicatorsQuery.isLoading && (
                      <>
                        <section className="space-y-2">
                          <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                            <TrendingUp className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                            <span>{s.economySectionTitle}</span>
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            {economyMetrics.map((metric) => (
                              <div
                                key={metric.id}
                                className="rounded-md border border-border bg-background/50 p-3"
                              >
                                <p className="text-[11px] text-muted-foreground">
                                  {s.indicatorLabels[metric.labelKey]}
                                </p>
                                <p
                                  dir="ltr"
                                  className="mt-1 font-mono text-sm font-semibold text-foreground tabular-nums"
                                >
                                  {formatIndicator(metric.value, metric.unit)}
                                </p>
                                <p className="mt-0.5 font-mono text-[10px] text-muted-foreground/80">
                                  {metric.year ?? '—'}
                                </p>
                              </div>
                            ))}
                          </div>
                        </section>

                        <section className="space-y-2 border-t border-border pt-3">
                          <p className="text-xs font-semibold text-foreground">
                            {s.socialSectionTitle}
                          </p>
                          <dl className="divide-y divide-border text-xs">
                            {socialMetrics.map((metric) => (
                              <div
                                key={metric.id}
                                className="flex items-center justify-between gap-3 py-2.5"
                              >
                                <div className="min-w-0">
                                  <dt className="font-medium text-foreground">
                                    {s.indicatorLabels[metric.labelKey]}
                                  </dt>
                                  <p className="font-mono text-[10px] text-muted-foreground">
                                    {metric.year ?? '—'}
                                  </p>
                                </div>
                                <dd
                                  dir="ltr"
                                  className="shrink-0 font-mono text-sm font-semibold text-foreground tabular-nums"
                                >
                                  {formatIndicator(metric.value, metric.unit)}
                                </dd>
                              </div>
                            ))}
                          </dl>
                        </section>
                      </>
                    )}

                    <p className="border-t border-border pt-3 text-[11px] text-muted-foreground">
                      {s.indicatorsSource}
                    </p>
                  </div>
                )}

                {/* Tab: Country Open-Source News (Wikinews) */}
                {tab === 'news' && (
                  <CountryNewsTab
                    items={newsQuery.data ?? []}
                    loading={newsQuery.isLoading}
                    error={newsQuery.isError}
                    language={language}
                  />
                )}

                {/* Tab 3: This Country's Live Radio Stations */}
                {tab === 'radio' && (
                  <div className="space-y-3">
                    <div className="relative">
                      <Search
                        className="pointer-events-none absolute start-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
                        aria-hidden="true"
                      />
                      <Input
                        value={stationFilter}
                        onChange={(e) => setStationFilter(e.target.value)}
                        placeholder={s.radioFilterPlaceholder}
                        className="h-8 ps-8 text-xs"
                      />
                    </div>

                    {radioQuery.isLoading && (
                      <p className="py-6 text-center text-xs text-muted-foreground">
                        {s.radioLoading}
                      </p>
                    )}

                    {radioQuery.isError && (
                      <p className="py-6 text-center text-xs text-rose-400">{s.radioError}</p>
                    )}

                    {!radioQuery.isLoading && !radioQuery.isError && filteredStations.length === 0 && (
                      <p className="py-6 text-center text-xs text-muted-foreground">
                        {s.radioEmpty}
                      </p>
                    )}

                    <ul className="space-y-1.5">
                      {filteredStations.map((st) => {
                        const isCurrent = playingStation?.stationuuid === st.stationuuid;
                        return (
                          <li
                            key={st.stationuuid}
                            className={cn(
                              'flex items-center gap-2.5 rounded-md border p-2.5 transition-colors',
                              isCurrent
                                ? 'border-primary bg-accent'
                                : 'border-border bg-background/40 hover:bg-accent/60',
                            )}
                          >
                            <button
                              type="button"
                              onClick={() =>
                                isCurrent ? toggleRadioPlayback() : playStation(st)
                              }
                              aria-label={isCurrent && isRadioPlaying ? s.pause : s.play}
                              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-primary/15 text-primary hover:bg-primary hover:text-primary-foreground transition-colors cursor-pointer"
                            >
                              {isCurrent && isRadioPlaying ? (
                                <Pause className="h-3.5 w-3.5" />
                              ) : (
                                <Play className="h-3.5 w-3.5" />
                              )}
                            </button>
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-xs font-medium text-foreground">
                                {st.name}
                              </p>
                              <p className="truncate text-[11px] text-muted-foreground">
                                {[
                                  st.state || st.language,
                                  st.codec,
                                  st.bitrate > 0 ? `${st.bitrate} kbps` : '',
                                ]
                                  .filter(Boolean)
                                  .join(' · ') || 'Radio stream'}
                              </p>
                            </div>
                            {st.homepage && (
                              <a
                                href={st.homepage}
                                target="_blank"
                                rel="noreferrer"
                                aria-label="Station website"
                                className="p-1 text-muted-foreground hover:text-foreground"
                              >
                                <ArrowUpRight className="h-3.5 w-3.5 rtl:-scale-x-100" />
                              </a>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                )}

                {/* Tab 4: Open-Source Public Cameras for this Country */}
                {tab === 'cameras' && (
                  <div className="space-y-3">
                    {!isCameraCountrySupported(country.cca2) ? (
                      <div className="space-y-3 rounded-md border border-border bg-muted/30 p-3.5 text-xs">
                        <div className="flex items-start gap-2.5 text-muted-foreground">
                          <Camera className="mt-0.5 h-4 w-4 shrink-0 text-purple-400" />
                          <p className="leading-relaxed">{s.camerasEmptyCountry}</p>
                        </div>
                        <p className="text-[11px] font-medium text-foreground">
                          {s.camerasSupportedNote}
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {CAMERA_SUPPORTED_COUNTRIES.map((iso) => {
                            const target = Array.from(countriesByCcn3.values()).find(
                              (c) => c.cca2 === iso,
                            );
                            if (!target || !target.ccn3) return null;
                            return (
                              <button
                                key={iso}
                                type="button"
                                onClick={() => {
                                  selectCountry(target.ccn3, 'cameras');
                                  requestFlyTo(target.latlng[1], target.latlng[0], 4.8);
                                }}
                                className="inline-flex items-center gap-1.5 rounded border border-border bg-background/70 px-2 py-1 text-[11px] font-medium text-foreground transition-colors hover:border-purple-400 hover:text-purple-400 cursor-pointer"
                              >
                                {target.flagPng && (
                                  <img
                                    src={target.flagPng}
                                    alt=""
                                    referrerPolicy="no-referrer"
                                    className="h-3 w-4 rounded-[1px] border border-border object-cover"
                                  />
                                )}
                                <span>{isRtl ? target.nameArabic : target.nameCommon}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ) : (
                      <>
                        {activeCamera && (
                          <CameraStreamPlayer
                            camera={activeCamera}
                            onFocusMap={(lon, lat) => requestFlyTo(lon, lat, 12)}
                            onClose={() => selectCameraId(null)}
                          />
                        )}

                        <div className="relative">
                          <Search
                            className="pointer-events-none absolute start-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
                            aria-hidden="true"
                          />
                          <Input
                            value={cameraFilter}
                            onChange={(e) => setCameraFilter(e.target.value)}
                            placeholder={s.camerasFilterPlaceholder}
                            className="h-8 ps-8 text-xs"
                          />
                        </div>

                        {camerasQuery.isLoading && (
                          <p className="py-6 text-center text-xs text-muted-foreground">
                            {s.camerasLoading}
                          </p>
                        )}

                        {camerasQuery.isError && (
                          <p className="py-6 text-center text-xs text-rose-400">{s.camerasError}</p>
                        )}

                        {!camerasQuery.isLoading && !camerasQuery.isError && filteredCameras.length === 0 && (
                          <p className="py-6 text-center text-xs text-muted-foreground">
                            {s.camerasEmptyCountry}
                          </p>
                        )}

                        <ul className="space-y-1.5">
                          {filteredCameras.map((cam) => {
                            const isCurrent = selectedCameraId === cam.id;
                            return (
                              <li key={cam.id}>
                                <button
                                  type="button"
                                  onClick={() => {
                                    selectCameraId(cam.id);
                                    requestFlyTo(cam.lon, cam.lat, 11);
                                  }}
                                  className={cn(
                                    'flex w-full items-center gap-2.5 rounded-md border p-2 text-start transition-colors cursor-pointer',
                                    isCurrent
                                      ? 'border-purple-400 bg-purple-500/10'
                                      : 'border-border bg-background/40 hover:bg-accent/60',
                                  )}
                                >
                                  {cam.previewImageUrl ? (
                                    <img
                                      src={cam.previewImageUrl}
                                      alt=""
                                      loading="lazy"
                                      referrerPolicy="no-referrer"
                                      className="h-10 w-14 shrink-0 rounded border border-border object-cover bg-muted"
                                    />
                                  ) : (
                                    <div className="flex h-10 w-14 shrink-0 items-center justify-center rounded border border-border bg-muted/60 text-purple-400">
                                      <Camera className="h-4 w-4" />
                                    </div>
                                  )}
                                  <div className="min-w-0 flex-1">
                                    <p className="truncate text-xs font-medium text-foreground">
                                      {cam.name}
                                    </p>
                                    <p className="mt-0.5 flex items-center gap-1.5 truncate text-[10px] text-muted-foreground">
                                      <span className="rounded bg-purple-500/15 px-1 py-0.5 font-mono text-[9px] font-semibold uppercase text-purple-400">
                                        {cam.kind}
                                      </span>
                                      <span className="truncate">{cam.attribution}</span>
                                    </p>
                                  </div>
                                </button>
                              </li>
                            );
                          })}
                        </ul>
                      </>
                    )}

                    <p className="border-t border-border pt-2.5 text-[10px] leading-relaxed text-muted-foreground">
                      {s.camerasOpenSourceNotice}
                    </p>
                  </div>
                )}
              </div>
            </>
          )}

          {!country && countriesLoading && (
            <div className="space-y-3 p-4">
              <div className="h-4 w-2/3 animate-pulse rounded bg-muted" />
              <div className="grid grid-cols-2 gap-2">
                <div className="h-14 animate-pulse rounded-md bg-muted" />
                <div className="h-14 animate-pulse rounded-md bg-muted" />
              </div>
              <div className="h-24 animate-pulse rounded-md bg-muted" />
            </div>
          )}

          {!country && !countriesLoading && (
            <div className="space-y-3 p-4 text-xs text-muted-foreground">
              <p>{s.countryNotFound}</p>
              {countriesError && onRetryCountries && (
                <Button variant="outline" size="sm" onClick={onRetryCountries} className="w-full">
                  {isRtl ? 'إعادة المحاولة' : 'Retry loading country data'}
                </Button>
              )}
            </div>
          )}
        </>
      )}
    </aside>
  );
}

function StatTile({
  label,
  value,
  subValue,
  icon,
}: {
  label: string;
  value: string;
  subValue?: string;
  icon?: React.ReactNode;
}) {
  return (
    <div className="rounded-md border border-border bg-background/50 p-2.5">
      <p className="truncate text-[10px] text-muted-foreground">{label}</p>
      <p className="mt-0.5 flex items-center gap-1 truncate font-mono text-sm font-semibold text-foreground tabular-nums">
        {icon}
        <span className="truncate" dir="ltr">
          {value}
        </span>
      </p>
      {subValue && (
        <p dir="ltr" className="mt-0.5 truncate font-mono text-[10px] text-muted-foreground/85">
          {subValue}
        </p>
      )}
    </div>
  );
}

function DetailRow({
  label,
  value,
  mono = false,
  dirLtr = false,
  accent = false,
}: {
  label: string;
  value: React.ReactNode;
  mono?: boolean;
  dirLtr?: boolean;
  accent?: boolean;
}) {
  return (
    <div className="flex items-start justify-between gap-3 py-2 first:pt-0 last:pb-0">
      <dt className="shrink-0 text-muted-foreground">{label}</dt>
      <dd
        dir={dirLtr ? 'ltr' : undefined}
        className={cn(
          'text-end text-foreground break-words',
          mono && 'font-mono text-[11px] tabular-nums',
          accent && 'text-accent-cyan',
        )}
      >
        {value}
      </dd>
    </div>
  );
}
