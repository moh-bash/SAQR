import {
  BarChart3,
  Database,
  Filter,
  Globe,
  Layers,
  PenTool,
  RotateCcw,
  Ruler,
  Scale,
  Search,
  Settings,
  Shield,
  X,
} from 'lucide-react';
import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {BrandMark} from '@/components/layout/BrandMark';
import {OfflineIndicator, PWAInstallButton} from '@/components/pwa/PWAInstallButton';
import {APP_CONFIG} from '@/config/app.config';
import {AtlasAudioPlayer} from '@/features/atlas/AtlasAudioPlayer';
import {AtlasInspectorDrawer} from '@/features/atlas/AtlasInspectorDrawer';
import {AtlasMapCanvas} from '@/features/atlas/AtlasMapCanvas';
import {AtlasSidePanel} from '@/features/atlas/AtlasSidePanel';
import {CountryCompareModal} from '@/features/atlas/CountryCompareModal';
import {FavoritesPopover} from '@/features/atlas/FavoritesPopover';
import {GibsPlayerBar} from '@/features/atlas/GibsPlayerBar';
import {GibsSwipeOverlay} from '@/features/atlas/GibsSwipeOverlay';
import {MapLegendBadge} from '@/features/atlas/MapLegendBadge';
import {MeasureToolBar} from '@/features/atlas/MeasureToolBar';
import {NotificationsPopover} from '@/features/atlas/NotificationsPopover';
import {PrayerReminderWatcher} from '@/features/atlas/PrayerReminderWatcher';
import {ProximityAlertBanner} from '@/features/atlas/ProximityAlertBanner';
import {RadarPlayerBar} from '@/features/atlas/RadarPlayerBar';
import {RANKING_METRICS, RankingsModal} from '@/features/atlas/RankingsModal';
import {TerraDrawToolBar, type TerraDrawToolMode} from '@/features/atlas/TerraDrawToolBar';
import {TrackedFleetWatcher} from '@/features/atlas/TrackedFleetWatcher';
import {UnifiedSearchPalette} from '@/features/atlas/UnifiedSearchPalette';
import {MilitarySimulatorPanel} from '@/features/simulator/MilitarySimulatorPanel';
import {useMilitarySimStore} from '@/store/useMilitarySimStore';
import {
  useActiveFiresQuery,
  useActiveSatellitesQuery,
  useAdminBoundariesQuery,
  useAircraftEnrichmentQuery,
  useCountriesQuery,
  useCountryCamerasQuery,
  useCountryRadioQuery,
  useCountryWeatherQuery,
  useDigitrafficVesselsQuery,
  useDisastersQuery,
  useEarthquakesQuery,
  useEvChargersQuery,
  useGbifBiodiversityQuery,
  useGlobalWindDustQuery,
  useIssQuery,
  useLiveAircraftQuery,
  useMajorAirportsQuery,
  useMajorPortsQuery,
  useMajorPowerPlantsQuery,
  useRainViewerQuery,
  useSubmarineCablesQuery,
  useUnescoHeritageQuery,
  useWaqiStationsQuery,
  useWorldCitiesQuery,
} from '@/hooks/useAtlasData';
import {useDocumentTitle} from '@/hooks/useDocumentTitle';
import {useI18n} from '@/hooks/useI18n';
import {ATLAS_STRINGS} from '@/i18n/atlas-strings';
import {computeCountryProximityAlerts} from '@/lib/geo/proximity-alerts';
import {cn} from '@/lib/utils/cn';
import {parseAtlasShareUrl} from '@/lib/utils/deep-link';
import {exportGibsSwipeCardPng} from '@/lib/utils/export-country';
import {buildGibsMonthlyFrames} from '@/services/adapters/gibs.adapter';
import {openAisStreamWithKey} from '@/services/adapters/optional-layers.adapter';
import {repropagateSatellites} from '@/services/adapters/satellite.adapter';
import {openVesselStream} from '@/services/adapters/vessels.service';
import {useAtlasStore} from '@/store/useAtlasStore';
import {useFavoritesStore} from '@/store/useFavoritesStore';
import {useNotificationsStore} from '@/store/useNotificationsStore';
import {usePreferencesStore} from '@/store/usePreferencesStore';
import {useUserApiKeysStore} from '@/store/useUserApiKeysStore';
import type {GibsLayerMode, LiveVessel, SatelliteState, StreamConnectionState, TimeWindowFilter} from '@/types/atlas';

const TIME_WINDOW_MS: Record<TimeWindowFilter, number> = {
  '1h': 60 * 60 * 1000,
  '24h': 24 * 60 * 60 * 1000,
  '7d': 7 * 24 * 60 * 60 * 1000,
  '30d': 30 * 24 * 60 * 60 * 1000,
};

export function AtlasPage() {
  const {language, isRtl} = useI18n();
  const s = ATLAS_STRINGS[language];
  const aisStreamKey = useUserApiKeysStore((state) => state.keys.aisstream);
  useDocumentTitle('Atlas');

  const layers = useAtlasStore((state) => state.layers);
  const toggleLayer = useAtlasStore((state) => state.toggleLayer);
  const activePanel = useAtlasStore((state) => state.activePanel);
  const setActivePanel = useAtlasStore((state) => state.setActivePanel);
  const togglePanel = useAtlasStore((state) => state.togglePanel);
  const projection = useAtlasStore((state) => state.projection);
  const toggleProjection = useAtlasStore((state) => state.toggleProjection);
  const timeWindow = useAtlasStore((state) => state.timeWindow);
  const countryFilterIso2 = useAtlasStore((state) => state.countryFilterIso2);
  const selectedCountryCcn3 = useAtlasStore((state) => state.selectedCountryCcn3);
  const selectedCountryName = useAtlasStore((state) => state.selectedCountryName);
  const selectedAircraft = useAtlasStore((state) => state.selectedAircraft);
  const selectedVessel = useAtlasStore((state) => state.selectedVessel);
  const selectedSatelliteId = useAtlasStore((state) => state.selectedSatellite?.id ?? null);
  const openCompare = useAtlasStore((state) => state.openCompare);
  const openRankings = useAtlasStore((state) => state.openRankings);
  const choroplethMetric = useAtlasStore((state) => state.choroplethMetric);
  const setChoroplethOverlay = useAtlasStore((state) => state.setChoroplethOverlay);
  const measureMode = useAtlasStore((state) => state.measureMode);
  const toggleMeasureMode = useAtlasStore((state) => state.toggleMeasureMode);
  const drawMode = useAtlasStore((state) => state.drawMode);
  const toggleDrawMode = useAtlasStore((state) => state.toggleDrawMode);
  const simOpen = useMilitarySimStore((state) => state.open);
  const setSimOpen = useMilitarySimStore((state) => state.setOpen);
  const simUnitCount = useMilitarySimStore((state) => state.units.length);
  const clearSelection = useAtlasStore((state) => state.clearSelection);
  const requestFlyTo = useAtlasStore((state) => state.requestFlyTo);
  const theme = usePreferencesStore((state) => state.theme);
  const hasInspectorSelection = useAtlasStore((state) =>
    Boolean(
      state.selectedCountryCcn3 ||
        state.selectedAdminRegion ||
        state.selectedAircraft ||
        state.selectedVessel ||
        state.selectedEarthquake ||
        state.selectedDisaster ||
        state.selectedAirport ||
        state.selectedPort ||
        state.selectedPowerPlant ||
        state.selectedCable ||
        state.selectedSatellite ||
        state.selectedHeritage ||
        state.selectedBiodiversity,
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

  // Unified search palette state (Ctrl/Cmd+K)
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchText, setSearchText] = useState('');

  // Coordinated header popover state (Favorites & Notifications never overlap)
  const [headerPopover, setHeaderPopover] = useState<'none' | 'favorites' | 'notifications'>('none');

  // Mutual exclusivity across all triggers (Layers / Filters / Sources / Settings <-> Military Simulator)
  useEffect(() => {
    const unsubAtlas = useAtlasStore.subscribe((state, prev) => {
      if (state.activePanel !== 'none' && prev.activePanel !== state.activePanel) {
        if (useMilitarySimStore.getState().open) {
          useMilitarySimStore.getState().setOpen(false);
        }
        setHeaderPopover('none');
      }
    });
    const unsubSim = useMilitarySimStore.subscribe((state, prev) => {
      if (state.open && !prev.open) {
        if (useAtlasStore.getState().activePanel !== 'none') {
          useAtlasStore.getState().setActivePanel('none');
        }
        setHeaderPopover('none');
      }
    });
    return () => {
      unsubAtlas();
      unsubSim();
    };
  }, []);

  const handleToggleDockPanel = useCallback(
    (panel: 'layers' | 'filters' | 'settings' | 'sources') => {
      setHeaderPopover('none');
      if (activePanel !== panel) {
        setSimOpen(false);
      }
      togglePanel(panel);
    },
    [activePanel, setSimOpen, togglePanel],
  );

  const handleToggleSimulator = useCallback(() => {
    setHeaderPopover('none');
    const next = !simOpen;
    if (next) {
      setActivePanel('none');
    }
    setSimOpen(next);
  }, [setActivePanel, setSimOpen, simOpen]);

  // Terra Draw interactive drawing toolbar state
  const [drawToolMode, setDrawToolMode] = useState<TerraDrawToolMode>('polygon');
  const [drawnFeatures, setDrawnFeatures] = useState<GeoJSON.Feature[]>([]);
  const [drawClearNonce, setDrawClearNonce] = useState(0);
  const [drawExportNonce, setDrawExportNonce] = useState(0);

  // Live AIS Vessel WebSocket state
  const [vesselStatus, setVesselStatus] = useState<StreamConnectionState>('idle');
  const [vesselStatusNote, setVesselStatusNote] = useState<string | undefined>(undefined);
  const [wsVessels, setWsVessels] = useState<LiveVessel[]>([]);
  const vesselMapRef = useRef(new Map<string, LiveVessel>());

  const countriesQuery = useCountriesQuery();
  const selectedCountry = useMemo(() => {
    if (!selectedCountryCcn3) return null;
    const direct =
      countriesQuery.byCcn3.get(selectedCountryCcn3) ??
      countriesQuery.byCca3.get(selectedCountryCcn3.toUpperCase());
    if (direct) return direct;
    if (selectedCountryName) {
      const target = selectedCountryName.toLowerCase();
      return (
        (countriesQuery.data ?? []).find(
          (c) =>
            c.nameCommon.toLowerCase() === target ||
            c.nameOfficial.toLowerCase() === target ||
            c.nameArabic.toLowerCase() === target,
        ) ?? null
      );
    }
    return null;
  }, [countriesQuery.byCca3, countriesQuery.byCcn3, countriesQuery.data, selectedCountryCcn3, selectedCountryName]);

  // Radio stations, weather, ADM1 boundaries, and public cameras are scoped to the currently selected country
  const selectedCountryRadioQuery = useCountryRadioQuery(selectedCountry?.cca2 ?? null);
  const selectedCountryCamerasQuery = useCountryCamerasQuery(selectedCountry?.cca2 ?? null);
  const selectedCountryWeatherQuery = useCountryWeatherQuery(selectedCountry ?? null);
  const adminBoundariesQuery = useAdminBoundariesQuery(
    selectedCountry?.cca3 ?? null,
    layers.adminBoundaries,
  );

  const aircraftQuery = useLiveAircraftQuery(
    layers.aircraft,
    {lat: mapView.lat, lon: mapView.lon, zoom: mapView.zoom, bbox: mapView.bbox},
    aircraftRefreshNonce,
  );

  // Digitraffic open CC BY 4.0 live Baltic AIS vessels (CORS *, ~320 ships with rich metadata)
  const digitrafficQuery = useDigitrafficVesselsQuery(layers.ships, vesselRefreshNonce);

  // Lazy open-source overlay feeds (auto-cached in drawMode & ADM1 mode for instant spatial analysis)
  const analyzeActive = drawMode || layers.adminBoundaries;
  const earthquakesQuery = useEarthquakesQuery(
    layers.earthquakes || searchOpen || Boolean(selectedCountry) || analyzeActive,
  );
  const disastersQuery = useDisastersQuery(layers.disasters || analyzeActive);
  const issQuery = useIssQuery(layers.satellites);
  const satellitesQuery = useActiveSatellitesQuery(layers.satellites || searchOpen);
  const rainViewerQuery = useRainViewerQuery(layers.radar);
  const windQuery = useGlobalWindDustQuery(layers.wind || layers.jetStream);
  const waqiQuery = useWaqiStationsQuery(layers.waqiAqi, mapView.bbox);
  const activeFiresQuery = useActiveFiresQuery(layers.activeFires);
  const evChargersQuery = useEvChargersQuery(layers.evChargers, mapView.bbox);
  const heritageQuery = useUnescoHeritageQuery(layers.heritage || searchOpen || analyzeActive);
  const biodiversityQuery = useGbifBiodiversityQuery(layers.biodiversity);
  const airportsQuery = useMajorAirportsQuery(layers.airports || searchOpen || analyzeActive);
  const portsQuery = useMajorPortsQuery(layers.ports || searchOpen || analyzeActive);
  const cablesQuery = useSubmarineCablesQuery(layers.cables);
  const powerPlantsQuery = useMajorPowerPlantsQuery(layers.powerPlants || searchOpen || analyzeActive);
  const citiesQuery = useWorldCitiesQuery(searchOpen || Boolean(selectedCountry));

  // Restore shareable Deep Link URL params once country catalog finishes loading
  const appliedDeepLinkRef = useRef(false);
  useEffect(() => {
    if (appliedDeepLinkRef.current) return;
    if (!countriesQuery.data || countriesQuery.data.length === 0) return;
    appliedDeepLinkRef.current = true;
    const parsed = parseAtlasShareUrl(window.location.search);
    const store = useAtlasStore.getState();

    if (parsed.projection) store.setProjection(parsed.projection);
    if (parsed.enabledLayers && parsed.enabledLayers.length > 0) {
      const partial: Partial<Record<typeof parsed.enabledLayers[number], boolean>> = {};
      for (const id of parsed.enabledLayers) partial[id] = true;
      store.applyPresetLayers(partial);
    }
    if (parsed.compare) {
      store.openCompare(parsed.compare[0], parsed.compare[1]);
    }
    if (parsed.countryIso2) {
      const target = countriesQuery.byCca2.get(parsed.countryIso2);
      if (target && target.ccn3) {
        store.selectCountry(target.ccn3, parsed.tab ?? 'info', target.nameCommon);
        if (typeof parsed.lat === 'number' && typeof parsed.lon === 'number') {
          store.requestFlyTo(parsed.lon, parsed.lat, parsed.zoom ?? 4.8);
        } else {
          store.requestFlyTo(target.latlng[1], target.latlng[0], 4.8);
        }
      }
    } else if (typeof parsed.lat === 'number' && typeof parsed.lon === 'number') {
      store.requestFlyTo(parsed.lon, parsed.lat, parsed.zoom ?? 4.5);
    }
  }, [countriesQuery.byCca2, countriesQuery.data]);

  // Local orbital propagation loop (satellite.js) every 3 seconds when satellites layer is ON
  const [propagatedSatellites, setPropagatedSatellites] = useState<SatelliteState[]>([]);
  useEffect(() => {
    const base = satellitesQuery.data;
    if (!layers.satellites || !base || base.length === 0) {
      setPropagatedSatellites([]);
      return;
    }
    setPropagatedSatellites(repropagateSatellites(base, selectedSatelliteId, new Date()));
    const id = globalThis.setInterval(() => {
      setPropagatedSatellites(repropagateSatellites(base, selectedSatelliteId, new Date()));
    }, 3000);
    return () => globalThis.clearInterval(id);
  }, [layers.satellites, satellitesQuery.data, selectedSatelliteId]);

  const activeSatellites = useMemo<SatelliteState[]>(() => {
    if (!layers.satellites) return [];
    if (propagatedSatellites.length > 0) return propagatedSatellites;
    return issQuery.data ? [issQuery.data] : [];
  }, [issQuery.data, layers.satellites, propagatedSatellites]);

  // RainViewer animated radar timeline state
  const radarFrames = useMemo(
    () => rainViewerQuery.data?.frames ?? [],
    [rainViewerQuery.data?.frames],
  );
  const [radarFrameIndex, setRadarFrameIndex] = useState(0);
  const [radarPlaying, setRadarPlaying] = useState(true);

  useEffect(() => {
    if (radarFrames.length > 0) {
      setRadarFrameIndex(radarFrames.length - 1);
    }
  }, [radarFrames.length]);

  useEffect(() => {
    if (!layers.radar || !radarPlaying || radarFrames.length < 2) return;
    const id = globalThis.setInterval(() => {
      setRadarFrameIndex((prev) => (prev + 1) % radarFrames.length);
    }, 750);
    return () => globalThis.clearInterval(id);
  }, [layers.radar, radarFrames.length, radarPlaying]);

  const activeRadarFrame =
    layers.radar && radarFrames.length > 0
      ? radarFrames[Math.min(radarFrameIndex, radarFrames.length - 1)]
      : null;

  // NASA GIBS seasonal satellite imagery timeline & split-screen swipe comparison state
  const [gibsMode, setGibsMode] = useState<GibsLayerMode>('ndvi');
  const [gibsFrameIndex, setGibsFrameIndex] = useState(11);
  const [gibsBeforeIndex, setGibsBeforeIndex] = useState(0);
  const [gibsSwipeEnabled, setGibsSwipeEnabled] = useState(false);
  const [gibsSplitPct, setGibsSplitPct] = useState(50);
  const [gibsPlaying, setGibsPlaying] = useState(false);
  const [exportingGibsCard, setExportingGibsCard] = useState(false);

  const gibsFrames = useMemo(
    () => buildGibsMonthlyFrames(gibsMode, 12),
    [gibsMode],
  );

  useEffect(() => {
    setGibsFrameIndex(Math.max(0, gibsFrames.length - 1));
    setGibsBeforeIndex(0);
  }, [gibsFrames.length, gibsMode]);

  useEffect(() => {
    if (!layers.satelliteImagery || !gibsPlaying || gibsSwipeEnabled || gibsFrames.length < 2) return;
    const id = globalThis.setInterval(() => {
      setGibsFrameIndex((prev) => (prev + 1) % gibsFrames.length);
    }, 1400);
    return () => globalThis.clearInterval(id);
  }, [gibsFrames.length, gibsPlaying, gibsSwipeEnabled, layers.satelliteImagery]);

  const activeGibsFrame =
    layers.satelliteImagery && gibsFrames.length > 0
      ? gibsFrames[Math.min(gibsFrameIndex, gibsFrames.length - 1)]
      : null;

  const beforeGibsFrame =
    layers.satelliteImagery && gibsFrames.length > 0
      ? gibsFrames[Math.min(gibsBeforeIndex, gibsFrames.length - 1)]
      : null;

  const activeChoroplethSpec = useMemo(
    () =>
      choroplethMetric
        ? RANKING_METRICS.find((m) => m.id === choroplethMetric) ?? null
        : null,
    [choroplethMetric],
  );

  const activeLayerCount = useMemo(
    () => Object.values(layers).filter(Boolean).length,
    [layers],
  );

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

  // Filter dynamic overlays by selected Time Window & optional Country ISO-2 filter
  const filteredCountry = useMemo(() => {
    if (!countryFilterIso2) return null;
    const upper = countryFilterIso2.toUpperCase();
    return (countriesQuery.data ?? []).find((c) => c.cca2.toUpperCase() === upper) ?? null;
  }, [countriesQuery.data, countryFilterIso2]);

  const filteredEarthquakes = useMemo(() => {
    const cutoff = Date.now() - TIME_WINDOW_MS[timeWindow];
    return (earthquakesQuery.data ?? []).filter((q) => q.time >= cutoff);
  }, [earthquakesQuery.data, timeWindow]);

  const filteredDisasters = useMemo(() => {
    const cutoff = Date.now() - TIME_WINDOW_MS[timeWindow];
    return (disastersQuery.data ?? []).filter((d) => {
      const ts = Date.parse(d.date);
      return Number.isNaN(ts) || ts >= cutoff;
    });
  }, [disastersQuery.data, timeWindow]);

  const filteredHeritageSites = useMemo(() => {
    const all = heritageQuery.data ?? [];
    if (!countryFilterIso2) return all;
    const upper = countryFilterIso2.toUpperCase();
    return all.filter((h) => h.isoCodes.some((code) => code.toUpperCase() === upper));
  }, [heritageQuery.data, countryFilterIso2]);

  const filteredPowerPlants = useMemo(() => {
    const all = powerPlantsQuery.data ?? [];
    if (!countryFilterIso2) return all;
    const upper = countryFilterIso2.toUpperCase();
    const cca3 = filteredCountry?.cca3?.toUpperCase() ?? '';
    return all.filter((p) => {
      const code = p.countryCode.toUpperCase();
      return code === upper || (cca3 !== '' && code === cca3);
    });
  }, [countryFilterIso2, filteredCountry?.cca3, powerPlantsQuery.data]);

  // Keyboard shortcuts: Ctrl/Cmd+K opens unified search, Escape closes search or selection
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setSearchOpen(true);
        return;
      }
      if (event.key === 'Escape') {
        if (searchOpen) {
          setSearchOpen(false);
        } else if (hasInspectorSelection) {
          clearSelection();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [clearSelection, hasInspectorSelection, searchOpen]);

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
    const aisCallbacks = {
      onStatus: (status: StreamConnectionState, message?: string) => {
        setVesselStatus(status);
        setVesselStatusNote(message);
      },
      onVessel: (vessel: LiveVessel) => {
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
    };
    const timer = globalThis.setTimeout(() => {
      closeFn = aisStreamKey
        ? openAisStreamWithKey(mapView.bbox, aisStreamKey, aisCallbacks)
        : openVesselStream(mapView.bbox, aisCallbacks);
    }, 600);

    return () => {
      globalThis.clearTimeout(timer);
      closeFn?.();
    };
    // Re-subscribe when ships toggled, user refreshes, API key changes, or viewport shifts
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aisStreamKey, layers.ships, vesselRefreshNonce, wsLatBucket, wsLonBucket]);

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

  const activeProximityAlerts = useMemo(
    () =>
      computeCountryProximityAlerts({
        country: selectedCountry ?? null,
        weather: selectedCountryWeatherQuery.data,
        earthquakes: earthquakesQuery.data ?? [],
        disasters: disastersQuery.data ?? [],
      }),
    [selectedCountry, selectedCountryWeatherQuery.data, earthquakesQuery.data, disastersQuery.data],
  );

  const favoriteCountries = useFavoritesStore((state) => state.favoriteCountries);
  const pushNotification = useNotificationsStore((state) => state.pushNotification);

  useEffect(() => {
    if (!selectedCountry || activeProximityAlerts.length === 0) return;
    const isFav = favoriteCountries.some(
      (c) => c.cca2.toUpperCase() === selectedCountry.cca2.toUpperCase(),
    );
    if (!isFav) return;
    const nowMs = Date.now();
    for (const alert of activeProximityAlerts) {
      pushNotification(
        {
          id: `place:${selectedCountry.cca2.toUpperCase()}:${alert.id}`,
          kind: 'place',
          entityKey: `country:${selectedCountry.cca2.toUpperCase()}`,
          title: isRtl ? alert.titleAr : alert.titleEn,
          detail: isRtl ? alert.detailAr : alert.detailEn,
          createdAt: nowMs,
          expiresAt: nowMs + 6 * 60 * 60_000,
          flyTo:
            typeof alert.lat === 'number' && typeof alert.lon === 'number'
              ? {lat: alert.lat, lon: alert.lon, zoom: 6.5}
              : {lat: selectedCountry.latlng[0], lon: selectedCountry.latlng[1], zoom: 4.8},
          countryCcn3: selectedCountry.ccn3,
        },
        nowMs,
      );
    }
  }, [activeProximityAlerts, favoriteCountries, isRtl, pushNotification, selectedCountry]);

  return (
    <div className="relative h-dvh w-full overflow-hidden bg-background text-foreground">
      {/* Full-screen Interactive World Map */}
      <AtlasMapCanvas
        countries={countriesQuery.data ?? []}
        radioStations={selectedCountry ? (selectedCountryRadioQuery.data ?? []) : []}
        cameras={selectedCountry ? (selectedCountryCamerasQuery.data ?? []) : []}
        aircraft={layers.aircraft ? (aircraftQuery.data ?? []) : []}
        vessels={mergedVessels}
        earthquakes={layers.earthquakes ? filteredEarthquakes : []}
        disasters={layers.disasters ? filteredDisasters : []}
        airports={layers.airports ? (airportsQuery.data ?? []) : []}
        ports={layers.ports ? (portsQuery.data ?? []) : []}
        cablesGeoJson={layers.cables ? (cablesQuery.data ?? null) : null}
        powerPlants={layers.powerPlants ? filteredPowerPlants : []}
        satellites={activeSatellites}
        heritageSites={layers.heritage ? filteredHeritageSites : []}
        biodiversitySightings={layers.biodiversity ? (biodiversityQuery.data ?? []) : []}
        windPoints={layers.wind || layers.jetStream ? (windQuery.data ?? []) : []}
        waqiStations={layers.waqiAqi ? (waqiQuery.data ?? []) : []}
        activeFires={layers.activeFires ? (activeFiresQuery.data ?? []) : []}
        evChargers={layers.evChargers ? (evChargersQuery.data ?? []) : []}
        radarFrame={activeRadarFrame}
        gibsFrame={activeGibsFrame}
        adminBoundariesGeoJson={
          layers.adminBoundaries ? (adminBoundariesQuery.data?.geojson ?? null) : null
        }
        drawToolMode={drawToolMode}
        drawClearNonce={drawClearNonce}
        drawExportNonce={drawExportNonce}
        onDrawnFeaturesChange={setDrawnFeatures}
        selectedAircraft={liveSelectedAircraft}
        selectedVessel={liveSelectedVessel}
        aircraftRoute={aircraftEnrichmentQuery.data ?? null}
        onCenterChange={handleCenterChange}
      />

      {/* Synchronized Before/After NASA GIBS Satellite Swipe Comparison Overlay */}
      {layers.satelliteImagery &&
        gibsSwipeEnabled &&
        beforeGibsFrame &&
        activeGibsFrame && (
          <GibsSwipeOverlay
            mode={gibsMode}
            beforeDate={beforeGibsFrame.date}
            beforeLabel={isRtl ? beforeGibsFrame.labelAr : beforeGibsFrame.labelEn}
            afterLabel={isRtl ? activeGibsFrame.labelAr : activeGibsFrame.labelEn}
            lat={mapView.lat}
            lon={mapView.lon}
            zoom={mapView.zoom}
            splitPct={gibsSplitPct}
            onSplitChange={setGibsSplitPct}
          />
        )}

      {/* Minimal Floating Top-Start Corner Chrome (z-40 keeps popovers cleanly above side panels) */}
      <header className="pointer-events-none absolute inset-x-0 top-0 z-40 flex items-start justify-start p-3 sm:p-4">
        <div className="pointer-events-auto relative flex items-center gap-2">
          {/* Brand Pill */}
          <div className="flex h-10 shrink-0 items-center gap-2.5 rounded-lg border border-border/90 bg-card/90 px-3.5 shadow-sm backdrop-blur-xl">
            <BrandMark />
            <span className="font-display text-sm font-semibold tracking-tight text-foreground whitespace-nowrap">
              {APP_CONFIG.name}
            </span>
          </div>

          {/* Unified Global Search Trigger */}
          <button
            type="button"
            onClick={() => {
              setHeaderPopover('none');
              setSearchOpen(true);
            }}
            aria-label={isRtl ? 'بحث شامل في كل الكيانات' : 'Unified global search'}
            title={`${isRtl ? 'بحث شامل' : 'Search everything'} (Ctrl+K)`}
            className="flex h-10 items-center gap-2 rounded-lg border border-border/90 bg-card/90 px-3 text-xs text-muted-foreground shadow-sm backdrop-blur-xl transition-colors hover:border-primary/60 hover:text-foreground cursor-pointer"
          >
            <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">
              {isRtl ? 'بحث شامل…' : 'Search everything…'}
            </span>
            <kbd
              dir="ltr"
              className="hidden rounded border border-border bg-muted/70 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground lg:inline"
            >
              ⌘K
            </kbd>
          </button>

          {/* Favorites Quick-Access Popover */}
          <FavoritesPopover
            language={language}
            open={headerPopover === 'favorites'}
            onOpenChange={(next) => setHeaderPopover(next ? 'favorites' : 'none')}
          />

          {/* Smart Notifications Center */}
          <NotificationsPopover
            language={language}
            open={headerPopover === 'notifications'}
            onOpenChange={(next) => setHeaderPopover(next ? 'notifications' : 'none')}
          />

          {/* Compact PWA Install Button (only visible when installable) */}
          <PWAInstallButton compact />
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
            earthquakesCount={filteredEarthquakes.length}
            earthquakesLoading={earthquakesQuery.isFetching}
            disastersCount={filteredDisasters.length}
            disastersLoading={disastersQuery.isFetching}
            issActive={Boolean(issQuery.data)}
            issLoading={issQuery.isFetching && !issQuery.data}
            satellitesCount={activeSatellites.length}
            satellitesLoading={satellitesQuery.isFetching && activeSatellites.length === 0}
            radarFramesCount={radarFrames.length}
            radarLoading={rainViewerQuery.isFetching && radarFrames.length === 0}
            windCount={windQuery.data?.length ?? 0}
            windLoading={windQuery.isFetching}
            heritageCount={filteredHeritageSites.length}
            heritageLoading={heritageQuery.isFetching}
            biodiversityCount={biodiversityQuery.data?.length ?? 0}
            biodiversityLoading={biodiversityQuery.isFetching}
            cablesCount={cablesQuery.data?.features.length ?? 0}
            cablesLoading={cablesQuery.isFetching}
            powerPlantsCount={filteredPowerPlants.length}
            powerPlantsLoading={powerPlantsQuery.isFetching}
            airportsCount={airportsQuery.data?.length ?? 0}
            airportsLoading={airportsQuery.isFetching}
            portsCount={portsQuery.data?.length ?? 0}
            portsLoading={portsQuery.isFetching}
            adminBoundariesCount={adminBoundariesQuery.data?.count ?? 0}
            adminBoundariesLoading={adminBoundariesQuery.isFetching}
            waqiCount={waqiQuery.data?.length ?? 0}
            waqiLoading={waqiQuery.isFetching}
            waqiError={waqiQuery.error}
            onRetryWaqi={() => void waqiQuery.refetch()}
            firesCount={activeFiresQuery.data?.length ?? 0}
            firesLoading={activeFiresQuery.isFetching}
            firesError={activeFiresQuery.error}
            onRetryFires={() => void activeFiresQuery.refetch()}
            evCount={evChargersQuery.data?.length ?? 0}
            evLoading={evChargersQuery.isFetching}
            evError={evChargersQuery.error}
            onRetryEv={() => void evChargersQuery.refetch()}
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
            earthquakes={earthquakesQuery.data ?? []}
            disasters={disastersQuery.data ?? []}
            spatialDatasets={{
              airports: airportsQuery.data ?? [],
              ports: portsQuery.data ?? [],
              earthquakes: earthquakesQuery.data ?? [],
              disasters: disastersQuery.data ?? [],
              heritage: heritageQuery.data ?? [],
              powerPlants: powerPlantsQuery.data ?? [],
              aircraft: aircraftQuery.data ?? [],
              vessels: mergedVessels,
              biodiversity: biodiversityQuery.data ?? [],
            }}
            mapView={mapView}
          />
        </div>
      </div>

      {/* Floating Active-Layers Map Legend (bottom-start corner) */}
      <div className="pointer-events-none absolute bottom-20 start-3 z-20 hidden flex-col items-start gap-2 sm:flex">
        {activeChoroplethSpec && (
          <div className="pointer-events-auto flex items-center gap-2.5 rounded-lg border border-border/90 bg-card/92 px-3 py-1.5 text-[11px] shadow-md backdrop-blur-xl">
            <span className="font-semibold text-foreground">
              {isRtl ? activeChoroplethSpec.shortAr : activeChoroplethSpec.shortEn}
            </span>
            <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
              <span>{isRtl ? 'أقل' : 'Low'}</span>
              <span
                className="h-2 w-20 rounded-full border border-black/10"
                style={{
                  background: `linear-gradient(to right, ${activeChoroplethSpec.palette[0]}, ${activeChoroplethSpec.palette[1]}, ${activeChoroplethSpec.palette[2]})`,
                }}
              />
              <span>{isRtl ? 'أعلى' : 'High'}</span>
            </div>
            <button
              type="button"
              onClick={() => setChoroplethOverlay(null, {})}
              title={isRtl ? 'إزالة تلوين الخريطة' : 'Clear heatmap'}
              aria-label={isRtl ? 'إزالة تلوين الخريطة' : 'Clear heatmap'}
              className="rounded p-0.5 text-muted-foreground hover:bg-accent hover:text-rose-500 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        )}
        <MapLegendBadge />
      </div>

      {/* Optional In-Browser Prayer Reminder & Tracked Aircraft/Vessel Alert Watchers */}
      <PrayerReminderWatcher language={language} />
      <TrackedFleetWatcher
        aircraft={aircraftQuery.data ?? []}
        vessels={mergedVessels}
        language={language}
      />

      {/* Floating Bottom Mini Radio Player + Proximity Alert + Measure Bar + GIBS / Radar Player + Offline Badge + Quiet Hint + Toolbar Dock */}
      <div className="pointer-events-none absolute inset-x-0 bottom-3 z-30 flex flex-col items-center gap-2 px-3">
        <ProximityAlertBanner alerts={activeProximityAlerts} language={language} />
        <MeasureToolBar />
        {drawMode && (
          <TerraDrawToolBar
            language={language}
            activeMode={drawToolMode}
            onModeChange={setDrawToolMode}
            features={drawnFeatures}
            datasets={{
              airports: airportsQuery.data ?? [],
              ports: portsQuery.data ?? [],
              earthquakes: earthquakesQuery.data ?? [],
              disasters: disastersQuery.data ?? [],
              heritage: heritageQuery.data ?? [],
              powerPlants: powerPlantsQuery.data ?? [],
              aircraft: aircraftQuery.data ?? [],
              vessels: mergedVessels,
              biodiversity: biodiversityQuery.data ?? [],
            }}
            datasetsLoading={
              airportsQuery.isFetching ||
              heritageQuery.isFetching ||
              earthquakesQuery.isFetching ||
              powerPlantsQuery.isFetching
            }
            onClearAll={() => setDrawClearNonce((n) => n + 1)}
            onExportGeoJson={() => setDrawExportNonce((n) => n + 1)}
            onClose={toggleDrawMode}
          />
        )}
        <OfflineIndicator />

        {layers.satelliteImagery && gibsFrames.length > 0 && (
          <GibsPlayerBar
            mode={gibsMode}
            onModeChange={setGibsMode}
            frames={gibsFrames}
            frameIndex={gibsFrameIndex}
            isPlaying={gibsPlaying}
            onTogglePlay={() => setGibsPlaying((p) => !p)}
            onChangeIndex={(idx) => {
              setGibsPlaying(false);
              setGibsFrameIndex(idx);
            }}
            swipeEnabled={gibsSwipeEnabled}
            onToggleSwipe={() => {
              setGibsPlaying(false);
              setGibsSwipeEnabled((p) => !p);
            }}
            beforeIndex={gibsBeforeIndex}
            onBeforeIndexChange={setGibsBeforeIndex}
            exportingComparison={exportingGibsCard}
            onExportComparison={async () => {
              if (!beforeGibsFrame || !activeGibsFrame) return;
              setExportingGibsCard(true);
              try {
                const resolvedTheme: 'dark' | 'light' =
                  theme === 'system'
                    ? document.documentElement.classList.contains('dark')
                      ? 'dark'
                      : 'light'
                    : theme;
                await exportGibsSwipeCardPng({
                  language,
                  mode: gibsMode,
                  beforeDate: beforeGibsFrame.date,
                  afterDate: activeGibsFrame.date,
                  beforeLabel: isRtl ? beforeGibsFrame.labelAr : beforeGibsFrame.labelEn,
                  afterLabel: isRtl ? activeGibsFrame.labelAr : activeGibsFrame.labelEn,
                  country: selectedCountry ?? null,
                  centerLat: mapView.lat,
                  centerLon: mapView.lon,
                  zoom: mapView.zoom,
                  theme: resolvedTheme,
                });
              } finally {
                setExportingGibsCard(false);
              }
            }}
            onClose={() => {
              setGibsPlaying(false);
              setGibsSwipeEnabled(false);
              toggleLayer('satelliteImagery');
            }}
          />
        )}

        {layers.radar && radarFrames.length > 0 && (
          <RadarPlayerBar
            frames={radarFrames}
            frameIndex={radarFrameIndex}
            isPlaying={radarPlaying}
            onTogglePlay={() => setRadarPlaying((p) => !p)}
            onChangeIndex={(idx) => {
              setRadarPlaying(false);
              setRadarFrameIndex(idx);
            }}
            onClose={() => toggleLayer('radar')}
          />
        )}

        <AtlasAudioPlayer />

        {!hasInspectorSelection && activePanel === 'none' && !layers.radar && !layers.satelliteImagery && !measureMode && !drawMode && (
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
            onClick={() => handleToggleDockPanel('layers')}
            icon={<Layers className="h-4 w-4" />}
            label={s.dock.layers}
            count={activeLayerCount > 0 ? activeLayerCount : undefined}
          />
          <DockButton
            active={activePanel === 'filters'}
            onClick={() => handleToggleDockPanel('filters')}
            icon={<Filter className="h-4 w-4" />}
            label={s.dock.filters}
          />
          <div className="mx-1 h-5 w-px shrink-0 bg-border" aria-hidden="true" />
          <DockButton
            active={measureMode}
            accentClassName="text-cyan-400"
            onClick={toggleMeasureMode}
            icon={<Ruler className="h-4 w-4" />}
            label={isRtl ? 'قياس المسافة' : 'Measure'}
          />
          <DockButton
            active={drawMode}
            accentClassName="text-amber-400"
            count={drawnFeatures.length > 0 ? drawnFeatures.length : undefined}
            onClick={toggleDrawMode}
            icon={<PenTool className="h-4 w-4" />}
            label={isRtl ? 'رسم' : 'Draw'}
          />
          <DockButton
            active={simOpen}
            accentClassName="text-amber-400"
            count={simUnitCount > 0 ? simUnitCount : undefined}
            onClick={handleToggleSimulator}
            icon={<Shield className="h-4 w-4" />}
            label={isRtl ? 'المحاكي' : 'Simulator'}
          />
          <DockButton
            active={false}
            onClick={() => {
              setHeaderPopover('none');
              openCompare(selectedCountry?.cca2 ?? undefined);
            }}
            icon={<Scale className="h-4 w-4" />}
            label={s.dock.compare}
          />
          <DockButton
            active={Boolean(choroplethMetric)}
            accentClassName="text-emerald-400"
            onClick={() => {
              setHeaderPopover('none');
              openRankings();
            }}
            icon={<BarChart3 className="h-4 w-4" />}
            label={isRtl ? 'الإحصائيات' : 'Rankings'}
          />
          <DockButton
            active={activePanel === 'sources'}
            onClick={() => handleToggleDockPanel('sources')}
            icon={<Database className="h-4 w-4" />}
            label={s.dock.sources}
          />
          <DockButton
            active={projection === 'globe'}
            accentClassName="text-cyan-400"
            onClick={toggleProjection}
            icon={<Globe className="h-4 w-4" />}
            label={projection === 'globe' ? (isRtl ? 'كرة 3D' : '3D Globe') : (isRtl ? 'مسطحة' : 'Flat Map')}
          />
          <DockButton
            active={activePanel === 'settings'}
            onClick={() => handleToggleDockPanel('settings')}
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

      {/* Unified Multi-Entity Global Search Palette (Ctrl/Cmd+K) */}
      <UnifiedSearchPalette
        open={searchOpen}
        query={searchText}
        onQueryChange={setSearchText}
        onClose={() => setSearchOpen(false)}
        countries={countriesQuery.data ?? []}
        airports={airportsQuery.data ?? []}
        ports={portsQuery.data ?? []}
        cities={citiesQuery.data ?? []}
        aircraft={aircraftQuery.data ?? []}
        vessels={mergedVessels}
        satellites={activeSatellites}
        heritageSites={heritageQuery.data ?? []}
        powerPlants={powerPlantsQuery.data ?? []}
        earthquakes={filteredEarthquakes}
      />

      {/* Side-by-Side ECharts Country Comparison Modal */}
      <CountryCompareModal countries={countriesQuery.data ?? []} />

      {/* Global Statistics, Rankings & Choropleth Heatmap Modal */}
      <RankingsModal
        countries={countriesQuery.data ?? []}
        airports={airportsQuery.data ?? []}
        ports={portsQuery.data ?? []}
        powerPlants={powerPlantsQuery.data ?? []}
        heritageSites={heritageQuery.data ?? []}
        aircraft={aircraftQuery.data ?? []}
      />

      {/* Interactive Military Simulator Side/Bottom Panel */}
      <MilitarySimulatorPanel
        language={language}
        mapCenter={{lat: mapView.lat, lon: mapView.lon}}
      />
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
