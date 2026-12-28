import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Building2,
  Camera,
  CarFront,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  CloudSun,
  Crosshair,
  Download,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  Globe,
  Globe2,
  History,
  Image as ImageIcon,
  Landmark,
  LayoutGrid,
  Maximize2,
  Minus,
  MoonStar,
  Navigation,
  Newspaper,
  Pause,
  Plane,
  PlaneTakeoff,
  Play,
  Radio,
  Scale,
  Search,
  Share2,
  Shield,
  Ship,
  Star,
  TrendingUp,
  UserCheck,
  Users,
  UtensilsCrossed,
  Video,
  Map as MapIcon,
  X,
} from 'lucide-react';
import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {Button} from '@/components/ui/button';
import {Input} from '@/components/ui/input';
import {AdminRegionCard} from '@/features/atlas/AdminRegionCard';
import {CameraStreamPlayer} from '@/features/atlas/CameraStreamPlayer';
import {
  CountryBooksSection,
  CountryDemographicsSection,
  CountryHeritageSection,
  CountryInfrastructureSection,
  CountrySymbolsSection,
} from '@/features/atlas/CountryAtlasExtrasCards';
import {
  CountryEducationHealthCard,
  CountryMonthlyClimateCard,
  CountryTimelineCard,
  CountryTravelEssentialsCard,
  CountryUniversitiesCard,
} from '@/features/atlas/CountryExtrasCards';
import {CountryAlertStrip} from '@/features/atlas/CountryInsightsWidgets';
import {CountryFoodTab} from '@/features/atlas/CountryFoodTab';
import {CountryMilitarySection} from '@/features/atlas/CountryMilitarySection';
import {CountryPhotoSlider} from '@/features/atlas/CountryPhotoSlider';
import {
  CountryOnThisDayTab,
  CountryPrayerTab,
  CountryTravelTab,
} from '@/features/atlas/CountryPrayerAndTravelTabs';
import {CountryVideosTab} from '@/features/atlas/CountryVideosTab';
import {EconomyTrendCard, MiniSparkline} from '@/features/atlas/EconomySparkline';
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
import {computeCountryProximityAlerts} from '@/lib/geo/proximity-alerts';
import {
  decodeAisNavStatus,
  decodeAisShipType,
  getCountryFromMmsi,
} from '@/lib/maritime/ais-helpers';
import {cn} from '@/lib/utils/cn';
import type {SpatialDatasets} from '@/lib/geo/spatial-analysis';
import {buildAtlasShareUrl, copyTextSafely} from '@/lib/utils/deep-link';
import {exportCountryCsv, exportCountryPdf, exportCountryPng} from '@/lib/utils/export-country';
import {formatCompactNumber, formatCoordinate, formatNumber} from '@/lib/utils/format';
import {useAtlasStore} from '@/store/useAtlasStore';
import {useFavoritesStore} from '@/store/useFavoritesStore';
import {usePreferencesStore} from '@/store/usePreferencesStore';
import type {
  AircraftEnrichment,
  CountryProfile,
  EarthquakeEvent,
  InspectorPanelTab,
  LiveAircraft,
  LiveVessel,
  NaturalDisasterEvent,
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
  earthquakes?: EarthquakeEvent[];
  disasters?: NaturalDisasterEvent[];
  spatialDatasets?: SpatialDatasets;
  mapView?: {lat: number; lon: number; zoom: number};
}

const ECONOMY_KEYS = new Set<WorldBankMetric['labelKey']>([
  'gdp',
  'gdpPerCapita',
  'gdpGrowth',
  'inflation',
  'unemployment',
  'exportsPctGdp',
]);

function formatCountryLocalClock(tzLabel: string | undefined, isRtl: boolean): string | null {
  if (!tzLabel) return null;
  let offsetMinutes: number | null = null;
  const match = tzLabel.match(/UTC([+-])(\d{2}):?(\d{2})?/i);
  if (match) {
    const sign = match[1] === '-' ? -1 : 1;
    const hh = Number(match[2]);
    const mm = Number(match[3] ?? '0');
    if (Number.isFinite(hh) && Number.isFinite(mm)) {
      offsetMinutes = sign * (hh * 60 + mm);
    }
  } else if (/^UTC$/i.test(tzLabel.trim())) {
    offsetMinutes = 0;
  }
  if (offsetMinutes === null) return null;
  const shifted = new Date(Date.now() + offsetMinutes * 60_000);
  const h24 = shifted.getUTCHours();
  const m = shifted.getUTCMinutes().toString().padStart(2, '0');
  const h12 = h24 % 12 || 12;
  return `${h12}:${m} ${h24 >= 12 ? (isRtl ? 'م' : 'PM') : isRtl ? 'ص' : 'AM'}`;
}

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
  earthquakes = [],
  disasters = [],
  spatialDatasets,
  mapView,
}: AtlasInspectorDrawerProps) {
  const {language, isRtl} = useI18n();
  const s = ATLAS_STRINGS[language].inspector;
  const unitSystem = usePreferencesStore((state) => state.unitSystem);
  const theme = usePreferencesStore((state) => state.theme);
  const layers = useAtlasStore((state) => state.layers);
  const projection = useAtlasStore((state) => state.projection);
  const favoriteCountries = useFavoritesStore((state) => state.favoriteCountries);
  const favoriteCities = useFavoritesStore((state) => state.favoriteCities);
  const trackedAircraft = useFavoritesStore((state) => state.trackedAircraft);
  const trackedVessels = useFavoritesStore((state) => state.trackedVessels);
  const toggleFavoriteCountry = useFavoritesStore((state) => state.toggleFavoriteCountry);
  const toggleTrackedAircraft = useFavoritesStore((state) => state.toggleTrackedAircraft);
  const toggleTrackedVessel = useFavoritesStore((state) => state.toggleTrackedVessel);

  const selectedCcn3 = useAtlasStore((state) => state.selectedCountryCcn3);
  const selectedCountryName = useAtlasStore((state) => state.selectedCountryName);
  const selectedAdminRegion = useAtlasStore((state) => state.selectedAdminRegion);
  const clearAdminRegion = useAtlasStore((state) => state.clearAdminRegion);
  const storeAircraft = useAtlasStore((state) => state.selectedAircraft);
  const storeVessel = useAtlasStore((state) => state.selectedVessel);
  const selectedEarthquake = useAtlasStore((state) => state.selectedEarthquake);
  const selectedDisaster = useAtlasStore((state) => state.selectedDisaster);
  const selectedAirport = useAtlasStore((state) => state.selectedAirport);
  const selectedPort = useAtlasStore((state) => state.selectedPort);
  const selectedPowerPlant = useAtlasStore((state) => state.selectedPowerPlant);
  const selectedCable = useAtlasStore((state) => state.selectedCable);
  const selectedSatellite = useAtlasStore((state) => state.selectedSatellite);
  const selectedHeritage = useAtlasStore((state) => state.selectedHeritage);
  const selectedBiodiversity = useAtlasStore((state) => state.selectedBiodiversity);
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
  const [failedRadioLogos, setFailedRadioLogos] = useState<Set<string>>(() => new Set());
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [copiedLink, setCopiedLink] = useState(false);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [exportingPng, setExportingPng] = useState(false);
  const [tabsMenuOpen, setTabsMenuOpen] = useState(false);
  const exportMenuRef = useRef<HTMLDivElement | null>(null);
  const tabsMenuRef = useRef<HTMLDivElement | null>(null);
  const tabsScrollRef = useRef<HTMLDivElement | null>(null);
  const tabHoverScrollRef = useRef<number | null>(null);
  const contentScrollRef = useRef<HTMLDivElement | null>(null);
  const [tabScrollState, setTabScrollState] = useState({canPrev: false, canNext: false});

  // Always reset scroll position to top when switching country tabs or picking a different country
  useEffect(() => {
    contentScrollRef.current?.scrollTo({top: 0, behavior: 'auto'});
  }, [tab, selectedCcn3]);

  useEffect(() => {
    if (!exportMenuOpen && !tabsMenuOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (exportMenuOpen && exportMenuRef.current && !exportMenuRef.current.contains(target)) {
        setExportMenuOpen(false);
      }
      if (tabsMenuOpen && tabsMenuRef.current && !tabsMenuRef.current.contains(target)) {
        setTabsMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setExportMenuOpen(false);
        setTabsMenuOpen(false);
      }
    };
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [exportMenuOpen, tabsMenuOpen]);

  const allCountriesList = useMemo(() => Array.from(countriesByCca3.values()), [countriesByCca3]);

  const updateTabScrollState = useCallback(() => {
    const el = tabsScrollRef.current;
    if (!el) return;
    const maxScroll = el.scrollWidth - el.clientWidth;
    const scrolled = Math.abs(el.scrollLeft);
    const canPrev = scrolled > 4;
    const canNext = maxScroll > 4 && scrolled < maxScroll - 4;
    setTabScrollState((prev) =>
      prev.canPrev === canPrev && prev.canNext === canNext ? prev : {canPrev, canNext},
    );
  }, []);

  const stopTabHoverScroll = useCallback(() => {
    if (tabHoverScrollRef.current !== null) {
      window.clearInterval(tabHoverScrollRef.current);
      tabHoverScrollRef.current = null;
    }
  }, []);

  const startTabHoverScroll = useCallback(
    (direction: 'prev' | 'next') => {
      stopTabHoverScroll();
      const sign = isRtl ? -1 : 1;
      const step = direction === 'next' ? 14 * sign : -14 * sign;
      tabHoverScrollRef.current = window.setInterval(() => {
        const el = tabsScrollRef.current;
        if (!el) return;
        el.scrollLeft += step;
        updateTabScrollState();
      }, 24);
    },
    [isRtl, stopTabHoverScroll, updateTabScrollState],
  );

  useEffect(() => {
    return () => stopTabHoverScroll();
  }, [stopTabHoverScroll]);

  const scrollTabs = useCallback(
    (direction: 'prev' | 'next') => {
      const el = tabsScrollRef.current;
      if (!el) return;
      const sign = isRtl ? -1 : 1;
      const delta = direction === 'next' ? 180 * sign : -180 * sign;
      el.scrollBy({left: delta, behavior: 'smooth'});
    },
    [isRtl],
  );

  // Tick every second only while inspecting a live moving aircraft or vessel
  useEffect(() => {
    if (!selectedAircraft && !selectedVessel) return;
    setNowMs(Date.now());
    const id = globalThis.setInterval(() => setNowMs(Date.now()), 1000);
    return () => globalThis.clearInterval(id);
  }, [selectedAircraft, selectedVessel]);

  const country = useMemo(() => {
    if (!selectedCcn3) return null;
    const direct = countriesByCcn3.get(selectedCcn3) ?? countriesByCca3.get(selectedCcn3);
    if (direct) return direct;
    // Fallback lookup by polygon name (handles Kosovo, N. Cyprus, Somaliland, Antarctica, Russia aliases)
    const nameKey = (selectedCountryName ?? '').trim().toLowerCase();
    const aliasMap: Record<string, string> = {
      '901': 'XK',
      kosovo: 'XK',
      russia: 'RU',
      '643': 'RU',
      'united states of america': 'US',
      'dem. rep. congo': 'CD',
      'central african rep.': 'CF',
      's. sudan': 'SS',
      'dominican rep.': 'DO',
      'eq. guinea': 'GQ',
      'bosnia and herz.': 'BA',
      'falkland is.': 'FK',
      'solomon is.': 'SB',
      'w. sahara': 'EH',
      'n. cyprus': 'CY',
      somaliland: 'SO',
      'czechia': 'CZ',
      'eswatini': 'SZ',
      'north macedonia': 'MK',
      'côte d\'ivoire': 'CI',
    };
    const all = Array.from(countriesByCca3.values());
    const mappedIso2 = aliasMap[selectedCcn3] ?? aliasMap[nameKey];
    if (mappedIso2) {
      const byIso2 = all.find((c) => c.cca2 === mappedIso2);
      if (byIso2) return byIso2;
    }
    if (nameKey) {
      return (
        all.find(
          (c) =>
            c.nameCommon.toLowerCase() === nameKey ||
            c.nameOfficial.toLowerCase() === nameKey ||
            c.nameCommon.toLowerCase().includes(nameKey),
        ) ?? null
      );
    }
    return null;
  }, [countriesByCca3, countriesByCcn3, selectedCcn3, selectedCountryName]);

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
      selectedSatellite ||
      selectedHeritage ||
      selectedBiodiversity,
  );

  // Horizontal mouse-wheel scrolling + resize tracking for the single-row country tab strip
  useEffect(() => {
    const el = tabsScrollRef.current;
    if (!el || !selectedCcn3) return;
    const handleWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
      if (el.scrollWidth <= el.clientWidth) return;
      e.preventDefault();
      el.scrollLeft += isRtl ? -e.deltaY : e.deltaY;
    };
    el.addEventListener('wheel', handleWheel, {passive: false});
    const raf = requestAnimationFrame(updateTabScrollState);
    const ro = new ResizeObserver(updateTabScrollState);
    ro.observe(el);
    return () => {
      el.removeEventListener('wheel', handleWheel);
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [
    selectedCcn3,
    country,
    language,
    isRtl,
    updateTabScrollState,
    newsQuery.data?.length,
    radioQuery.data?.length,
    camerasQuery.data?.length,
  ]);

  const countryAlerts = useMemo(
    () =>
      computeCountryProximityAlerts({
        country,
        weather: weatherQuery.data,
        earthquakes,
        disasters,
      }),
    [country, weatherQuery.data, earthquakes, disasters],
  );

  if (!selectedCcn3 && !selectedAdminRegion && !selectedAircraft && !selectedVessel && !hasOverlayEntity) {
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

  const isPinnedCountry = country
    ? favoriteCountries.some((c) => c.cca2 === country.cca2)
    : false;

  const handleCopyDeepLink = async () => {
    if (!country) return;
    const url = buildAtlasShareUrl({
      countryIso2: country.cca2,
      tab,
      layers,
      projection,
      lat: mapView?.lat ?? country.latlng[0],
      lon: mapView?.lon ?? country.latlng[1],
      zoom: mapView?.zoom ?? 4.8,
    });
    const ok = await copyTextSafely(url);
    if (ok) {
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    }
  };

  const buildExportPayload = () => {
    const resolvedTheme: 'dark' | 'light' =
      theme === 'system'
        ? document.documentElement.classList.contains('dark')
          ? 'dark'
          : 'light'
        : theme;
    return {
      country: country!,
      language,
      capitalLabel: resolvedCapital,
      population: resolvedPopulation,
      areaKm2: resolvedArea,
      weather: weatherQuery.data,
      indicators: indicatorsQuery.data ?? [],
      summaryText: wd?.wikipediaSummary ?? null,
      localClock: country ? formatCountryLocalClock(country.timezones[0], isRtl) : null,
      headOfState: wd?.headOfState ?? null,
      governmentForm: wd?.governmentForm ?? null,
      drivingSide: wd?.drivingSide ?? null,
      inceptionDate: wd?.inceptionDate ?? null,
      theme: resolvedTheme,
    };
  };

  const activeAlertZone = favoriteCities[0]
    ? {
        lat: favoriteCities[0].lat,
        lon: favoriteCities[0].lon,
        label: isRtl && favoriteCities[0].nameAr ? favoriteCities[0].nameAr : favoriteCities[0].nameEn,
      }
    : country
      ? {
          lat: country.latlng[0],
          lon: country.latlng[1],
          label: isRtl ? country.nameArabic : country.nameCommon,
        }
      : null;

  return (
    <aside
      aria-label="Entity inspector"
      className="pointer-events-auto flex max-h-[calc(100dvh-8.75rem)] w-[calc(100vw-1.5rem)] max-w-[560px] flex-col overflow-hidden rounded-2xl border border-border bg-card text-card-foreground shadow-2xl sm:w-[520px] lg:w-[560px]"
    >
      {/* Overlay Point / Line Entities (Quake, Disaster, Satellites, Heritage, Biodiversity, Infrastructure) */}
      {hasOverlayEntity && (
        <OverlayEntityInspector
          earthquake={selectedEarthquake}
          disaster={selectedDisaster}
          airport={selectedAirport}
          port={selectedPort}
          powerPlant={selectedPowerPlant}
          cable={selectedCable}
          satellite={selectedSatellite}
          heritage={selectedHeritage}
          biodiversity={selectedBiodiversity}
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
            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={() => toggleTrackedAircraft(selectedAircraft, activeAlertZone)}
                title={
                  trackedAircraft.some(
                    (a) => a.hex.toLowerCase() === selectedAircraft.hex.toLowerCase(),
                  )
                    ? isRtl
                      ? 'إلغاء تثبيت تنبيه الطائرة'
                      : 'Unpin flight alert'
                    : isRtl
                      ? 'تثبيت وتنبيه عند الهبوط أو الاقتراب'
                      : 'Pin & alert on landing/zone'
                }
                aria-label="Pin aircraft alert"
                className="flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-amber-500/15 hover:text-amber-500 cursor-pointer"
              >
                <Star
                  className={cn(
                    'h-4 w-4',
                    trackedAircraft.some(
                      (a) => a.hex.toLowerCase() === selectedAircraft.hex.toLowerCase(),
                    ) && 'fill-amber-400 text-amber-500',
                  )}
                />
              </button>
              <button
                type="button"
                onClick={clearSelection}
                aria-label="Close"
                className="shrink-0 rounded-md p-1 text-muted-foreground hover:bg-accent hover:text-foreground cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="saqr-scroll flex-1 space-y-3.5 overflow-y-auto p-4">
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
            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={() => toggleTrackedVessel(selectedVessel, activeAlertZone)}
                title={
                  trackedVessels.some((v) => v.mmsi === selectedVessel.mmsi)
                    ? isRtl
                      ? 'إلغاء تثبيت تنبيه السفينة'
                      : 'Unpin vessel alert'
                    : isRtl
                      ? 'تثبيت وتنبيه عند دخول المنطقة'
                      : 'Pin & alert on entering zone'
                }
                aria-label="Pin vessel alert"
                className="flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-emerald-500/15 hover:text-emerald-500 cursor-pointer"
              >
                <Star
                  className={cn(
                    'h-4 w-4',
                    trackedVessels.some((v) => v.mmsi === selectedVessel.mmsi) &&
                      'fill-emerald-400 text-emerald-500',
                  )}
                />
              </button>
              <button
                type="button"
                onClick={clearSelection}
                aria-label="Close"
                className="shrink-0 rounded-md p-1 text-muted-foreground hover:bg-accent hover:text-foreground cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="saqr-scroll flex-1 space-y-3.5 overflow-y-auto p-4">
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

      {/* Selected ADM1 Province / Governorate Inspector */}
      {selectedAdminRegion && !hasOverlayEntity && !selectedAircraft && !selectedVessel && (
        <AdminRegionCard
          region={selectedAdminRegion}
          parentCountry={country}
          language={language}
          datasets={spatialDatasets ?? {earthquakes, disasters}}
          onBackToCountry={clearAdminRegion}
          onClose={clearSelection}
        />
      )}

      {/* Country Inspector */}
      {selectedCcn3 && !selectedAdminRegion && !hasOverlayEntity && !selectedAircraft && !selectedVessel && (() => {
        const localClock = country ? formatCountryLocalClock(country.timezones[0], isRtl) : null;
        const tabMeta: Array<{
          id: InspectorPanelTab;
          icon: React.ReactNode;
          activeCls: string;
          count?: number;
        }> = [
          {
            id: 'info',
            icon: <Globe2 className="h-3.5 w-3.5" aria-hidden="true" />,
            activeCls: 'text-sky-600 dark:text-sky-400',
          },
          {
            id: 'weather',
            icon: <CloudSun className="h-3.5 w-3.5" aria-hidden="true" />,
            activeCls: 'text-sky-500 dark:text-cyan-300',
          },
          {
            id: 'prayer',
            icon: <MoonStar className="h-3.5 w-3.5" aria-hidden="true" />,
            activeCls: 'text-emerald-600 dark:text-emerald-400',
          },
          {
            id: 'onthisday',
            icon: <History className="h-3.5 w-3.5" aria-hidden="true" />,
            activeCls: 'text-indigo-600 dark:text-indigo-400',
          },
          {
            id: 'travel',
            icon: <PlaneTakeoff className="h-3.5 w-3.5" aria-hidden="true" />,
            activeCls: 'text-amber-600 dark:text-amber-400',
          },
          {
            id: 'economy',
            icon: <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />,
            activeCls: 'text-teal-600 dark:text-teal-400',
          },
          {
            id: 'military',
            icon: <Shield className="h-3.5 w-3.5" aria-hidden="true" />,
            activeCls: 'text-slate-700 dark:text-sky-300',
          },
          {
            id: 'books',
            icon: <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />,
            activeCls: 'text-indigo-500 dark:text-indigo-400',
          },
          {
            id: 'heritage',
            icon: <Landmark className="h-3.5 w-3.5" aria-hidden="true" />,
            activeCls: 'text-amber-600 dark:text-amber-400',
          },
          {
            id: 'infra',
            icon: <Building2 className="h-3.5 w-3.5" aria-hidden="true" />,
            activeCls: 'text-cyan-600 dark:text-cyan-400',
          },
          {
            id: 'food',
            icon: <UtensilsCrossed className="h-3.5 w-3.5" aria-hidden="true" />,
            activeCls: 'text-amber-500 dark:text-amber-400',
          },
          {
            id: 'videos',
            icon: <Video className="h-3.5 w-3.5" aria-hidden="true" />,
            activeCls: 'text-rose-500 dark:text-rose-400',
          },
          {
            id: 'news',
            icon: <Newspaper className="h-3.5 w-3.5" aria-hidden="true" />,
            activeCls: 'text-rose-600 dark:text-rose-400',
            count: newsQuery.data && newsQuery.data.length > 0 ? newsQuery.data.length : undefined,
          },
          {
            id: 'radio',
            icon: <Radio className="h-3.5 w-3.5" aria-hidden="true" />,
            activeCls: 'text-cyan-600 dark:text-cyan-400',
            count: radioQuery.data && radioQuery.data.length > 0 ? radioQuery.data.length : undefined,
          },
          {
            id: 'cameras',
            icon: <Camera className="h-3.5 w-3.5" aria-hidden="true" />,
            activeCls: 'text-purple-600 dark:text-purple-400',
            count:
              camerasQuery.data && camerasQuery.data.length > 0 ? camerasQuery.data.length : undefined,
          },
        ];

        const tabGroups: Array<{label: string; ids: InspectorPanelTab[]}> = [
          {
            label: isRtl ? 'الأساسيات' : 'Profile',
            ids: ['info', 'weather', 'prayer', 'economy', 'military'],
          },
          {
            label: isRtl ? 'الثقافة والمعالم' : 'Culture & Places',
            ids: ['books', 'heritage', 'infra', 'food', 'onthisday', 'videos'],
          },
          {
            label: isRtl ? 'المباشر والسفر' : 'Live & Travel',
            ids: ['travel', 'news', 'radio', 'cameras'],
          },
        ];
        const tabMetaMap = new Map(tabMeta.map((item) => [item.id, item]));

        const jumpToSection = (sectionId: string) => {
          const target = contentScrollRef.current?.querySelector(`#${sectionId}`);
          target?.scrollIntoView({behavior: 'smooth', block: 'start'});
        };

        return (
          <>
            {/* Refined Country Hero Header (overflow kept on inner backdrop so export & tab menus never clip) */}
            <header className="relative z-30 shrink-0 border-b border-border bg-card px-4 py-3">
              {country?.flagPng && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 overflow-hidden"
                >
                  <img
                    src={country.flagPng}
                    alt=""
                    referrerPolicy="no-referrer"
                    className="h-full w-full scale-125 object-cover opacity-[0.12] blur-2xl dark:opacity-[0.18]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-card via-card/88 to-card/65" />
                </div>
              )}

              <div className="relative flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  {country?.flagPng ? (
                    <img
                      src={country.flagPng}
                      alt={country.flagAlt}
                      referrerPolicy="no-referrer"
                      className="h-11 w-[66px] shrink-0 rounded-lg border border-black/10 object-cover shadow-md dark:border-white/15"
                    />
                  ) : (
                    <div className="flex h-11 w-[66px] shrink-0 items-center justify-center rounded-lg border border-border bg-muted text-muted-foreground">
                      <Globe2 className="h-5 w-5" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="flex min-w-0 items-baseline gap-1.5">
                      <h2
                        title={country ? `${country.cca2} / ${country.cca3}` : undefined}
                        className="truncate font-display text-base leading-snug font-bold tracking-tight text-foreground"
                      >
                        {country
                          ? isRtl
                            ? country.nameArabic
                            : country.nameCommon
                          : countriesLoading
                            ? s.loadingCountry
                            : selectedCcn3}
                      </h2>
                      {country?.cca2 && (
                        <span
                          dir="ltr"
                          className="shrink-0 font-mono text-[10.5px] font-medium text-muted-foreground"
                        >
                          {country.cca2}
                        </span>
                      )}
                    </div>
                    {country && (
                      <p className="mt-0.5 flex min-w-0 items-center gap-1 truncate text-[11.5px] leading-tight text-muted-foreground">
                        {resolvedCapital !== '—' && (
                          <bdi className="truncate font-medium text-foreground/85">
                            {resolvedCapital}
                          </bdi>
                        )}
                        {resolvedCapital !== '—' && (
                          <span aria-hidden="true" className="opacity-50">
                            ·
                          </span>
                        )}
                        <bdi className="truncate">
                          {isRtl ? country.nameCommon : wd?.continentLocalized || country.region}
                        </bdi>
                        {localClock && (
                          <>
                            <span aria-hidden="true" className="opacity-50">
                              ·
                            </span>
                            <span
                              dir="ltr"
                              className="inline-flex shrink-0 items-center gap-0.5 font-mono text-[10.5px] text-foreground/80 tabular-nums"
                            >
                              <Clock className="h-2.5 w-2.5 text-primary" aria-hidden="true" />
                              {localClock}
                            </span>
                          </>
                        )}
                      </p>
                    )}
                  </div>
                </div>

                {/* Compact Icon-Only Header Actions + Close */}
                <div className="relative flex shrink-0 items-center gap-0.5">
                  {country && (
                    <>
                      <button
                        type="button"
                        onClick={() => toggleFavoriteCountry(country)}
                        title={
                          isPinnedCountry
                            ? isRtl
                              ? 'إزالة من المفضلة'
                              : 'Remove from saved'
                            : isRtl
                              ? 'حفظ في المفضلة'
                              : 'Save to favorites'
                        }
                        aria-label={isPinnedCountry ? 'Remove favorite' : 'Add favorite'}
                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-amber-500/12 hover:text-amber-500 cursor-pointer"
                      >
                        <Star
                          className={cn(
                            'h-3.5 w-3.5',
                            isPinnedCountry && 'fill-amber-400 text-amber-500',
                          )}
                          aria-hidden="true"
                        />
                      </button>
                      <button
                        type="button"
                        onClick={() => requestFlyTo(country.latlng[1], country.latlng[0], 4.6)}
                        title={s.flyTo}
                        aria-label={s.flyTo}
                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-primary transition-colors hover:bg-primary/12 cursor-pointer"
                      >
                        <Crosshair className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => openCompare(country.cca2)}
                        title={isRtl ? 'مقارنة الدول' : 'Compare countries'}
                        aria-label={isRtl ? 'مقارنة الدول' : 'Compare countries'}
                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground cursor-pointer"
                      >
                        <Scale className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={handleCopyDeepLink}
                        title={
                          copiedLink
                            ? isRtl
                              ? 'تم نسخ الرابط!'
                              : 'Link copied!'
                            : isRtl
                              ? 'مشاركة رابط مباشر'
                              : 'Copy deep link'
                        }
                        aria-label={isRtl ? 'مشاركة رابط مباشر' : 'Copy deep link'}
                        className={cn(
                          'flex h-7 w-7 shrink-0 items-center justify-center rounded-md transition-colors cursor-pointer',
                          copiedLink
                            ? 'bg-emerald-500/15 text-emerald-500'
                            : 'text-muted-foreground hover:bg-accent hover:text-foreground',
                        )}
                      >
                        {copiedLink ? (
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                      </button>
                      <div ref={exportMenuRef} className="relative">
                        <button
                          type="button"
                          onClick={() => setExportMenuOpen((p) => !p)}
                          title={isRtl ? 'تصدير ملخص الدولة' : 'Export country summary'}
                          aria-label={isRtl ? 'تصدير' : 'Export'}
                          aria-expanded={exportMenuOpen}
                          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground cursor-pointer"
                        >
                          <Download className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        {exportMenuOpen && (
                          <div className="absolute end-0 top-8 z-50 w-44 overflow-hidden rounded-lg border border-border bg-popover p-1 shadow-xl">
                            <button
                              type="button"
                              disabled={exportingPng}
                              onClick={async () => {
                                setExportingPng(true);
                                try {
                                  await exportCountryPng(buildExportPayload());
                                } finally {
                                  setExportingPng(false);
                                  setExportMenuOpen(false);
                                }
                              }}
                              className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-xs text-foreground transition-colors hover:bg-accent cursor-pointer disabled:opacity-60"
                            >
                              <ImageIcon className="h-3.5 w-3.5 text-sky-500" aria-hidden="true" />
                              <span>{isRtl ? 'حفظ كصورة PNG' : 'Save as PNG Card'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                exportCountryPdf(buildExportPayload());
                                setExportMenuOpen(false);
                              }}
                              className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-xs text-foreground transition-colors hover:bg-accent cursor-pointer"
                            >
                              <FileText className="h-3.5 w-3.5 text-rose-500" aria-hidden="true" />
                              <span>{isRtl ? 'طباعة / حفظ PDF' : 'Print / Save PDF'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                exportCountryCsv(buildExportPayload());
                                setExportMenuOpen(false);
                              }}
                              className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-xs text-foreground transition-colors hover:bg-accent cursor-pointer"
                            >
                              <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" />
                              <span>{isRtl ? 'تنزيل بيانات CSV' : 'Download CSV'}</span>
                            </button>
                          </div>
                        )}
                      </div>
                      {country.googleMapsUrl && (
                        <a
                          href={country.googleMapsUrl}
                          target="_blank"
                          rel="noreferrer"
                          title={s.openInMaps}
                          aria-label={s.openInMaps}
                          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                        >
                          <ExternalLink className="h-3.5 w-3.5 rtl:-scale-x-100" aria-hidden="true" />
                        </a>
                      )}
                      <span aria-hidden="true" className="mx-1 h-4 w-px bg-border/85" />
                    </>
                  )}
                  <button
                    type="button"
                    onClick={clearSelection}
                    title={isRtl ? 'إغلاق' : 'Close'}
                    aria-label="Close"
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </header>

            {country && (
              <>
                {/* Single-Row Scrollable Underline Tabs + Pinned Grouped "All Tabs" Overview Menu */}
                <nav
                  aria-label={isRtl ? 'أقسام معلومات الدولة' : 'Country sections'}
                  className="relative z-20 flex shrink-0 items-center border-b border-border bg-card"
                >
                  <div className="relative flex min-w-0 flex-1 items-center">
                    {tabScrollState.canPrev && (
                      <button
                        type="button"
                        onClick={() => scrollTabs('prev')}
                        onMouseEnter={() => startTabHoverScroll('prev')}
                        onMouseLeave={stopTabHoverScroll}
                        onPointerUp={stopTabHoverScroll}
                        onBlur={stopTabHoverScroll}
                        aria-label={isRtl ? 'الأقسام السابقة' : 'Previous sections'}
                        className="absolute inset-y-0 start-0 z-10 flex w-8 items-center justify-start bg-gradient-to-r rtl:bg-gradient-to-l from-card via-card/95 to-transparent ps-1 text-muted-foreground transition-colors hover:text-foreground cursor-pointer"
                      >
                        {isRtl ? (
                          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                      </button>
                    )}

                    <div
                      ref={tabsScrollRef}
                      role="tablist"
                      onScroll={updateTabScrollState}
                      onKeyDown={(e) => {
                        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
                        e.preventDefault();
                        const idx = tabMeta.findIndex((item) => item.id === tab);
                        if (idx === -1) return;
                        const moveForward = isRtl ? e.key === 'ArrowLeft' : e.key === 'ArrowRight';
                        const nextIdx = (idx + (moveForward ? 1 : -1) + tabMeta.length) % tabMeta.length;
                        setTab(tabMeta[nextIdx].id);
                      }}
                      className="no-scrollbar flex flex-1 items-center gap-0.5 overflow-x-auto px-2"
                    >
                      {tabMeta.map((item) => {
                        const isActive = tab === item.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            role="tab"
                            aria-selected={isActive}
                            onClick={(e) => {
                              setTab(item.id);
                              setTabsMenuOpen(false);
                              e.currentTarget.scrollIntoView({
                                inline: 'nearest',
                                block: 'nearest',
                                behavior: 'smooth',
                              });
                            }}
                            className={cn(
                              'group relative inline-flex h-10 shrink-0 items-center gap-1.5 border-b-2 px-2.5 text-xs font-medium whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 cursor-pointer',
                              isActive
                                ? 'border-primary text-foreground'
                                : 'border-transparent text-muted-foreground hover:border-border hover:text-foreground',
                            )}
                          >
                            <span
                              className={cn(
                                'shrink-0 transition-colors',
                                isActive
                                  ? item.activeCls
                                  : 'text-muted-foreground group-hover:text-foreground',
                              )}
                            >
                              {item.icon}
                            </span>
                            <span>{s.tabs[item.id]}</span>
                            {typeof item.count === 'number' && (
                              <span
                                dir="ltr"
                                className={cn(
                                  'font-mono text-[10px] leading-none tabular-nums',
                                  isActive ? 'text-primary' : 'text-muted-foreground/85',
                                )}
                              >
                                {item.count}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>

                    {tabScrollState.canNext && (
                      <button
                        type="button"
                        onClick={() => scrollTabs('next')}
                        onMouseEnter={() => startTabHoverScroll('next')}
                        onMouseLeave={stopTabHoverScroll}
                        onPointerUp={stopTabHoverScroll}
                        onBlur={stopTabHoverScroll}
                        aria-label={isRtl ? 'المزيد من الأقسام' : 'More sections'}
                        className="absolute inset-y-0 end-0 z-10 flex w-8 items-center justify-end bg-gradient-to-l rtl:bg-gradient-to-r from-card via-card/95 to-transparent pe-1 text-muted-foreground transition-colors hover:text-foreground cursor-pointer"
                      >
                        {isRtl ? (
                          <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                      </button>
                    )}
                  </div>

                  {/* Pinned "All Tabs" Quick Switcher Grid Popover */}
                  <div ref={tabsMenuRef} className="relative shrink-0 border-s border-border bg-card px-1">
                    <button
                      type="button"
                      onClick={() => setTabsMenuOpen((prev) => !prev)}
                      title={isRtl ? 'عرض جميع التبويبات' : 'All tabs menu'}
                      aria-label={isRtl ? 'عرض جميع التبويبات' : 'All tabs menu'}
                      aria-expanded={tabsMenuOpen}
                      className={cn(
                        'flex h-8 w-8 items-center justify-center rounded-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 cursor-pointer',
                        tabsMenuOpen
                          ? 'bg-primary/15 text-primary'
                          : 'text-muted-foreground hover:bg-accent hover:text-foreground',
                      )}
                    >
                      <LayoutGrid className="h-4 w-4" aria-hidden="true" />
                    </button>

                    {tabsMenuOpen && (
                      <div className="saqr-scroll overscroll-contain absolute end-0 top-10 z-50 max-h-[min(420px,calc(100dvh-16rem))] w-[min(90vw,340px)] space-y-3 overflow-y-auto rounded-xl border border-border bg-popover p-3.5 shadow-2xl">
                        <div className="flex items-center justify-between border-b border-border/70 pb-2">
                          <p className="text-xs font-semibold text-foreground">
                            {isRtl ? 'التنقل السريع بين الأقسام' : 'Jump to Section'}
                          </p>
                          <span className="font-mono text-[10.5px] text-muted-foreground tabular-nums">
                            {tabMeta.length}
                          </span>
                        </div>
                        {tabGroups.map((group) => (
                          <div key={group.label} className="space-y-1.5">
                            <p className="text-[10.5px] font-medium text-muted-foreground">
                              {group.label}
                            </p>
                            <div className="grid grid-cols-2 gap-1.5">
                              {group.ids.map((id) => {
                                const meta = tabMetaMap.get(id);
                                if (!meta) return null;
                                const active = tab === id;
                                return (
                                  <button
                                    key={id}
                                    type="button"
                                    onClick={() => {
                                      setTab(id);
                                      setTabsMenuOpen(false);
                                    }}
                                    className={cn(
                                      'flex items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-start text-xs font-medium transition-colors cursor-pointer',
                                      active
                                        ? 'border-primary/60 bg-primary/10 text-foreground'
                                        : 'border-border/70 bg-background/50 text-foreground/85 hover:border-border hover:bg-accent',
                                    )}
                                  >
                                    <span className="flex min-w-0 items-center gap-1.5">
                                      <span className={cn('shrink-0', active ? meta.activeCls : 'text-muted-foreground')}>
                                        {meta.icon}
                                      </span>
                                      <span className="truncate">{s.tabs[id]}</span>
                                    </span>
                                    {typeof meta.count === 'number' && (
                                      <span dir="ltr" className="font-mono text-[10px] text-muted-foreground tabular-nums">
                                        {meta.count}
                                      </span>
                                    )}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </nav>

                <div ref={contentScrollRef} className="saqr-scroll flex-1 overflow-y-auto px-4 py-4 sm:px-5">
                  {/* Tab 1: Complete Country Profile */}
                  {tab === 'info' && (
                    <div className="space-y-4">
                      {/* Nearby Live Hazard / Dust / Weather Alerts */}
                      {countryAlerts.length > 0 && (
                        <CountryAlertStrip alerts={countryAlerts} language={language} />
                      )}

                      {/* Key Metrics 4-Column Responsive Strip */}
                      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                        <StatTile
                          label={s.population}
                          value={resolvedPopulation ? formatCompactNumber(resolvedPopulation) : '—'}
                          icon={<Users className="h-3.5 w-3.5 text-sky-500 dark:text-sky-400" aria-hidden="true" />}
                        />
                        <StatTile
                          label={s.area}
                          value={resolvedArea ? formatArea(resolvedArea) : '—'}
                          icon={<Maximize2 className="h-3.5 w-3.5 text-emerald-500 dark:text-emerald-400" aria-hidden="true" />}
                        />
                        <StatTile
                          label={s.indicatorLabels.gdp}
                          value={gdpMetric?.value ? `$${formatCompactNumber(gdpMetric.value)}` : '—'}
                          icon={<TrendingUp className="h-3.5 w-3.5 text-amber-500 dark:text-amber-400" aria-hidden="true" />}
                        />
                        <StatTile
                          label={s.drivingSide}
                          value={wd?.drivingSide ?? (wikidataQuery.isLoading ? '…' : '—')}
                          icon={<CarFront className="h-3.5 w-3.5 text-cyan-500 dark:text-cyan-400" aria-hidden="true" />}
                        />
                      </div>

                      {/* Subtle In-Tab Section Jump Bar */}
                      <div
                        aria-label={isRtl ? 'القفز إلى قسم' : 'Jump to section'}
                        className="no-scrollbar flex items-center gap-1 overflow-x-auto rounded-lg border border-border/70 bg-muted/35 p-1"
                      >
                        {[
                          {id: 'country-sec-leadership', label: isRtl ? 'القيادة' : 'Leadership'},
                          {id: 'country-sec-symbols', label: isRtl ? 'الرموز' : 'Symbols'},
                          {id: 'country-sec-demographics', label: isRtl ? 'السكان' : 'Demographics'},
                          {id: 'country-sec-profile', label: isRtl ? 'البيانات' : 'Facts'},
                        ].map((sec) => (
                          <button
                            key={sec.id}
                            type="button"
                            onClick={() => jumpToSection(sec.id)}
                            className="shrink-0 rounded-md px-2.5 py-1 text-[11px] font-medium text-muted-foreground whitespace-nowrap transition-colors hover:bg-card hover:text-foreground hover:shadow-xs cursor-pointer"
                          >
                            {sec.label}
                          </button>
                        ))}
                      </div>

                      {/* Wikimedia Commons Country Photography Slider */}
                      <CountryPhotoSlider country={country} language={language} />

                      {/* Wikipedia Summary */}
                      {wd?.wikipediaSummary && (
                        <section className="space-y-2 border-b border-border/70 pb-4">
                          <p className="text-[13px] leading-6 text-foreground/90">
                            {wd.wikipediaSummary}
                          </p>
                          {wd.wikipediaUrl && (
                            <a
                              href={wd.wikipediaUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                            >
                              {s.wikipediaLink}
                              <ArrowUpRight className="h-3.5 w-3.5 rtl:-scale-x-100" />
                            </a>
                          )}
                        </section>
                      )}

                      {/* Leadership & Governance Highlight */}
                      <section id="country-sec-leadership" className="scroll-mt-3 space-y-2.5 border-b border-border/70 pb-4">
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                          <UserCheck className="h-4 w-4 text-primary" aria-hidden="true" />
                          <span>{s.leadershipSectionTitle}</span>
                        </div>

                        {wikidataQuery.isLoading && (
                          <div className="space-y-2">
                            <div className="h-4 w-3/4 animate-pulse rounded bg-muted" />
                            <div className="h-4 w-1/2 animate-pulse rounded bg-muted" />
                          </div>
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

                    {/* National Symbols, Highest Peak, Lowest Point & Longest Rivers */}
                    <div id="country-sec-symbols" className="scroll-mt-3">
                      <CountrySymbolsSection
                        country={country}
                        language={language}
                        fallbackCoatOfArms={wd?.coatOfArmsUrl}
                        fallbackMotto={wd?.motto}
                      />
                    </div>

                    {/* Population & Demographics Breakdown */}
                    <div id="country-sec-demographics" className="scroll-mt-3">
                      <CountryDemographicsSection iso2={country.cca2} language={language} />
                    </div>

                    {/* Detailed Open-Source Profile */}
                    <section id="country-sec-profile" className="scroll-mt-3 space-y-2">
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

                    {/* Neighboring Countries (with flags!) */}
                    <section className="space-y-2.5 border-t border-border/70 pt-4">
                      <p className="text-xs font-semibold text-foreground">{s.borders}</p>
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
                                    selectCountry(neighbor.ccn3, 'info', neighbor.nameCommon);
                                    requestFlyTo(neighbor.latlng[1], neighbor.latlng[0], 4.2);
                                  }
                                }}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-border/80 bg-background/60 px-2.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-primary/60 hover:bg-accent cursor-pointer"
                              >
                                {neighbor.flagPng && (
                                  <img
                                    src={neighbor.flagPng}
                                    alt=""
                                    referrerPolicy="no-referrer"
                                    className="h-3 w-4 shrink-0 rounded-[2px] border border-black/10 object-cover dark:border-white/10"
                                  />
                                )}
                                <span>{isRtl ? neighbor.nameArabic : neighbor.nameCommon}</span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </section>

                    {/* Balanced 2x4 Shortcuts Grid */}
                    <div className="grid grid-cols-2 gap-2.5 border-t border-border/70 pt-4">
                      <button
                        type="button"
                        onClick={() => setTab('heritage')}
                        className="flex items-center justify-between gap-2 rounded-xl border border-border/80 bg-muted/40 px-3 py-2.5 text-start transition-colors hover:border-amber-500/40 hover:bg-amber-500/10 cursor-pointer"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-foreground">{s.tabs.heritage}</p>
                          <p className="text-[10.5px] text-muted-foreground">UNESCO</p>
                        </div>
                        <Landmark className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setTab('infra')}
                        className="flex items-center justify-between gap-2 rounded-xl border border-border/80 bg-muted/40 px-3 py-2.5 text-start transition-colors hover:border-cyan-500/40 hover:bg-cyan-500/10 cursor-pointer"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-foreground">{s.tabs.infra}</p>
                          <p className="text-[10.5px] text-muted-foreground">
                            {isRtl ? 'مطارات · موانئ · طاقة' : 'Air · Sea · Power'}
                          </p>
                        </div>
                        <Building2 className="h-4 w-4 shrink-0 text-cyan-600 dark:text-cyan-400" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setTab('radio')}
                        className="flex items-center justify-between gap-2 rounded-xl border border-border/80 bg-muted/40 px-3 py-2.5 text-start transition-colors hover:border-cyan-500/40 hover:bg-cyan-500/10 cursor-pointer"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-foreground">{s.tabs.radio}</p>
                          <p className="font-mono text-[10.5px] text-muted-foreground tabular-nums">
                            {radioQuery.data ? radioQuery.data.length : '—'}
                          </p>
                        </div>
                        <Radio className="h-4 w-4 shrink-0 text-cyan-600 dark:text-cyan-400" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setTab('cameras')}
                        className="flex items-center justify-between gap-2 rounded-xl border border-border/80 bg-muted/40 px-3 py-2.5 text-start transition-colors hover:border-purple-500/40 hover:bg-purple-500/10 cursor-pointer"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-foreground">{s.tabs.cameras}</p>
                          <p className="font-mono text-[10.5px] text-muted-foreground tabular-nums">
                            {camerasQuery.data ? camerasQuery.data.length : '—'}
                          </p>
                        </div>
                        <Camera className="h-4 w-4 shrink-0 text-purple-600 dark:text-purple-400" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setTab('books')}
                        className="flex items-center justify-between gap-2 rounded-xl border border-border/80 bg-muted/40 px-3 py-2.5 text-start transition-colors hover:border-indigo-500/40 hover:bg-indigo-500/10 cursor-pointer"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-foreground">{s.tabs.books}</p>
                          <p className="text-[10.5px] text-muted-foreground">Open Library</p>
                        </div>
                        <BookOpen className="h-4 w-4 shrink-0 text-indigo-500 dark:text-indigo-400" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setTab('food')}
                        className="flex items-center justify-between gap-2 rounded-xl border border-border/80 bg-muted/40 px-3 py-2.5 text-start transition-colors hover:border-amber-500/40 hover:bg-amber-500/10 cursor-pointer"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-foreground">{s.tabs.food}</p>
                          <p className="text-[10.5px] text-muted-foreground">
                            Wikipedia · TheMealDB
                          </p>
                        </div>
                        <UtensilsCrossed className="h-4 w-4 shrink-0 text-amber-500 dark:text-amber-400" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setTab('videos')}
                        className="flex items-center justify-between gap-2 rounded-xl border border-border/80 bg-muted/40 px-3 py-2.5 text-start transition-colors hover:border-rose-500/40 hover:bg-rose-500/10 cursor-pointer"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-foreground">{s.tabs.videos}</p>
                          <p className="text-[10.5px] text-muted-foreground">
                            {isRtl ? 'وثائقي · يوتيوب' : 'Docs · YouTube'}
                          </p>
                        </div>
                        <Video className="h-4 w-4 shrink-0 text-rose-500 dark:text-rose-400" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => useAtlasStore.getState().toggleLayer('adminBoundaries')}
                        className="flex items-center justify-between gap-2 rounded-xl border border-border/80 bg-muted/40 px-3 py-2.5 text-start transition-colors hover:border-sky-500/40 hover:bg-sky-500/10 cursor-pointer"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-foreground">
                            {isRtl ? 'حدود المحافظات' : 'Provinces (ADM1)'}
                          </p>
                          <p className="text-[10.5px] text-muted-foreground">
                            geoBoundaries
                          </p>
                        </div>
                        <MapIcon className="h-4 w-4 shrink-0 text-sky-500 dark:text-sky-400" aria-hidden="true" />
                      </button>
                    </div>

                    <p className="text-[11px] text-muted-foreground">{s.openDataSourceNote}</p>
                  </div>
                )}

                {/* Dedicated Weather, 7-Day Forecast & Monthly Climate Tab */}
                {tab === 'weather' && (
                  <div className="space-y-4">
                    <CountryWeatherCard
                      weather={weatherQuery.data}
                      loading={weatherQuery.isLoading}
                      language={language}
                      expanded
                    />
                    <CountryMonthlyClimateCard country={country} language={language} />
                    <p className="text-[11px] text-muted-foreground">
                      {isRtl
                        ? 'الطقس وجودة الهواء وتوقعات 7 أيام والأرشيف المناخي الشهري من Open-Meteo (مفتوحة وبدون مفتاح API).'
                        : 'Live weather, air quality, 7-day forecast, and monthly climate archive powered by Open-Meteo.'}
                    </p>
                  </div>
                )}

                {/* Tab 2: Economy & Development Indicators with Inline 10-Year Sparklines */}
                {tab === 'economy' && (
                  <div className="space-y-5">
                    {indicatorsQuery.isLoading && (
                      <p className="py-6 text-center text-xs text-muted-foreground">
                        {s.indicatorsLoading}
                      </p>
                    )}

                    {!indicatorsQuery.isLoading && (
                      <>
                        {/* Featured 10-Year Trend Sparklines: GDP Growth & Inflation */}
                        <section className="space-y-2.5">
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="flex items-center gap-1.5 font-semibold text-foreground">
                              <TrendingUp className="h-4 w-4 text-emerald-500" aria-hidden="true" />
                              <span>
                                {isRtl
                                  ? 'اتجاهات النمو والتضخم (آخر 10 سنوات)'
                                  : 'Growth & Inflation Trends (10-Year)'}
                              </span>
                            </span>
                            <span className="text-[10.5px] text-muted-foreground">
                              {isRtl ? 'مرّر لقراءة السنة' : 'Hover for year'}
                            </span>
                          </div>
                          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                            <EconomyTrendCard
                              label={s.indicatorLabels.gdpGrowth}
                              metric={economyMetrics.find((m) => m.labelKey === 'gdpGrowth')}
                              isRtl={isRtl}
                              color="#10b981"
                            />
                            <EconomyTrendCard
                              label={s.indicatorLabels.inflation}
                              metric={economyMetrics.find((m) => m.labelKey === 'inflation')}
                              isRtl={isRtl}
                              color="#f59e0b"
                              invertTrendColor
                            />
                          </div>
                        </section>

                        <section className="space-y-2.5 border-t border-border/70 pt-4">
                          <p className="text-xs font-semibold text-foreground">
                            {s.economySectionTitle}
                          </p>
                          <div className="grid grid-cols-2 gap-2.5">
                            {economyMetrics.map((metric) => {
                              const invert =
                                metric.labelKey === 'inflation' ||
                                metric.labelKey === 'unemployment';
                              const accent =
                                metric.labelKey === 'gdp' || metric.labelKey === 'gdpPerCapita'
                                  ? '#0ea5e9'
                                  : invert
                                    ? '#f59e0b'
                                    : '#10b981';
                              return (
                                <div
                                  key={metric.id}
                                  className="flex flex-col justify-between gap-2 rounded-xl border border-border/80 bg-background/50 p-3"
                                >
                                  <div>
                                    <p className="text-[11px] text-muted-foreground">
                                      {s.indicatorLabels[metric.labelKey]}
                                    </p>
                                    <div className="mt-1 flex items-baseline justify-between gap-2">
                                      <p
                                        dir="ltr"
                                        className="font-mono text-sm font-bold text-foreground tabular-nums"
                                      >
                                        {formatIndicator(metric.value, metric.unit)}
                                      </p>
                                      <p className="font-mono text-[10px] text-muted-foreground/80">
                                        {metric.year ?? '—'}
                                      </p>
                                    </div>
                                  </div>
                                  {metric.history && metric.history.length >= 2 && (
                                    <MiniSparkline
                                      data={metric.history}
                                      unit={metric.unit}
                                      color={accent}
                                      height={28}
                                      invertTrendColor={invert}
                                    />
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </section>

                        <section className="space-y-2 border-t border-border/70 pt-4">
                          <p className="text-xs font-semibold text-foreground">
                            {s.socialSectionTitle}
                          </p>
                          <dl className="divide-y divide-border/70 text-xs">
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
                                {metric.history && metric.history.length >= 2 && (
                                  <div className="w-24 shrink-0">
                                    <MiniSparkline
                                      data={metric.history}
                                      unit={metric.unit}
                                      color="#38bdf8"
                                      height={24}
                                    />
                                  </div>
                                )}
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

                    <CountryEducationHealthCard iso2={country.cca2} language={language} />
                    <CountryUniversitiesCard iso2={country.cca2} language={language} />

                    <p className="border-t border-border pt-3 text-[11px] text-muted-foreground">
                      {s.indicatorsSource}
                    </p>
                  </div>
                )}

                {/* Tab: Prayer Times per City/Region + Dual Timezone Calculator */}
                {tab === 'prayer' && (
                  <CountryPrayerTab
                    country={country}
                    allCountries={allCountriesList}
                    language={language}
                  />
                )}

                {/* Tab: On This Day (Wikipedia Historical Events) + Wikidata Timeline */}
                {tab === 'onthisday' && (
                  <div className="space-y-5">
                    <CountryOnThisDayTab country={country} language={language} />
                    <CountryTimelineCard country={country} language={language} />
                  </div>
                )}

                {/* Tab: Travel Essentials, Public Holidays & Live Exchange Rates */}
                {tab === 'travel' && (
                  <div className="space-y-4">
                    <CountryTravelEssentialsCard
                      country={country}
                      drivingSide={wd?.drivingSide}
                      language={language}
                    />
                    <CountryTravelTab country={country} language={language} />
                  </div>
                )}

                {/* Dedicated Tab: Military & Defense */}
                {tab === 'military' && (
                  <CountryMilitarySection country={country} language={language} standalone />
                )}

                {/* Dedicated Tab: Books & Literature (Open Library) */}
                {tab === 'books' && (
                  <CountryBooksSection country={country} language={language} standalone />
                )}

                {/* Dedicated Tab: UNESCO World Heritage Sites */}
                {tab === 'heritage' && (
                  <CountryHeritageSection country={country} language={language} standalone />
                )}

                {/* Dedicated Tab: Airports, Seaports & Power Plants */}
                {tab === 'infra' && (
                  <CountryInfrastructureSection country={country} language={language} standalone />
                )}

                {/* Tab: Traditional Cuisine & Recipes (TheMealDB) */}
                {tab === 'food' && (
                  <CountryFoodTab country={country} language={language} />
                )}

                {/* Tab: Videos & Documentaries (Wikimedia Commons + Internet Archive + YouTube) */}
                {tab === 'videos' && (
                  <CountryVideosTab country={country} language={language} />
                )}

                {/* Tab: Country Open-Source News (GDELT DOC 2.0) */}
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

                    <ul className="space-y-2">
                      {filteredStations.map((st) => {
                        const isCurrent = playingStation?.stationuuid === st.stationuuid;
                        const hasLogo = Boolean(
                          st.favicon &&
                            /^https?:\/\//i.test(st.favicon.trim()) &&
                            !failedRadioLogos.has(st.stationuuid),
                        );
                        const metaLine = [
                          st.state || st.language,
                          st.codec ? st.codec.toUpperCase() : '',
                          st.bitrate > 0 ? `${st.bitrate} kbps` : '',
                        ]
                          .filter(Boolean)
                          .join(' · ');

                        return (
                          <li
                            key={st.stationuuid}
                            className={cn(
                              'group flex items-center gap-3 rounded-xl border p-2.5 transition-all',
                              isCurrent
                                ? 'border-primary/60 bg-primary/8 shadow-xs'
                                : 'border-border/80 bg-card/65 hover:border-border hover:bg-accent/50',
                            )}
                          >
                            {/* Station Logo with clean fallback */}
                            <div className="relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border/70 bg-muted/70">
                              {hasLogo ? (
                                <img
                                  src={st.favicon}
                                  alt=""
                                  loading="lazy"
                                  referrerPolicy="no-referrer"
                                  onError={() =>
                                    setFailedRadioLogos((prev) => {
                                      const next = new Set(prev);
                                      next.add(st.stationuuid);
                                      return next;
                                    })
                                  }
                                  className="h-full w-full object-contain bg-white/90 p-0.5 dark:bg-slate-900/60"
                                />
                              ) : (
                                <Radio className="h-4 w-4 text-cyan-600/80 dark:text-cyan-400/80" aria-hidden="true" />
                              )}
                            </div>

                            <div className="min-w-0 flex-1 space-y-0.5">
                              <p
                                className={cn(
                                  'truncate text-xs font-semibold leading-snug',
                                  isCurrent ? 'text-primary' : 'text-foreground',
                                )}
                              >
                                {st.name}
                              </p>
                              <p className="truncate text-[10.5px] text-muted-foreground">
                                {metaLine || (isRtl ? 'بث إذاعي مباشر' : 'Live radio stream')}
                              </p>
                            </div>

                            <div className="flex shrink-0 items-center gap-1">
                              {st.homepage && (
                                <a
                                  href={st.homepage}
                                  target="_blank"
                                  rel="noreferrer"
                                  title={isRtl ? 'موقع المحطة' : 'Station website'}
                                  aria-label={isRtl ? 'موقع المحطة' : 'Station website'}
                                  className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                                >
                                  <ArrowUpRight className="h-3.5 w-3.5 rtl:-scale-x-100" aria-hidden="true" />
                                </a>
                              )}
                              <button
                                type="button"
                                onClick={() =>
                                  isCurrent ? toggleRadioPlayback() : playStation(st)
                                }
                                aria-label={isCurrent && isRadioPlaying ? s.pause : s.play}
                                className={cn(
                                  'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors cursor-pointer',
                                  isCurrent && isRadioPlaying
                                    ? 'bg-primary text-primary-foreground shadow-xs'
                                    : 'bg-primary/12 text-primary hover:bg-primary hover:text-primary-foreground',
                                )}
                              >
                                {isCurrent && isRadioPlaying ? (
                                  <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                                ) : (
                                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                                )}
                              </button>
                            </div>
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
        );
      })()}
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
    <div className="rounded-xl border border-border/80 bg-muted/30 p-3">
      <div className="flex items-center justify-between gap-1.5">
        <p className="truncate text-[11px] font-medium text-muted-foreground">{label}</p>
        {icon}
      </div>
      <p
        dir="ltr"
        className="mt-1.5 truncate font-mono text-[16px] font-bold tracking-tight text-foreground tabular-nums text-start rtl:text-end"
      >
        {value}
      </p>
      {subValue && (
        <p dir="ltr" className="mt-0.5 truncate font-mono text-[10.5px] text-muted-foreground/90 text-start rtl:text-end">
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
    <div className="flex items-start justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
      <dt className="shrink-0 text-xs text-muted-foreground">{label}</dt>
      <dd
        dir={dirLtr ? 'ltr' : undefined}
        className={cn(
          'text-end text-xs font-medium text-foreground break-words',
          mono && 'font-mono text-[11.5px] font-normal tabular-nums',
          accent && 'text-accent-cyan',
        )}
      >
        {value}
      </dd>
    </div>
  );
}
