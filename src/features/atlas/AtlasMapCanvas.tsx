import {
  AttributionControl,
  type GeoJSONSource,
  type GeoJSONSourceSpecification,
  Map as MapLibreMap,
  NavigationControl,
  type MapLayerMouseEvent,
} from 'maplibre-gl';
import {useEffect, useMemo, useRef, useState} from 'react';
import {APP_CONFIG} from '@/config/app.config';
import {useI18n} from '@/hooks/useI18n';
import {useTheme} from '@/hooks/useTheme';
import {ATLAS_STRINGS} from '@/i18n/atlas-strings';
import {ensureMapLibreWorker} from '@/lib/map/ensure-worker';
import {MAP_STYLE_PRESETS, resolveMapStyle} from '@/lib/map/map-styles';
import {projectPosition} from '@/lib/maritime/ais-helpers';
import {formatCoordinate, formatNumber} from '@/lib/utils/format';
import {getWorldCountriesGeoJson} from '@/services/adapters/world-geography';
import {useAtlasStore} from '@/store/useAtlasStore';
import {usePreferencesStore} from '@/store/usePreferencesStore';
import area from '@turf/area';
import bbox from '@turf/bbox';
import centroid from '@turf/centroid';
import {
  TerraDraw,
  TerraDrawCircleMode,
  TerraDrawFreehandMode,
  TerraDrawLineStringMode,
  TerraDrawPointMode,
  TerraDrawPolygonMode,
  TerraDrawRectangleMode,
  TerraDrawSelectMode,
} from 'terra-draw';
import {TerraDrawMapLibreGLAdapter} from 'terra-draw-maplibre-gl-adapter';
import type {TerraDrawToolMode} from '@/features/atlas/TerraDrawToolBar';
import {buildMeasureLineSegments} from '@/lib/geo/measure';
import {buildSolarTerminatorGeoJson} from '@/lib/map/solar-terminator';
import type {CableGeoJson} from '@/services/adapters/infrastructure.adapter';
import {useExtraMapOverlays} from '@/features/atlas/useExtraMapOverlays';
import {useMilitarySimulatorMapLayer} from '@/features/simulator/useMilitarySimulatorMapLayer';
import {useMilitarySimStore} from '@/store/useMilitarySimStore';
import type {
  ActiveFirePoint,
  AircraftEnrichment,
  AirportFeature,
  BiodiversitySighting,
  CountryProfile,
  EarthquakeEvent,
  EvChargerStation,
  GibsFrame,
  HeritageSite,
  LiveAircraft,
  LiveVessel,
  NaturalDisasterEvent,
  PortFeature,
  PowerPlantFeature,
  PublicCamera,
  RadioStation,
  RainViewerFrame,
  SatelliteState,
  WaqiStationPoint,
  WindGridPoint,
} from '@/types/atlas';

interface AtlasMapCanvasProps {
  countries: CountryProfile[];
  radioStations: RadioStation[];
  cameras: PublicCamera[];
  aircraft: LiveAircraft[];
  vessels: LiveVessel[];
  earthquakes: EarthquakeEvent[];
  disasters: NaturalDisasterEvent[];
  airports: AirportFeature[];
  ports: PortFeature[];
  cablesGeoJson: CableGeoJson | null;
  powerPlants: PowerPlantFeature[];
  satellites: SatelliteState[];
  heritageSites: HeritageSite[];
  biodiversitySightings: BiodiversitySighting[];
  windPoints: WindGridPoint[];
  waqiStations?: WaqiStationPoint[];
  activeFires?: ActiveFirePoint[];
  evChargers?: EvChargerStation[];
  radarFrame: RainViewerFrame | null;
  gibsFrame: GibsFrame | null;
  adminBoundariesGeoJson: GeoJSON.FeatureCollection | null;
  drawToolMode: TerraDrawToolMode;
  drawClearNonce: number;
  drawExportNonce: number;
  onDrawnFeaturesChange: (features: GeoJSON.Feature[]) => void;
  selectedAircraft: LiveAircraft | null;
  selectedVessel: LiveVessel | null;
  aircraftRoute: AircraftEnrichment | null;
  onCenterChange: (center: {
    lat: number;
    lon: number;
    zoom: number;
    bbox: [number, number, number, number];
  }) => void;
}

const COUNTRIES_SOURCE_ID = 'gp-countries';
const COUNTRIES_FILL_LAYER = 'gp-countries-fill';
const COUNTRIES_LINE_LAYER = 'gp-countries-line';
const COUNTRIES_SELECTED_LAYER = 'gp-countries-selected';

const ADMIN_BOUNDARIES_SOURCE_ID = 'gp-admin-boundaries';
const ADMIN_BOUNDARIES_FILL_LAYER = 'gp-admin-boundaries-fill';
const ADMIN_BOUNDARIES_LINE_LAYER = 'gp-admin-boundaries-line';
const ADMIN_BOUNDARIES_SELECTED_LINE_LAYER = 'gp-admin-boundaries-selected-line';
const ADMIN_BOUNDARIES_LABEL_LAYER = 'gp-admin-boundaries-label';

const RADIO_SOURCE_ID = 'gp-radio';
const RADIO_CIRCLE_LAYER = 'gp-radio-circle';

const CAMERAS_SOURCE_ID = 'gp-cameras';
const CAMERAS_CIRCLE_LAYER = 'gp-cameras-circle';

const ROUTE_LINE_SOURCE_ID = 'gp-route-line';
const ROUTE_LINE_COMPLETED_LAYER = 'gp-route-line-completed';
const ROUTE_LINE_REMAINING_LAYER = 'gp-route-line-remaining';
const ROUTE_POINTS_SOURCE_ID = 'gp-route-points';
const ROUTE_POINTS_CIRCLE_LAYER = 'gp-route-points-circle';
const ROUTE_POINTS_LABEL_LAYER = 'gp-route-points-label';

const SELECTED_RING_SOURCE_ID = 'gp-selected-ring';
const SELECTED_RING_OUTER_LAYER = 'gp-selected-ring-outer';
const SELECTED_RING_INNER_LAYER = 'gp-selected-ring-inner';

const VESSELS_SOURCE_ID = 'gp-vessels';
const VESSELS_SYMBOL_LAYER = 'gp-vessels-symbol';
const SHIP_ICON_ID = 'gp-ship-icon';

const AIRCRAFT_SOURCE_ID = 'gp-aircraft';
const AIRCRAFT_SYMBOL_LAYER = 'gp-aircraft-symbol';
const AIRCRAFT_ICON_ID = 'gp-plane-icon';

const CABLES_SOURCE_ID = 'gp-cables';
const CABLES_LINE_LAYER = 'gp-cables-line';

const QUAKES_SOURCE_ID = 'gp-earthquakes';
const QUAKES_CIRCLE_LAYER = 'gp-earthquakes-circle';

const DISASTERS_SOURCE_ID = 'gp-disasters';
const DISASTERS_CIRCLE_LAYER = 'gp-disasters-circle';

const AIRPORTS_SOURCE_ID = 'gp-airports';
const AIRPORTS_CIRCLE_LAYER = 'gp-airports-circle';

const PORTS_SOURCE_ID = 'gp-ports';
const PORTS_CIRCLE_LAYER = 'gp-ports-circle';

const POWER_SOURCE_ID = 'gp-power-plants';
const POWER_CIRCLE_LAYER = 'gp-power-plants-circle';

const ISS_TRACK_SOURCE_ID = 'gp-iss-track';
const ISS_TRACK_LINE_LAYER = 'gp-iss-track-line';
const ISS_POS_SOURCE_ID = 'gp-iss-pos';
const ISS_POS_HALO_LAYER = 'gp-iss-pos-halo';
const ISS_POS_DOT_LAYER = 'gp-iss-pos-dot';

const TERMINATOR_POLY_SOURCE_ID = 'gp-terminator-poly';
const TERMINATOR_FILL_LAYER = 'gp-terminator-fill';
const TERMINATOR_LINE_SOURCE_ID = 'gp-terminator-line';
const TERMINATOR_LINE_LAYER = 'gp-terminator-line';

const RADAR_SOURCE_ID = 'gp-radar-tiles';
const RADAR_RASTER_LAYER = 'gp-radar-raster';

const GIBS_SOURCE_ID = 'gp-gibs-tiles';
const GIBS_RASTER_LAYER = 'gp-gibs-raster';

const MEASURE_LINE_SOURCE_ID = 'gp-measure-line';
const MEASURE_LINE_LAYER = 'gp-measure-line-layer';
const MEASURE_POINTS_SOURCE_ID = 'gp-measure-points';
const MEASURE_POINTS_CIRCLE_LAYER = 'gp-measure-points-circle';
const MEASURE_POINTS_LABEL_LAYER = 'gp-measure-points-label';

const HERITAGE_SOURCE_ID = 'gp-heritage';
const HERITAGE_CIRCLE_LAYER = 'gp-heritage-circle';

const BIODIVERSITY_SOURCE_ID = 'gp-biodiversity';
const BIODIVERSITY_CIRCLE_LAYER = 'gp-biodiversity-circle';

const WIND_SOURCE_ID = 'gp-wind';
const WIND_CIRCLE_LAYER = 'gp-wind-circle';
const WIND_ARROW_LAYER = 'gp-wind-arrow';
const WIND_ARROW_ICON_ID = 'gp-wind-arrow-icon';

function createWindArrowImage(): ImageData {
  const size = 28;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.translate(size / 2, size / 2);
    ctx.strokeStyle = '#ffffff';
    ctx.fillStyle = '#ffffff';
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    // Shaft pointing North (0 deg)
    ctx.beginPath();
    ctx.moveTo(0, 9);
    ctx.lineTo(0, -7);
    ctx.stroke();
    // Arrow head
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(4.5, -3.5);
    ctx.lineTo(-4.5, -3.5);
    ctx.closePath();
    ctx.fill();
  }
  return ctx!.getImageData(0, 0, size, size);
}

function createPlaneImage(): ImageData {
  const size = 44;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.translate(size / 2, size / 2);
    ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
    ctx.shadowBlur = 3;
    ctx.fillStyle = '#fbbf24';
    ctx.strokeStyle = '#090b10';
    ctx.lineWidth = 2;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    // Sharp jet airliner pointing due North (0°)
    ctx.moveTo(0, -17);
    ctx.lineTo(2.8, -11);
    ctx.lineTo(3.2, -4);
    ctx.lineTo(16.5, 4);
    ctx.lineTo(16.5, 7.2);
    ctx.lineTo(3.2, 2.2);
    ctx.lineTo(2.6, 10.5);
    ctx.lineTo(7.5, 14.2);
    ctx.lineTo(7.5, 16.5);
    ctx.lineTo(0, 14.0);
    ctx.lineTo(-7.5, 16.5);
    ctx.lineTo(-7.5, 14.2);
    ctx.lineTo(-2.6, 10.5);
    ctx.lineTo(-3.2, 2.2);
    ctx.lineTo(-16.5, 7.2);
    ctx.lineTo(-16.5, 4);
    ctx.lineTo(-3.2, -4);
    ctx.lineTo(-2.8, -11);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  return ctx!.getImageData(0, 0, size, size);
}

function createShipImage(): ImageData {
  const size = 34;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.translate(size / 2, size / 2);
    ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
    ctx.shadowBlur = 2.5;
    ctx.fillStyle = '#10b981';
    ctx.strokeStyle = '#06281e';
    ctx.lineWidth = 2;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    // Crisp maritime vessel hull chevron pointing due North (0°)
    ctx.moveTo(0, -13);
    ctx.lineTo(7.5, -1);
    ctx.lineTo(6.5, 11);
    ctx.lineTo(0, 12.5);
    ctx.lineTo(-6.5, 11);
    ctx.lineTo(-7.5, -1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner deck highlight stripe for unmistakable ship silhouette
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#d1fae5';
    ctx.beginPath();
    ctx.moveTo(0, -6.5);
    ctx.lineTo(2.4, 1);
    ctx.lineTo(2.1, 6.5);
    ctx.lineTo(-2.1, 6.5);
    ctx.lineTo(-2.4, 1);
    ctx.closePath();
    ctx.fill();
  }
  return ctx!.getImageData(0, 0, size, size);
}

/**
 * Generates smooth great-circle waypoints between two [lon, lat] pairs.
 * Splits cleanly across the antimeridian (±180°) if needed to avoid horizontal streaks.
 */
function buildGreatCircleSegments(
  start: [number, number],
  end: [number, number],
  steps = 36,
): [number, number][][] {
  const rad = (deg: number) => (deg * Math.PI) / 180;
  const deg = (r: number) => (r * 180) / Math.PI;

  const lat1 = rad(start[1]);
  const lon1 = rad(start[0]);
  const lat2 = rad(end[1]);
  const lon2 = rad(end[0]);

  const dLat = lat2 - lat1;
  const dLon = lon2 - lon1;
  const a =
    Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  const d = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(Math.max(0, 1 - a)));

  if (!Number.isFinite(d) || d < 1e-4) {
    return [[start, end]];
  }

  const segments: [number, number][][] = [[]];
  for (let i = 0; i <= steps; i++) {
    const f = i / steps;
    const A = Math.sin((1 - f) * d) / Math.sin(d);
    const B = Math.sin(f * d) / Math.sin(d);
    const x = A * Math.cos(lat1) * Math.cos(lon1) + B * Math.cos(lat2) * Math.cos(lon2);
    const y = A * Math.cos(lat1) * Math.sin(lon1) + B * Math.cos(lat2) * Math.sin(lon2);
    const z = A * Math.sin(lat1) + B * Math.sin(lat2);
    const lat = deg(Math.atan2(z, Math.sqrt(x * x + y * y)));
    const lon = deg(Math.atan2(y, x));

    const currentSeg = segments[segments.length - 1];
    if (currentSeg.length > 0 && Math.abs(lon - currentSeg[currentSeg.length - 1][0]) > 180) {
      segments.push([[lon, lat]]);
    } else {
      currentSeg.push([lon, lat]);
    }
  }
  return segments;
}

function buildAircraftFeatureCollection(aircraft: LiveAircraft[], nowMs: number) {
  return {
    type: 'FeatureCollection' as const,
    features: aircraft.map((ac) => {
      const elapsedSec = Math.max(0, (nowMs - ac.updatedAt) / 1000);
      const [lon, lat] = projectPosition(ac.lat, ac.lon, ac.groundSpeedKt, ac.trackDeg, elapsedSec, 45);
      return {
        type: 'Feature' as const,
        properties: {
          hex: ac.hex,
          callsign: ac.callsign,
          trackDeg: ac.trackDeg,
          altitudeFt: ac.altitudeFt ?? null,
          groundSpeedKt: ac.groundSpeedKt ?? null,
        },
        geometry: {
          type: 'Point' as const,
          coordinates: [lon, lat],
        },
      };
    }),
  };
}

function buildVesselsFeatureCollection(vessels: LiveVessel[], nowMs: number) {
  return {
    type: 'FeatureCollection' as const,
    features: vessels.map((v) => {
      const heading = v.heading ?? v.cog ?? 0;
      const elapsedSec = Math.max(0, (nowMs - v.updatedAt) / 1000);
      const [lon, lat] = projectPosition(
        v.lat,
        v.lon,
        v.sog,
        v.cog ?? v.heading,
        elapsedSec,
        45,
      );
      return {
        type: 'Feature' as const,
        properties: {
          mmsi: v.mmsi,
          name: v.name,
          heading,
          sog: v.sog ?? null,
          destination: v.destination ?? '',
        },
        geometry: {
          type: 'Point' as const,
          coordinates: [lon, lat],
        },
      };
    }),
  };
}

function buildSelectedRingGeoJson(
  selectedAircraft: LiveAircraft | null,
  selectedVessel: LiveVessel | null,
  nowMs: number,
) {
  const features: Array<{
    type: 'Feature';
    properties: {kind: 'aircraft' | 'vessel'; color: string};
    geometry: {type: 'Point'; coordinates: [number, number]};
  }> = [];

  if (selectedAircraft) {
    const elapsedSec = Math.max(0, (nowMs - selectedAircraft.updatedAt) / 1000);
    const coords = projectPosition(
      selectedAircraft.lat,
      selectedAircraft.lon,
      selectedAircraft.groundSpeedKt,
      selectedAircraft.trackDeg,
      elapsedSec,
      45,
    );
    features.push({
      type: 'Feature',
      properties: {kind: 'aircraft', color: '#fbbf24'},
      geometry: {type: 'Point', coordinates: coords},
    });
  } else if (selectedVessel) {
    const elapsedSec = Math.max(0, (nowMs - selectedVessel.updatedAt) / 1000);
    const coords = projectPosition(
      selectedVessel.lat,
      selectedVessel.lon,
      selectedVessel.sog,
      selectedVessel.cog ?? selectedVessel.heading,
      elapsedSec,
      45,
    );
    features.push({
      type: 'Feature',
      properties: {kind: 'vessel', color: '#10b981'},
      geometry: {type: 'Point', coordinates: coords},
    });
  }

  return {type: 'FeatureCollection' as const, features};
}

function buildRouteGeoJson(
  selectedAircraft: LiveAircraft | null,
  route: AircraftEnrichment | null,
  nowMs: number,
) {
  const lineFeatures: Array<{
    type: 'Feature';
    properties: {leg: 'completed' | 'remaining'};
    geometry: {type: 'LineString'; coordinates: [number, number][]};
  }> = [];
  const pointFeatures: Array<{
    type: 'Feature';
    properties: {role: 'origin' | 'destination'; code: string; name: string};
    geometry: {type: 'Point'; coordinates: [number, number]};
  }> = [];

  if (selectedAircraft && route) {
    const elapsedSec = Math.max(0, (nowMs - selectedAircraft.updatedAt) / 1000);
    const acCoords = projectPosition(
      selectedAircraft.lat,
      selectedAircraft.lon,
      selectedAircraft.groundSpeedKt,
      selectedAircraft.trackDeg,
      elapsedSec,
      45,
    );

    if (route.origin) {
      const originCoords: [number, number] = [route.origin.lon, route.origin.lat];
      pointFeatures.push({
        type: 'Feature',
        properties: {
          role: 'origin',
          code: route.origin.iata || route.origin.icao || 'DEP',
          name: route.origin.name,
        },
        geometry: {type: 'Point', coordinates: originCoords},
      });
      for (const seg of buildGreatCircleSegments(originCoords, acCoords, 28)) {
        lineFeatures.push({
          type: 'Feature',
          properties: {leg: 'completed'},
          geometry: {type: 'LineString', coordinates: seg},
        });
      }
    }

    if (route.destination) {
      const destCoords: [number, number] = [route.destination.lon, route.destination.lat];
      pointFeatures.push({
        type: 'Feature',
        properties: {
          role: 'destination',
          code: route.destination.iata || route.destination.icao || 'ARR',
          name: route.destination.name,
        },
        geometry: {type: 'Point', coordinates: destCoords},
      });
      for (const seg of buildGreatCircleSegments(acCoords, destCoords, 28)) {
        lineFeatures.push({
          type: 'Feature',
          properties: {leg: 'remaining'},
          geometry: {type: 'LineString', coordinates: seg},
        });
      }
    }
  }

  return {
    lines: {type: 'FeatureCollection' as const, features: lineFeatures},
    points: {type: 'FeatureCollection' as const, features: pointFeatures},
  };
}

export function AtlasMapCanvas({
  countries,
  radioStations,
  cameras,
  aircraft,
  vessels,
  earthquakes,
  disasters,
  airports,
  ports,
  cablesGeoJson,
  powerPlants,
  satellites,
  heritageSites,
  biodiversitySightings,
  windPoints,
  waqiStations = [],
  activeFires = [],
  evChargers = [],
  radarFrame,
  gibsFrame,
  adminBoundariesGeoJson,
  drawToolMode,
  drawClearNonce,
  drawExportNonce,
  onDrawnFeaturesChange,
  selectedAircraft,
  selectedVessel,
  aircraftRoute,
  onCenterChange,
}: AtlasMapCanvasProps) {
  const {language, isRtl, t} = useI18n();
  const s = ATLAS_STRINGS[language];
  const {isDark} = useTheme();
  const mapStylePreset = usePreferencesStore((state) => state.mapStylePreset);
  const showCoordinates = usePreferencesStore((state) => state.showMapCoordinates);

  const layers = useAtlasStore((state) => state.layers);
  const layerOpacity = useAtlasStore((state) => state.layerOpacity);
  const owmMode = useAtlasStore((state) => state.owmMode);
  const projection = useAtlasStore((state) => state.projection);
  const regionFilter = useAtlasStore((state) => state.regionFilter);
  const selectedCountryCcn3 = useAtlasStore((state) => state.selectedCountryCcn3);
  const selectedCountryName = useAtlasStore((state) => state.selectedCountryName);
  const selectedAdminRegion = useAtlasStore((state) => state.selectedAdminRegion);
  const selectAdminRegion = useAtlasStore((state) => state.selectAdminRegion);
  const selectedSatellite = useAtlasStore((state) => state.selectedSatellite);
  const flyToTarget = useAtlasStore((state) => state.flyToTarget);
  const fitBoundsTarget = useAtlasStore((state) => state.fitBoundsTarget);
  const selectCountry = useAtlasStore((state) => state.selectCountry);
  const selectAircraft = useAtlasStore((state) => state.selectAircraft);
  const selectVessel = useAtlasStore((state) => state.selectVessel);
  const selectCameraId = useAtlasStore((state) => state.selectCameraId);
  const selectEarthquake = useAtlasStore((state) => state.selectEarthquake);
  const selectDisaster = useAtlasStore((state) => state.selectDisaster);
  const selectAirport = useAtlasStore((state) => state.selectAirport);
  const selectPort = useAtlasStore((state) => state.selectPort);
  const selectPowerPlant = useAtlasStore((state) => state.selectPowerPlant);
  const selectCable = useAtlasStore((state) => state.selectCable);
  const selectSatellite = useAtlasStore((state) => state.selectSatellite);
  const selectHeritage = useAtlasStore((state) => state.selectHeritage);
  const selectBiodiversity = useAtlasStore((state) => state.selectBiodiversity);
  const setInspectorTab = useAtlasStore((state) => state.setInspectorTab);
  const playStation = useAtlasStore((state) => state.playStation);
  const measureMode = useAtlasStore((state) => state.measureMode);
  const measurePoints = useAtlasStore((state) => state.measurePoints);
  const addMeasurePoint = useAtlasStore((state) => state.addMeasurePoint);
  const drawMode = useAtlasStore((state) => state.drawMode);
  const choroplethMetric = useAtlasStore((state) => state.choroplethMetric);
  const choroplethColorsByCcn3 = useAtlasStore((state) => state.choroplethColorsByCcn3);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const terraDrawRef = useRef<TerraDraw | null>(null);
  const onDrawnFeaturesChangeRef = useRef(onDrawnFeaturesChange);
  const hoveredIdRef = useRef<string | null>(null);
  const styleReadyRef = useRef(false);
  const fallbackAttemptedRef = useRef(false);

  const [pointerCoords, setPointerCoords] = useState<{lat: number; lng: number} | null>(null);
  const [zoomLevel, setZoomLevel] = useState<number>(APP_CONFIG.defaultMapView.zoom);
  const [hoveredCountryName, setHoveredCountryName] = useState<string | null>(null);
  const [hoveredPointLabel, setHoveredPointLabel] = useState<string | null>(null);
  const [mapError, setMapError] = useState<string | null>(null);
  const [styleRevision, setStyleRevision] = useState(0);

  useExtraMapOverlays({
    mapRef,
    styleReadyRef,
    styleRevision,
    layers,
    layerOpacity,
    owmMode,
    windPoints,
    waqiStations,
    activeFires,
    evChargers,
    onHoverLabel: setHoveredPointLabel,
  });

  useMilitarySimulatorMapLayer({
    mapRef,
    containerRef,
    styleReadyRef,
    styleRevision,
  });

  // Refs for smooth 1-second dead-reckoning animation without React re-renders
  const aircraftRef = useRef<LiveAircraft[]>(aircraft);
  const vesselsRef = useRef<LiveVessel[]>(vessels);
  const selectedAircraftRef = useRef<LiveAircraft | null>(selectedAircraft);
  const selectedVesselRef = useRef<LiveVessel | null>(selectedVessel);
  const aircraftRouteRef = useRef<AircraftEnrichment | null>(aircraftRoute);
  const layersRef = useRef(layers);
  const measureModeRef = useRef(measureMode);
  const drawModeRef = useRef(drawMode);
  const adminBoundariesRef = useRef(adminBoundariesGeoJson);
  const selectedCountryCcn3Ref = useRef(selectedCountryCcn3);
  const selectedCountryNameRef = useRef(selectedCountryName);
  const selectAdminRegionRef = useRef(selectAdminRegion);

  useEffect(() => {
    measureModeRef.current = measureMode;
  }, [measureMode]);

  useEffect(() => {
    drawModeRef.current = drawMode;
  }, [drawMode]);

  useEffect(() => {
    adminBoundariesRef.current = adminBoundariesGeoJson;
  }, [adminBoundariesGeoJson]);

  useEffect(() => {
    selectedCountryCcn3Ref.current = selectedCountryCcn3;
    selectedCountryNameRef.current = selectedCountryName;
  }, [selectedCountryCcn3, selectedCountryName]);

  useEffect(() => {
    selectAdminRegionRef.current = selectAdminRegion;
  }, [selectAdminRegion]);

  useEffect(() => {
    onDrawnFeaturesChangeRef.current = onDrawnFeaturesChange;
  }, [onDrawnFeaturesChange]);

  useEffect(() => {
    aircraftRef.current = aircraft;
  }, [aircraft]);
  useEffect(() => {
    vesselsRef.current = vessels;
  }, [vessels]);
  useEffect(() => {
    selectedAircraftRef.current = selectedAircraft;
  }, [selectedAircraft]);
  useEffect(() => {
    selectedVesselRef.current = selectedVessel;
  }, [selectedVessel]);
  useEffect(() => {
    aircraftRouteRef.current = aircraftRoute;
  }, [aircraftRoute]);
  useEffect(() => {
    layersRef.current = layers;
  }, [layers]);

  const regionCcn3Set = useMemo(() => {
    if (regionFilter === 'all') return null;
    const set = new Set<string>();
    for (const c of countries) {
      if (c.region === regionFilter && c.ccn3) {
        set.add(c.ccn3);
      }
    }
    return set;
  }, [countries, regionFilter]);

  const radioGeoJson = useMemo(
    () => ({
      type: 'FeatureCollection' as const,
      features: radioStations
        .filter((st) => st.geoLat !== null && st.geoLng !== null)
        .map((st) => ({
          type: 'Feature' as const,
          properties: {
            stationuuid: st.stationuuid,
            name: st.name,
            country: st.country,
          },
          geometry: {
            type: 'Point' as const,
            coordinates: [st.geoLng!, st.geoLat!],
          },
        })),
    }),
    [radioStations],
  );

  const camerasGeoJson = useMemo(
    () => ({
      type: 'FeatureCollection' as const,
      features: cameras.map((cam) => ({
        type: 'Feature' as const,
        properties: {
          id: cam.id,
          name: cam.name,
          kind: cam.kind,
        },
        geometry: {
          type: 'Point' as const,
          coordinates: [cam.lon, cam.lat],
        },
      })),
    }),
    [cameras],
  );

  const quakesGeoJson = useMemo(
    () => ({
      type: 'FeatureCollection' as const,
      features: earthquakes.map((q) => ({
        type: 'Feature' as const,
        properties: {id: q.id, magnitude: q.magnitude, place: q.place},
        geometry: {type: 'Point' as const, coordinates: [q.lon, q.lat]},
      })),
    }),
    [earthquakes],
  );

  const disastersGeoJson = useMemo(
    () => ({
      type: 'FeatureCollection' as const,
      features: disasters.map((d) => ({
        type: 'Feature' as const,
        properties: {id: d.id, title: d.title, categoryTitle: d.categoryTitle},
        geometry: {type: 'Point' as const, coordinates: [d.lon, d.lat]},
      })),
    }),
    [disasters],
  );

  const airportsGeoJson = useMemo(
    () => ({
      type: 'FeatureCollection' as const,
      features: airports.map((a) => ({
        type: 'Feature' as const,
        properties: {id: a.id, name: a.name, code: a.iata ?? a.icao ?? ''},
        geometry: {type: 'Point' as const, coordinates: [a.lon, a.lat]},
      })),
    }),
    [airports],
  );

  const portsGeoJson = useMemo(
    () => ({
      type: 'FeatureCollection' as const,
      features: ports.map((p) => ({
        type: 'Feature' as const,
        properties: {id: p.id, name: p.name},
        geometry: {type: 'Point' as const, coordinates: [p.lon, p.lat]},
      })),
    }),
    [ports],
  );

  const powerPlantsGeoJson = useMemo(
    () => ({
      type: 'FeatureCollection' as const,
      features: powerPlants.map((p) => ({
        type: 'Feature' as const,
        properties: {id: p.id, name: p.name, capacityMw: p.capacityMw, fuel: p.primaryFuel},
        geometry: {type: 'Point' as const, coordinates: [p.lon, p.lat]},
      })),
    }),
    [powerPlants],
  );

  const issTrackGeoJson = useMemo(() => {
    const active = selectedSatellite
      ? satellites.find((s) => s.id === selectedSatellite.id) ?? selectedSatellite
      : satellites.find((s) => s.category === 'iss') ?? satellites[0] ?? null;
    return {
      type: 'FeatureCollection' as const,
      features: (active?.trackSegments ?? []).map((coords, i) => ({
        type: 'Feature' as const,
        properties: {idx: i},
        geometry: {type: 'LineString' as const, coordinates: coords},
      })),
    };
  }, [satellites, selectedSatellite]);

  const issPosGeoJson = useMemo(
    () => ({
      type: 'FeatureCollection' as const,
      features: satellites.map((sat) => ({
        type: 'Feature' as const,
        properties: {
          id: sat.id,
          name: sat.name,
          category: sat.category,
          altitudeKm: Math.round(sat.altitudeKm),
        },
        geometry: {type: 'Point' as const, coordinates: [sat.lon, sat.lat]},
      })),
    }),
    [satellites],
  );

  const heritageGeoJson = useMemo(
    () => ({
      type: 'FeatureCollection' as const,
      features: heritageSites.map((h) => ({
        type: 'Feature' as const,
        properties: {
          id: h.id,
          name: isRtl && h.nameAr ? h.nameAr : h.nameEn,
          danger: h.danger ? 1 : 0,
        },
        geometry: {type: 'Point' as const, coordinates: [h.lon, h.lat]},
      })),
    }),
    [heritageSites, isRtl],
  );

  const biodiversityGeoJson = useMemo(
    () => ({
      type: 'FeatureCollection' as const,
      features: biodiversitySightings.map((b) => ({
        type: 'Feature' as const,
        properties: {
          id: b.id,
          label: b.vernacularName ?? b.species,
          kingdom: b.kingdom ?? '',
        },
        geometry: {type: 'Point' as const, coordinates: [b.lon, b.lat]},
      })),
    }),
    [biodiversitySightings],
  );

  const windGeoJson = useMemo(
    () => ({
      type: 'FeatureCollection' as const,
      features: windPoints.map((w) => {
        const dustVal = w.dust ?? 0;
        const aqiVal = w.aqi ?? 25;
        const severity =
          dustVal >= 120 || aqiVal >= 100
            ? 'high'
            : dustVal >= 45 || aqiVal >= 60
              ? 'moderate'
              : 'good';
        return {
          type: 'Feature' as const,
          properties: {
            id: w.id,
            speedKmh: Math.round(w.windSpeedKmh),
            dirDeg: Math.round(w.windDirDeg),
            arrowRotate: (Math.round(w.windDirDeg) + 180) % 360,
            tempC: w.temperatureC !== null ? Math.round(w.temperatureC) : null,
            pressureHpa: typeof w.pressureHpa === 'number' ? Math.round(w.pressureHpa) : null,
            pm25: w.pm25 !== null ? Math.round(w.pm25) : null,
            dust: w.dust !== null ? Math.round(w.dust) : null,
            aqi: w.aqi !== null ? Math.round(w.aqi) : null,
            severity,
          },
          geometry: {type: 'Point' as const, coordinates: [w.lon, w.lat]},
        };
      }),
    }),
    [windPoints],
  );

  const [terminatorTick, setTerminatorTick] = useState(() => Date.now());
  useEffect(() => {
    if (!layers.terminator) return;
    const id = globalThis.setInterval(() => setTerminatorTick(Date.now()), 60_000);
    return () => globalThis.clearInterval(id);
  }, [layers.terminator]);

  const terminatorGeoJson = useMemo(
    () => buildSolarTerminatorGeoJson(new Date(terminatorTick)),
    [terminatorTick],
  );

  const stationByIdRef = useRef(new Map<string, RadioStation>());
  const cameraByIdRef = useRef(new Map<string, PublicCamera>());
  const aircraftByHexRef = useRef(new Map<string, LiveAircraft>());
  const vesselByMmsiRef = useRef(new Map<string, LiveVessel>());
  const quakeByIdRef = useRef(new Map<string, EarthquakeEvent>());
  const disasterByIdRef = useRef(new Map<string, NaturalDisasterEvent>());
  const airportByIdRef = useRef(new Map<string, AirportFeature>());
  const portByIdRef = useRef(new Map<string, PortFeature>());
  const plantByIdRef = useRef(new Map<string, PowerPlantFeature>());
  const satByIdRef = useRef(new Map<number, SatelliteState>());
  const heritageByIdRef = useRef(new Map<string, HeritageSite>());
  const bioByIdRef = useRef(new Map<string, BiodiversitySighting>());
  const countryNamesRef = useRef(new Map<string, {en: string; ar: string}>());

  useEffect(() => {
    const map = new Map<string, RadioStation>();
    for (const st of radioStations) map.set(st.stationuuid, st);
    stationByIdRef.current = map;
  }, [radioStations]);

  useEffect(() => {
    const map = new Map<string, PublicCamera>();
    for (const cam of cameras) map.set(cam.id, cam);
    cameraByIdRef.current = map;
  }, [cameras]);

  useEffect(() => {
    const map = new Map<string, LiveAircraft>();
    for (const ac of aircraft) map.set(ac.hex, ac);
    aircraftByHexRef.current = map;
  }, [aircraft]);

  useEffect(() => {
    const map = new Map<string, LiveVessel>();
    for (const v of vessels) map.set(v.mmsi, v);
    vesselByMmsiRef.current = map;
  }, [vessels]);

  useEffect(() => {
    const map = new Map<string, EarthquakeEvent>();
    for (const q of earthquakes) map.set(q.id, q);
    quakeByIdRef.current = map;
  }, [earthquakes]);

  useEffect(() => {
    const map = new Map<string, NaturalDisasterEvent>();
    for (const d of disasters) map.set(d.id, d);
    disasterByIdRef.current = map;
  }, [disasters]);

  useEffect(() => {
    const map = new Map<string, AirportFeature>();
    for (const a of airports) map.set(a.id, a);
    airportByIdRef.current = map;
  }, [airports]);

  useEffect(() => {
    const map = new Map<string, PortFeature>();
    for (const p of ports) map.set(p.id, p);
    portByIdRef.current = map;
  }, [ports]);

  useEffect(() => {
    const map = new Map<string, PowerPlantFeature>();
    for (const p of powerPlants) map.set(p.id, p);
    plantByIdRef.current = map;
  }, [powerPlants]);

  useEffect(() => {
    const map = new Map<number, SatelliteState>();
    for (const sat of satellites) map.set(sat.id, sat);
    satByIdRef.current = map;
  }, [satellites]);

  useEffect(() => {
    const map = new Map<string, HeritageSite>();
    for (const h of heritageSites) map.set(h.id, h);
    heritageByIdRef.current = map;
  }, [heritageSites]);

  useEffect(() => {
    const map = new Map<string, BiodiversitySighting>();
    for (const b of biodiversitySightings) map.set(b.id, b);
    bioByIdRef.current = map;
  }, [biodiversitySightings]);

  useEffect(() => {
    const map = new Map<string, {en: string; ar: string}>();
    for (const c of countries) {
      if (c.ccn3) map.set(c.ccn3, {en: c.nameCommon, ar: c.nameArabic});
    }
    countryNamesRef.current = map;
  }, [countries]);

  const syncDynamicSources = (map: MapLibreMap, nowMs: number) => {
    if (!styleReadyRef.current) return;

    const acSrc = map.getSource(AIRCRAFT_SOURCE_ID) as GeoJSONSource | undefined;
    if (acSrc) {
      acSrc.setData(
        buildAircraftFeatureCollection(aircraftRef.current, nowMs) as unknown as GeoJSONSourceSpecification['data'],
      );
    }

    const vesselSrc = map.getSource(VESSELS_SOURCE_ID) as GeoJSONSource | undefined;
    if (vesselSrc) {
      vesselSrc.setData(
        buildVesselsFeatureCollection(vesselsRef.current, nowMs) as unknown as GeoJSONSourceSpecification['data'],
      );
    }

    const ringSrc = map.getSource(SELECTED_RING_SOURCE_ID) as GeoJSONSource | undefined;
    if (ringSrc) {
      ringSrc.setData(
        buildSelectedRingGeoJson(
          selectedAircraftRef.current,
          selectedVesselRef.current,
          nowMs,
        ) as unknown as GeoJSONSourceSpecification['data'],
      );
    }

    const routeLineSrc = map.getSource(ROUTE_LINE_SOURCE_ID) as GeoJSONSource | undefined;
    const routePointsSrc = map.getSource(ROUTE_POINTS_SOURCE_ID) as GeoJSONSource | undefined;
    if (routeLineSrc && routePointsSrc) {
      const routeData = buildRouteGeoJson(
        selectedAircraftRef.current,
        aircraftRouteRef.current,
        nowMs,
      );
      routeLineSrc.setData(routeData.lines as unknown as GeoJSONSourceSpecification['data']);
      routePointsSrc.setData(routeData.points as unknown as GeoJSONSourceSpecification['data']);
    }
  };

  const attachOverlays = (map: MapLibreMap) => {
    const worldGeoJson = getWorldCountriesGeoJson();
    const nowMs = Date.now();

    if (!map.hasImage(AIRCRAFT_ICON_ID)) {
      map.addImage(AIRCRAFT_ICON_ID, createPlaneImage());
    }
    if (!map.hasImage(SHIP_ICON_ID)) {
      map.addImage(SHIP_ICON_ID, createShipImage());
    }
    if (!map.hasImage(WIND_ARROW_ICON_ID)) {
      map.addImage(WIND_ARROW_ICON_ID, createWindArrowImage());
    }

    if (!map.getSource(COUNTRIES_SOURCE_ID)) {
      map.addSource(COUNTRIES_SOURCE_ID, {
        type: 'geojson',
        data: worldGeoJson as unknown as GeoJSONSourceSpecification['data'],
        promoteId: 'id',
      });
    }

    if (!map.getLayer(COUNTRIES_FILL_LAYER)) {
      map.addLayer({
        id: COUNTRIES_FILL_LAYER,
        type: 'fill',
        source: COUNTRIES_SOURCE_ID,
        paint: {
          'fill-color': [
            'case',
            ['boolean', ['feature-state', 'selected'], false],
            '#3b82f6',
            ['boolean', ['feature-state', 'hover'], false],
            '#22d3ee',
            isDark ? '#141923' : '#d8e2ee',
          ],
          'fill-opacity': [
            'case',
            ['boolean', ['feature-state', 'selected'], false],
            0.34,
            ['boolean', ['feature-state', 'hover'], false],
            0.22,
            isDark ? 0.3 : 0.18,
          ],
        },
      });
    }

    if (!map.getLayer(COUNTRIES_LINE_LAYER)) {
      map.addLayer({
        id: COUNTRIES_LINE_LAYER,
        type: 'line',
        source: COUNTRIES_SOURCE_ID,
        paint: {
          'line-color': isDark ? '#334155' : '#94a3b8',
          'line-width': 0.7,
          'line-opacity': 0.8,
        },
      });
    }

    if (!map.getLayer(COUNTRIES_SELECTED_LAYER)) {
      map.addLayer({
        id: COUNTRIES_SELECTED_LAYER,
        type: 'line',
        source: COUNTRIES_SOURCE_ID,
        paint: {
          'line-color': '#22d3ee',
          'line-width': [
            'case',
            ['boolean', ['feature-state', 'selected'], false],
            2,
            ['boolean', ['feature-state', 'hover'], false],
            1.4,
            0,
          ],
        },
      });
    }

    if (!map.getSource(RADIO_SOURCE_ID)) {
      map.addSource(RADIO_SOURCE_ID, {
        type: 'geojson',
        data: radioGeoJson as unknown as GeoJSONSourceSpecification['data'],
      });
    }

    if (!map.getLayer(RADIO_CIRCLE_LAYER)) {
      map.addLayer({
        id: RADIO_CIRCLE_LAYER,
        type: 'circle',
        source: RADIO_SOURCE_ID,
        paint: {
          'circle-radius': ['interpolate', ['linear'], ['zoom'], 1, 3, 5, 5, 9, 7],
          'circle-color': '#22d3ee',
          'circle-opacity': 0.85,
          'circle-stroke-width': 1.2,
          'circle-stroke-color': '#0b0d11',
        },
      });
    }

    if (!map.getSource(CAMERAS_SOURCE_ID)) {
      map.addSource(CAMERAS_SOURCE_ID, {
        type: 'geojson',
        data: camerasGeoJson as unknown as GeoJSONSourceSpecification['data'],
      });
    }

    if (!map.getLayer(CAMERAS_CIRCLE_LAYER)) {
      map.addLayer({
        id: CAMERAS_CIRCLE_LAYER,
        type: 'circle',
        source: CAMERAS_SOURCE_ID,
        paint: {
          'circle-radius': ['interpolate', ['linear'], ['zoom'], 2, 3.5, 6, 5.5, 11, 7.5],
          'circle-color': '#a855f7',
          'circle-opacity': 0.9,
          'circle-stroke-width': 1.5,
          'circle-stroke-color': '#0b0d11',
        },
      });
    }

    const initialRoute = buildRouteGeoJson(
      selectedAircraftRef.current,
      aircraftRouteRef.current,
      nowMs,
    );

    if (!map.getSource(ROUTE_LINE_SOURCE_ID)) {
      map.addSource(ROUTE_LINE_SOURCE_ID, {
        type: 'geojson',
        data: initialRoute.lines as unknown as GeoJSONSourceSpecification['data'],
      });
    }

    if (!map.getLayer(ROUTE_LINE_COMPLETED_LAYER)) {
      map.addLayer({
        id: ROUTE_LINE_COMPLETED_LAYER,
        type: 'line',
        source: ROUTE_LINE_SOURCE_ID,
        filter: ['==', ['get', 'leg'], 'completed'],
        layout: {'line-cap': 'round', 'line-join': 'round'},
        paint: {
          'line-color': '#fbbf24',
          'line-width': 2.8,
          'line-opacity': 0.92,
        },
      });
    }

    if (!map.getLayer(ROUTE_LINE_REMAINING_LAYER)) {
      map.addLayer({
        id: ROUTE_LINE_REMAINING_LAYER,
        type: 'line',
        source: ROUTE_LINE_SOURCE_ID,
        filter: ['==', ['get', 'leg'], 'remaining'],
        layout: {'line-cap': 'round', 'line-join': 'round'},
        paint: {
          'line-color': '#38bdf8',
          'line-width': 2.2,
          'line-dasharray': [2.5, 2],
          'line-opacity': 0.88,
        },
      });
    }

    if (!map.getSource(ROUTE_POINTS_SOURCE_ID)) {
      map.addSource(ROUTE_POINTS_SOURCE_ID, {
        type: 'geojson',
        data: initialRoute.points as unknown as GeoJSONSourceSpecification['data'],
      });
    }

    if (!map.getLayer(ROUTE_POINTS_CIRCLE_LAYER)) {
      map.addLayer({
        id: ROUTE_POINTS_CIRCLE_LAYER,
        type: 'circle',
        source: ROUTE_POINTS_SOURCE_ID,
        paint: {
          'circle-radius': 6,
          'circle-color': ['match', ['get', 'role'], 'origin', '#fbbf24', '#38bdf8'],
          'circle-stroke-width': 2,
          'circle-stroke-color': '#0b0d11',
        },
      });
    }

    if (!map.getLayer(ROUTE_POINTS_LABEL_LAYER)) {
      map.addLayer({
        id: ROUTE_POINTS_LABEL_LAYER,
        type: 'symbol',
        source: ROUTE_POINTS_SOURCE_ID,
        layout: {
          'text-field': ['get', 'code'],
          'text-size': 11,
          'text-offset': [0, 1.35],
          'text-anchor': 'top',
          'text-allow-overlap': true,
        },
        paint: {
          'text-color': isDark ? '#f8fafc' : '#0f172a',
          'text-halo-color': isDark ? '#090b10' : '#ffffff',
          'text-halo-width': 1.6,
        },
      });
    }

    if (!map.getSource(SELECTED_RING_SOURCE_ID)) {
      map.addSource(SELECTED_RING_SOURCE_ID, {
        type: 'geojson',
        data: buildSelectedRingGeoJson(
          selectedAircraftRef.current,
          selectedVesselRef.current,
          nowMs,
        ) as unknown as GeoJSONSourceSpecification['data'],
      });
    }

    if (!map.getLayer(SELECTED_RING_OUTER_LAYER)) {
      map.addLayer({
        id: SELECTED_RING_OUTER_LAYER,
        type: 'circle',
        source: SELECTED_RING_SOURCE_ID,
        paint: {
          'circle-radius': 20,
          'circle-color': ['get', 'color'],
          'circle-opacity': 0.16,
          'circle-stroke-width': 2,
          'circle-stroke-color': ['get', 'color'],
        },
      });
    }

    if (!map.getLayer(SELECTED_RING_INNER_LAYER)) {
      map.addLayer({
        id: SELECTED_RING_INNER_LAYER,
        type: 'circle',
        source: SELECTED_RING_SOURCE_ID,
        paint: {
          'circle-radius': 28,
          'circle-color': 'transparent',
          'circle-stroke-width': 1,
          'circle-stroke-color': ['get', 'color'],
          'circle-stroke-opacity': 0.45,
        },
      });
    }

    if (!map.getSource(VESSELS_SOURCE_ID)) {
      map.addSource(VESSELS_SOURCE_ID, {
        type: 'geojson',
        data: buildVesselsFeatureCollection(
          vesselsRef.current,
          nowMs,
        ) as unknown as GeoJSONSourceSpecification['data'],
      });
    }

    if (!map.getLayer(VESSELS_SYMBOL_LAYER)) {
      map.addLayer({
        id: VESSELS_SYMBOL_LAYER,
        type: 'symbol',
        source: VESSELS_SOURCE_ID,
        layout: {
          'icon-image': SHIP_ICON_ID,
          'icon-size': ['interpolate', ['linear'], ['zoom'], 2, 0.42, 6, 0.62, 10, 0.85, 13, 1.05],
          'icon-rotate': ['get', 'heading'],
          'icon-rotation-alignment': 'map',
          'icon-allow-overlap': true,
          'icon-ignore-placement': true,
        },
      });
    }

    if (!map.getSource(AIRCRAFT_SOURCE_ID)) {
      map.addSource(AIRCRAFT_SOURCE_ID, {
        type: 'geojson',
        data: buildAircraftFeatureCollection(
          aircraftRef.current,
          nowMs,
        ) as unknown as GeoJSONSourceSpecification['data'],
      });
    }

    if (!map.getLayer(AIRCRAFT_SYMBOL_LAYER)) {
      map.addLayer({
        id: AIRCRAFT_SYMBOL_LAYER,
        type: 'symbol',
        source: AIRCRAFT_SOURCE_ID,
        layout: {
          'icon-image': AIRCRAFT_ICON_ID,
          'icon-size': ['interpolate', ['linear'], ['zoom'], 2, 0.48, 6, 0.7, 10, 0.92, 13, 1.1],
          'icon-rotate': ['get', 'trackDeg'],
          'icon-rotation-alignment': 'map',
          'icon-allow-overlap': true,
          'icon-ignore-placement': true,
        },
      });
    }

    // Submarine cables
    if (!map.getSource(CABLES_SOURCE_ID)) {
      map.addSource(CABLES_SOURCE_ID, {
        type: 'geojson',
        data: (cablesGeoJson ?? {type: 'FeatureCollection', features: []}) as unknown as GeoJSONSourceSpecification['data'],
      });
    }
    if (!map.getLayer(CABLES_LINE_LAYER)) {
      map.addLayer({
        id: CABLES_LINE_LAYER,
        type: 'line',
        source: CABLES_SOURCE_ID,
        layout: {'line-cap': 'round', 'line-join': 'round'},
        paint: {
          'line-color': ['coalesce', ['get', 'color'], '#6366f1'],
          'line-width': ['interpolate', ['linear'], ['zoom'], 1, 1.1, 5, 1.8, 9, 2.5],
          'line-opacity': 0.72,
        },
      });
    }

    // Major Power Plants
    if (!map.getSource(POWER_SOURCE_ID)) {
      map.addSource(POWER_SOURCE_ID, {
        type: 'geojson',
        data: powerPlantsGeoJson as unknown as GeoJSONSourceSpecification['data'],
      });
    }
    if (!map.getLayer(POWER_CIRCLE_LAYER)) {
      map.addLayer({
        id: POWER_CIRCLE_LAYER,
        type: 'circle',
        source: POWER_SOURCE_ID,
        paint: {
          'circle-radius': ['interpolate', ['linear'], ['get', 'capacityMw'], 800, 3.2, 4000, 6.2, 12000, 9.5],
          'circle-color': [
            'match',
            ['get', 'fuel'],
            'Nuclear', '#a855f7',
            'Hydro', '#38bdf8',
            'Solar', '#facc15',
            'Wind', '#34d399',
            'Gas', '#fb923c',
            'Coal', '#94a3b8',
            '#eab308',
          ],
          'circle-opacity': 0.85,
          'circle-stroke-width': 1,
          'circle-stroke-color': '#090b10',
        },
      });
    }

    // Major Airports
    if (!map.getSource(AIRPORTS_SOURCE_ID)) {
      map.addSource(AIRPORTS_SOURCE_ID, {
        type: 'geojson',
        data: airportsGeoJson as unknown as GeoJSONSourceSpecification['data'],
      });
    }
    if (!map.getLayer(AIRPORTS_CIRCLE_LAYER)) {
      map.addLayer({
        id: AIRPORTS_CIRCLE_LAYER,
        type: 'circle',
        source: AIRPORTS_SOURCE_ID,
        paint: {
          'circle-radius': ['interpolate', ['linear'], ['zoom'], 1, 2.5, 5, 4.5, 9, 6.5],
          'circle-color': '#38bdf8',
          'circle-opacity': 0.88,
          'circle-stroke-width': 1.2,
          'circle-stroke-color': '#082f49',
        },
      });
    }

    // Major Seaports
    if (!map.getSource(PORTS_SOURCE_ID)) {
      map.addSource(PORTS_SOURCE_ID, {
        type: 'geojson',
        data: portsGeoJson as unknown as GeoJSONSourceSpecification['data'],
      });
    }
    if (!map.getLayer(PORTS_CIRCLE_LAYER)) {
      map.addLayer({
        id: PORTS_CIRCLE_LAYER,
        type: 'circle',
        source: PORTS_SOURCE_ID,
        paint: {
          'circle-radius': ['interpolate', ['linear'], ['zoom'], 1, 2.3, 5, 4.2, 9, 6],
          'circle-color': '#14b8a6',
          'circle-opacity': 0.88,
          'circle-stroke-width': 1.2,
          'circle-stroke-color': '#042f2e',
        },
      });
    }

    // Earthquakes (USGS)
    if (!map.getSource(QUAKES_SOURCE_ID)) {
      map.addSource(QUAKES_SOURCE_ID, {
        type: 'geojson',
        data: quakesGeoJson as unknown as GeoJSONSourceSpecification['data'],
      });
    }
    if (!map.getLayer(QUAKES_CIRCLE_LAYER)) {
      map.addLayer({
        id: QUAKES_CIRCLE_LAYER,
        type: 'circle',
        source: QUAKES_SOURCE_ID,
        paint: {
          'circle-radius': ['interpolate', ['linear'], ['get', 'magnitude'], 0, 3, 3, 6, 5, 11, 7, 18],
          'circle-color': [
            'interpolate',
            ['linear'],
            ['get', 'magnitude'],
            1, '#facc15',
            4, '#f97316',
            6, '#e11d48',
          ],
          'circle-opacity': 0.72,
          'circle-stroke-width': 1.4,
          'circle-stroke-color': '#fff1f2',
        },
      });
    }

    // Natural Disasters (NASA EONET)
    if (!map.getSource(DISASTERS_SOURCE_ID)) {
      map.addSource(DISASTERS_SOURCE_ID, {
        type: 'geojson',
        data: disastersGeoJson as unknown as GeoJSONSourceSpecification['data'],
      });
    }
    if (!map.getLayer(DISASTERS_CIRCLE_LAYER)) {
      map.addLayer({
        id: DISASTERS_CIRCLE_LAYER,
        type: 'circle',
        source: DISASTERS_SOURCE_ID,
        paint: {
          'circle-radius': ['interpolate', ['linear'], ['zoom'], 1, 5.5, 6, 8.5],
          'circle-color': '#f97316',
          'circle-opacity': 0.88,
          'circle-stroke-width': 2,
          'circle-stroke-color': '#fef08a',
        },
      });
    }

    // Solar Terminator (Day/Night shadow)
    if (!map.getSource(TERMINATOR_POLY_SOURCE_ID)) {
      map.addSource(TERMINATOR_POLY_SOURCE_ID, {
        type: 'geojson',
        data: terminatorGeoJson.polygon as unknown as GeoJSONSourceSpecification['data'],
      });
    }
    if (!map.getLayer(TERMINATOR_FILL_LAYER)) {
      map.addLayer(
        {
          id: TERMINATOR_FILL_LAYER,
          type: 'fill',
          source: TERMINATOR_POLY_SOURCE_ID,
          paint: {
            'fill-color': '#020617',
            'fill-opacity': isDark ? 0.34 : 0.24,
          },
        },
        COUNTRIES_LINE_LAYER,
      );
    }
    if (!map.getSource(TERMINATOR_LINE_SOURCE_ID)) {
      map.addSource(TERMINATOR_LINE_SOURCE_ID, {
        type: 'geojson',
        data: terminatorGeoJson.line as unknown as GeoJSONSourceSpecification['data'],
      });
    }
    if (!map.getLayer(TERMINATOR_LINE_LAYER)) {
      map.addLayer({
        id: TERMINATOR_LINE_LAYER,
        type: 'line',
        source: TERMINATOR_LINE_SOURCE_ID,
        paint: {
          'line-color': '#fbbf24',
          'line-width': 1.4,
          'line-dasharray': [4, 3],
          'line-opacity': 0.55,
        },
      });
    }

    // UNESCO World Heritage Sites
    if (!map.getSource(HERITAGE_SOURCE_ID)) {
      map.addSource(HERITAGE_SOURCE_ID, {
        type: 'geojson',
        data: heritageGeoJson as unknown as GeoJSONSourceSpecification['data'],
      });
    }
    if (!map.getLayer(HERITAGE_CIRCLE_LAYER)) {
      map.addLayer({
        id: HERITAGE_CIRCLE_LAYER,
        type: 'circle',
        source: HERITAGE_SOURCE_ID,
        paint: {
          'circle-radius': ['interpolate', ['linear'], ['zoom'], 1, 2.8, 5, 4.8, 9, 7],
          'circle-color': ['match', ['get', 'danger'], 1, '#f43f5e', '#f59e0b'],
          'circle-opacity': 0.9,
          'circle-stroke-width': 1.3,
          'circle-stroke-color': '#fffbeb',
        },
      });
    }

    // GBIF Biodiversity Sightings
    if (!map.getSource(BIODIVERSITY_SOURCE_ID)) {
      map.addSource(BIODIVERSITY_SOURCE_ID, {
        type: 'geojson',
        data: biodiversityGeoJson as unknown as GeoJSONSourceSpecification['data'],
      });
    }
    if (!map.getLayer(BIODIVERSITY_CIRCLE_LAYER)) {
      map.addLayer({
        id: BIODIVERSITY_CIRCLE_LAYER,
        type: 'circle',
        source: BIODIVERSITY_SOURCE_ID,
        paint: {
          'circle-radius': ['interpolate', ['linear'], ['zoom'], 1, 3.2, 5, 5.2, 9, 7],
          'circle-color': '#84cc16',
          'circle-opacity': 0.88,
          'circle-stroke-width': 1.2,
          'circle-stroke-color': '#1a2e05',
        },
      });
    }

    // Live Wind, Dust & AQI global grid (Open-Meteo batch API)
    if (!map.getSource(WIND_SOURCE_ID)) {
      map.addSource(WIND_SOURCE_ID, {
        type: 'geojson',
        data: windGeoJson as unknown as GeoJSONSourceSpecification['data'],
      });
    }
    if (!map.getLayer(WIND_CIRCLE_LAYER)) {
      map.addLayer({
        id: WIND_CIRCLE_LAYER,
        type: 'circle',
        source: WIND_SOURCE_ID,
        paint: {
          'circle-radius': ['interpolate', ['linear'], ['get', 'speedKmh'], 0, 14, 20, 19, 45, 26],
          'circle-color': [
            'match',
            ['get', 'severity'],
            'high', '#e11d48',
            'moderate', '#f59e0b',
            '#38bdf8',
          ],
          'circle-opacity': 0.34,
          'circle-stroke-width': 1.4,
          'circle-stroke-color': [
            'match',
            ['get', 'severity'],
            'high', '#fda4af',
            'moderate', '#fde68a',
            '#7dd3fc',
          ],
          'circle-stroke-opacity': 0.65,
        },
      });
    }
    if (!map.getLayer(WIND_ARROW_LAYER)) {
      map.addLayer({
        id: WIND_ARROW_LAYER,
        type: 'symbol',
        source: WIND_SOURCE_ID,
        layout: {
          'icon-image': WIND_ARROW_ICON_ID,
          'icon-size': 0.82,
          'icon-rotate': ['get', 'arrowRotate'],
          'icon-rotation-alignment': 'map',
          'icon-allow-overlap': true,
          'icon-ignore-placement': true,
          'text-field': ['concat', ['to-string', ['get', 'speedKmh']], ' km/h'],
          'text-size': 10,
          'text-offset': [0, 1.85],
          'text-allow-overlap': false,
        },
        paint: {
          'icon-opacity': 0.92,
          'text-color': isDark ? '#e0f2fe' : '#0f172a',
          'text-halo-color': isDark ? '#020617' : '#ffffff',
          'text-halo-width': 1.2,
          'text-opacity': 0.9,
        },
      });
    }

    // Live Active Satellites & Selected/ISS Orbital Track
    if (!map.getSource(ISS_TRACK_SOURCE_ID)) {
      map.addSource(ISS_TRACK_SOURCE_ID, {
        type: 'geojson',
        data: issTrackGeoJson as unknown as GeoJSONSourceSpecification['data'],
      });
    }
    if (!map.getLayer(ISS_TRACK_LINE_LAYER)) {
      map.addLayer({
        id: ISS_TRACK_LINE_LAYER,
        type: 'line',
        source: ISS_TRACK_SOURCE_ID,
        layout: {'line-cap': 'round', 'line-join': 'round'},
        paint: {
          'line-color': '#22d3ee',
          'line-width': 2.2,
          'line-dasharray': [3, 2],
          'line-opacity': 0.85,
        },
      });
    }
    if (!map.getSource(ISS_POS_SOURCE_ID)) {
      map.addSource(ISS_POS_SOURCE_ID, {
        type: 'geojson',
        data: issPosGeoJson as unknown as GeoJSONSourceSpecification['data'],
      });
    }
    if (!map.getLayer(ISS_POS_HALO_LAYER)) {
      map.addLayer({
        id: ISS_POS_HALO_LAYER,
        type: 'circle',
        source: ISS_POS_SOURCE_ID,
        filter: ['==', ['get', 'category'], 'iss'],
        paint: {
          'circle-radius': 18,
          'circle-color': '#22d3ee',
          'circle-opacity': 0.18,
          'circle-stroke-width': 1.5,
          'circle-stroke-color': '#67e8f9',
        },
      });
    }
    if (!map.getLayer(ISS_POS_DOT_LAYER)) {
      map.addLayer({
        id: ISS_POS_DOT_LAYER,
        type: 'circle',
        source: ISS_POS_SOURCE_ID,
        paint: {
          'circle-radius': [
            'match',
            ['get', 'category'],
            'iss', 6.8,
            'telescope', 5.8,
            'station', 5.8,
            4.2,
          ],
          'circle-color': [
            'match',
            ['get', 'category'],
            'iss', '#cffafe',
            'telescope', '#e879f9',
            'starlink', '#60a5fa',
            'station', '#fde047',
            '#38bdf8',
          ],
          'circle-stroke-width': 1.8,
          'circle-stroke-color': '#083344',
        },
      });
    }

    if (!map.getSource(MEASURE_LINE_SOURCE_ID)) {
      map.addSource(MEASURE_LINE_SOURCE_ID, {
        type: 'geojson',
        data: {type: 'FeatureCollection', features: []},
      });
    }
    if (!map.getLayer(MEASURE_LINE_LAYER)) {
      map.addLayer({
        id: MEASURE_LINE_LAYER,
        type: 'line',
        source: MEASURE_LINE_SOURCE_ID,
        layout: {'line-join': 'round', 'line-cap': 'round'},
        paint: {
          'line-color': '#22d3ee',
          'line-width': 2.6,
          'line-dasharray': [2.2, 1.8],
          'line-opacity': 0.95,
        },
      });
    }
    if (!map.getSource(MEASURE_POINTS_SOURCE_ID)) {
      map.addSource(MEASURE_POINTS_SOURCE_ID, {
        type: 'geojson',
        data: {type: 'FeatureCollection', features: []},
      });
    }
    if (!map.getLayer(MEASURE_POINTS_CIRCLE_LAYER)) {
      map.addLayer({
        id: MEASURE_POINTS_CIRCLE_LAYER,
        type: 'circle',
        source: MEASURE_POINTS_SOURCE_ID,
        paint: {
          'circle-radius': 8,
          'circle-color': '#06b6d4',
          'circle-stroke-width': 2.2,
          'circle-stroke-color': '#ecfeff',
        },
      });
    }
    if (!map.getLayer(MEASURE_POINTS_LABEL_LAYER)) {
      map.addLayer({
        id: MEASURE_POINTS_LABEL_LAYER,
        type: 'symbol',
        source: MEASURE_POINTS_SOURCE_ID,
        layout: {
          'text-field': ['get', 'label'],
          'text-size': 11,
          'text-font': ['Open Sans Bold', 'Arial Unicode MS Bold'],
          'text-allow-overlap': true,
        },
        paint: {
          'text-color': '#083344',
        },
      });
    }

    styleReadyRef.current = true;
    setStyleRevision((r) => r + 1);
  };

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    styleReadyRef.current = false;
    fallbackAttemptedRef.current = false;
    setMapError(null);

    try {
      ensureMapLibreWorker();
      const style = resolveMapStyle(mapStylePreset, isDark);
      const map = new MapLibreMap({
        container,
        style,
        center: [APP_CONFIG.defaultMapView.longitude, APP_CONFIG.defaultMapView.latitude],
        zoom: APP_CONFIG.defaultMapView.zoom,
        minZoom: 1,
        maxZoom: 16,
        attributionControl: false,
        renderWorldCopies: true,
      });

      map.addControl(
        new AttributionControl({
          compact: false,
          customAttribution: `${MAP_STYLE_PRESETS[mapStylePreset].attribution} · Natural Earth · Digitraffic AIS · ADSBDB`,
        }),
        'bottom-right',
      );

      map.addControl(
        new NavigationControl({
          visualizePitch: false,
          showCompass: true,
        }),
        'bottom-right',
      );

      const emitCenter = () => {
        const center = map.getCenter();
        const bounds = map.getBounds();
        setZoomLevel(map.getZoom());
        onCenterChange({
          lat: center.lat,
          lon: center.lng,
          zoom: map.getZoom(),
          bbox: [bounds.getSouth(), bounds.getWest(), bounds.getNorth(), bounds.getEast()],
        });
      };

      map.on('load', () => {
        attachOverlays(map);
        emitCenter();
      });

      map.on('error', (event) => {
        const msg = event?.error instanceof Error ? event.error.message : String(event?.error ?? '');
        const lower = msg.toLowerCase();
        if (lower.includes('worker')) {
          setMapError(msg || t.map.unavailableDefault);
          return;
        }
        if (
          mapStylePreset !== 'graticule' &&
          !fallbackAttemptedRef.current &&
          !styleReadyRef.current
        ) {
          fallbackAttemptedRef.current = true;
          map.setStyle(resolveMapStyle('graticule', isDark));
          map.once('styledata', () => attachOverlays(map));
        }
      });

      map.on('moveend', emitCenter);

      map.on('mousemove', (event) => {
        setPointerCoords({lat: event.lngLat.lat, lng: event.lngLat.lng});
      });

      map.on('mousemove', COUNTRIES_FILL_LAYER, (event: MapLayerMouseEvent) => {
        const feature = event.features?.[0];
        const fid = feature?.properties?.id ? String(feature.properties.id) : null;
        if (!fid) return;

        map.getCanvas().style.cursor = 'pointer';
        if (hoveredIdRef.current && hoveredIdRef.current !== fid) {
          map.setFeatureState({source: COUNTRIES_SOURCE_ID, id: hoveredIdRef.current}, {hover: false});
        }
        hoveredIdRef.current = fid;
        map.setFeatureState({source: COUNTRIES_SOURCE_ID, id: fid}, {hover: true});

        const localized = countryNamesRef.current.get(fid);
        const fallbackName = String(feature?.properties?.name ?? fid);
        setHoveredCountryName(localized ? (isRtl ? localized.ar : localized.en) : fallbackName);
      });

      map.on('mouseleave', COUNTRIES_FILL_LAYER, () => {
        map.getCanvas().style.cursor = '';
        if (hoveredIdRef.current) {
          map.setFeatureState({source: COUNTRIES_SOURCE_ID, id: hoveredIdRef.current}, {hover: false});
          hoveredIdRef.current = null;
        }
        setHoveredCountryName(null);
      });

      const bindPointHover = (
        layerId: string,
        getLabel: (props: Record<string, unknown>) => string,
      ) => {
        map.on('mouseenter', layerId, (event: MapLayerMouseEvent) => {
          map.getCanvas().style.cursor = 'pointer';
          const props = (event.features?.[0]?.properties ?? {}) as Record<string, unknown>;
          setHoveredPointLabel(getLabel(props));
        });
        map.on('mouseleave', layerId, () => {
          map.getCanvas().style.cursor = '';
          setHoveredPointLabel(null);
        });
      };

      bindPointHover(RADIO_CIRCLE_LAYER, (props) => `📻 ${String(props.name ?? 'Radio')}`);
      bindPointHover(CAMERAS_CIRCLE_LAYER, (props) => `📷 ${String(props.name ?? 'Camera')}`);
      bindPointHover(QUAKES_CIRCLE_LAYER, (props) => `🌐 M ${Number(props.magnitude ?? 0).toFixed(1)} · ${String(props.place ?? '')}`);
      bindPointHover(DISASTERS_CIRCLE_LAYER, (props) => `🔥 ${String(props.categoryTitle ?? '')} · ${String(props.title ?? '')}`);
      bindPointHover(AIRPORTS_CIRCLE_LAYER, (props) => `🛫 ${String(props.code ?? '')} ${String(props.name ?? 'Airport')}`.trim());
      bindPointHover(PORTS_CIRCLE_LAYER, (props) => `⚓ ${String(props.name ?? 'Seaport')}`);
      bindPointHover(POWER_CIRCLE_LAYER, (props) => `⚡ ${String(props.name ?? 'Plant')} · ${Number(props.capacityMw ?? 0)} MW (${String(props.fuel ?? '')})`);
      bindPointHover(ISS_POS_DOT_LAYER, (props) => `🛰 ${String(props.name ?? 'ISS')} · ${Number(props.altitudeKm ?? 408)} km`);
      bindPointHover(CABLES_LINE_LAYER, (props) => `🔌 ${String(props.name ?? 'Submarine Cable')}`);
      bindPointHover(HERITAGE_CIRCLE_LAYER, (props) => `🏛 ${String(props.name ?? 'Heritage Site')}`);
      bindPointHover(BIODIVERSITY_CIRCLE_LAYER, (props) => `🌿 ${String(props.label ?? 'Species')}`);
      const formatWindTooltip = (props: Record<string, unknown>) => {
        const parts = [`💨 ${Number(props.speedKmh ?? 0)} km/h (${Number(props.dirDeg ?? 0)}°)`];
        if (typeof props.tempC === 'number') parts.push(`${props.tempC}°C`);
        if (typeof props.pressureHpa === 'number') parts.push(`${props.pressureHpa} hPa`);
        if (typeof props.aqi === 'number') parts.push(`AQI ${props.aqi}`);
        if (typeof props.pm25 === 'number') parts.push(`PM2.5 ${props.pm25}`);
        if (typeof props.dust === 'number') parts.push(`Dust ${props.dust}`);
        return parts.join(' · ');
      };
      bindPointHover(WIND_CIRCLE_LAYER, formatWindTooltip);
      bindPointHover(WIND_ARROW_LAYER, formatWindTooltip);
      bindPointHover(AIRCRAFT_SYMBOL_LAYER, (props) => {
        const callsign = String(props.callsign ?? 'Aircraft');
        const alt = typeof props.altitudeFt === 'number' ? `${formatNumber(props.altitudeFt)} ft` : '';
        const spd =
          typeof props.groundSpeedKt === 'number' ? `${formatNumber(props.groundSpeedKt)} kt` : '';
        return [`✈ ${callsign}`, alt, spd].filter(Boolean).join(' · ');
      });
      bindPointHover(VESSELS_SYMBOL_LAYER, (props) => {
        const name = String(props.name ?? 'Vessel');
        const dest = String(props.destination ?? '').trim();
        const sog = typeof props.sog === 'number' ? `${props.sog.toFixed(1)} kt` : '';
        return [`🚢 ${name}`, dest ? `→ ${dest}` : '', sog].filter(Boolean).join(' · ');
      });

      map.on('click', (event) => {
        if (drawModeRef.current) {
          return;
        }
        const simState = useMilitarySimStore.getState();
        if (simState.placementMode.kind !== 'idle') {
          const coord: [number, number] = [event.lngLat.lng, event.lngLat.lat];
          if (simState.placementMode.kind === 'place-unit') {
            simState.deployUnit(simState.placementMode.systemId, coord);
          } else if (simState.placementMode.kind === 'set-origin') {
            simState.setUnitOrigin(simState.placementMode.unitId, coord);
          } else if (simState.placementMode.kind === 'set-destination') {
            simState.setUnitDestination(simState.placementMode.unitId, coord);
          }
          return;
        }
        if (
          map.getLayer('saqr-sim-units-symbol') &&
          map.queryRenderedFeatures(event.point, {layers: ['saqr-sim-units-symbol']}).length > 0
        ) {
          return;
        }
        if (measureModeRef.current) {
          addMeasurePoint([event.lngLat.lng, event.lngLat.lat]);
          return;
        }
        const pad = 8;
        const hitBox: [[number, number], [number, number]] = [
          [event.point.x - pad, event.point.y - pad],
          [event.point.x + pad, event.point.y + pad],
        ];

        const entityLayers = [
          ISS_POS_DOT_LAYER,
          ISS_POS_HALO_LAYER,
          AIRCRAFT_SYMBOL_LAYER,
          VESSELS_SYMBOL_LAYER,
          QUAKES_CIRCLE_LAYER,
          DISASTERS_CIRCLE_LAYER,
          CAMERAS_CIRCLE_LAYER,
          RADIO_CIRCLE_LAYER,
          AIRPORTS_CIRCLE_LAYER,
          PORTS_CIRCLE_LAYER,
          POWER_CIRCLE_LAYER,
          HERITAGE_CIRCLE_LAYER,
          BIODIVERSITY_CIRCLE_LAYER,
          CABLES_LINE_LAYER,
        ].filter((layerId) => Boolean(map.getLayer(layerId)));
        const entityHits =
          entityLayers.length > 0 ? map.queryRenderedFeatures(hitBox, {layers: entityLayers}) : [];

        if (entityHits.length > 0) {
          const issHit = entityHits.find(
            (h) => h.layer.id === ISS_POS_DOT_LAYER || h.layer.id === ISS_POS_HALO_LAYER,
          );
          if (issHit) {
            const satId = Number(issHit.properties?.id ?? 25544);
            const sat = satByIdRef.current.get(satId) ?? Array.from(satByIdRef.current.values())[0];
            if (sat) {
              selectSatellite(sat);
              return;
            }
          }
          const acHit = entityHits.find((h) => h.layer.id === AIRCRAFT_SYMBOL_LAYER);
          if (acHit) {
            const ac = aircraftByHexRef.current.get(String(acHit.properties?.hex ?? ''));
            if (ac) {
              selectAircraft(ac);
              return;
            }
          }
          const vesselHit = entityHits.find((h) => h.layer.id === VESSELS_SYMBOL_LAYER);
          if (vesselHit) {
            const v = vesselByMmsiRef.current.get(String(vesselHit.properties?.mmsi ?? ''));
            if (v) {
              selectVessel(v);
              return;
            }
          }
          const quakeHit = entityHits.find((h) => h.layer.id === QUAKES_CIRCLE_LAYER);
          if (quakeHit) {
            const q = quakeByIdRef.current.get(String(quakeHit.properties?.id ?? ''));
            if (q) {
              selectEarthquake(q);
              return;
            }
          }
          const disHit = entityHits.find((h) => h.layer.id === DISASTERS_CIRCLE_LAYER);
          if (disHit) {
            const d = disasterByIdRef.current.get(String(disHit.properties?.id ?? ''));
            if (d) {
              selectDisaster(d);
              return;
            }
          }
          const camHit = entityHits.find((h) => h.layer.id === CAMERAS_CIRCLE_LAYER);
          if (camHit) {
            const id = String(camHit.properties?.id ?? '');
            if (id && cameraByIdRef.current.has(id)) {
              setInspectorTab('cameras');
              selectCameraId(id);
              return;
            }
          }
          const radioHit = entityHits.find((h) => h.layer.id === RADIO_CIRCLE_LAYER);
          if (radioHit) {
            const st = stationByIdRef.current.get(String(radioHit.properties?.stationuuid ?? ''));
            if (st) {
              playStation(st);
              return;
            }
          }
          const apHit = entityHits.find((h) => h.layer.id === AIRPORTS_CIRCLE_LAYER);
          if (apHit) {
            const ap = airportByIdRef.current.get(String(apHit.properties?.id ?? ''));
            if (ap) {
              selectAirport(ap);
              return;
            }
          }
          const portHit = entityHits.find((h) => h.layer.id === PORTS_CIRCLE_LAYER);
          if (portHit) {
            const p = portByIdRef.current.get(String(portHit.properties?.id ?? ''));
            if (p) {
              selectPort(p);
              return;
            }
          }
          const ppHit = entityHits.find((h) => h.layer.id === POWER_CIRCLE_LAYER);
          if (ppHit) {
            const p = plantByIdRef.current.get(String(ppHit.properties?.id ?? ''));
            if (p) {
              selectPowerPlant(p);
              return;
            }
          }
          const heritageHit = entityHits.find((h) => h.layer.id === HERITAGE_CIRCLE_LAYER);
          if (heritageHit) {
            const h = heritageByIdRef.current.get(String(heritageHit.properties?.id ?? ''));
            if (h) {
              selectHeritage(h);
              return;
            }
          }
          const bioHit = entityHits.find((h) => h.layer.id === BIODIVERSITY_CIRCLE_LAYER);
          if (bioHit) {
            const b = bioByIdRef.current.get(String(bioHit.properties?.id ?? ''));
            if (b) {
              selectBiodiversity(b);
              return;
            }
          }
          const cableHit = entityHits.find((h) => h.layer.id === CABLES_LINE_LAYER);
          if (cableHit) {
            selectCable({
              id: String(cableHit.properties?.id ?? ''),
              name: String(cableHit.properties?.name ?? 'Submarine Cable'),
              color: String(cableHit.properties?.color ?? '#6366f1'),
              featureId: String(cableHit.properties?.feature_id ?? ''),
            });
            return;
          }
        }

        // Check clickable ADM1 province/governorate polygons BEFORE country fill
        if (map.getLayer(ADMIN_BOUNDARIES_FILL_LAYER)) {
          const regionHits = map.queryRenderedFeatures(event.point, {
            layers: [ADMIN_BOUNDARIES_FILL_LAYER],
          });
          const hitProps = regionHits[0]?.properties;
          const shapeID = String(hitProps?.shapeID ?? '');
          const shapeName = String(hitProps?.shapeName ?? '');
          const matchedFeature = adminBoundariesRef.current?.features.find(
            (f) =>
              String((f.properties as Record<string, unknown> | null)?.shapeID ?? '') === shapeID ||
              String((f.properties as Record<string, unknown> | null)?.shapeName ?? '') === shapeName,
          );
          if (matchedFeature && selectedCountryCcn3Ref.current) {
            let areaKm2 = 0;
            let centerCoord: [number, number] = [event.lngLat.lat, event.lngLat.lng];
            let boundsArr: [[number, number], [number, number]] = [
              [event.lngLat.lng - 0.5, event.lngLat.lat - 0.5],
              [event.lngLat.lng + 0.5, event.lngLat.lat + 0.5],
            ];
            try {
              areaKm2 =
                area(matchedFeature as GeoJSON.Feature<GeoJSON.Polygon | GeoJSON.MultiPolygon>) /
                1_000_000;
            } catch {
              // ignore
            }
            try {
              const c = centroid(matchedFeature as GeoJSON.Feature<GeoJSON.Polygon | GeoJSON.MultiPolygon>);
              centerCoord = [c.geometry.coordinates[1], c.geometry.coordinates[0]];
            } catch {
              // ignore
            }
            try {
              const b = bbox(matchedFeature as GeoJSON.Feature<GeoJSON.Polygon | GeoJSON.MultiPolygon>);
              boundsArr = [
                [b[0], b[1]],
                [b[2], b[3]],
              ];
            } catch {
              // ignore
            }
            const props = (matchedFeature.properties ?? {}) as Record<string, unknown>;
            selectAdminRegionRef.current({
              shapeID: String(props.shapeID ?? shapeID),
              shapeName: String(props.shapeName ?? shapeName),
              shapeISO: String(props.shapeISO ?? ''),
              countryCcn3: selectedCountryCcn3Ref.current,
              countryCca3: String(props.shapeGroup ?? ''),
              countryName: selectedCountryNameRef.current ?? '',
              areaKm2,
              centroid: centerCoord,
              bounds: boundsArr,
              feature: matchedFeature,
            });
            return;
          }
        }

        if (map.getLayer(COUNTRIES_FILL_LAYER)) {
          const countryHits = map.queryRenderedFeatures(event.point, {
            layers: [COUNTRIES_FILL_LAYER],
          });
          const ccn3 = String(countryHits[0]?.properties?.id ?? '');
          const countryName = String(countryHits[0]?.properties?.name ?? '');
          if (ccn3) {
            selectCountry(ccn3, 'info', countryName || undefined);
          }
        }
      });

      mapRef.current = map;
      return () => {
        map.remove();
        mapRef.current = null;
        styleReadyRef.current = false;
      };
    } catch (error) {
      setMapError(error instanceof Error ? error.message : t.map.unavailableDefault);
      return undefined;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapStylePreset, isDark]);

  // Keep radio & camera GeoJSON synced
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !styleReadyRef.current) return;
    const radioSrc = map.getSource(RADIO_SOURCE_ID) as GeoJSONSource | undefined;
    radioSrc?.setData(radioGeoJson as unknown as GeoJSONSourceSpecification['data']);
  }, [radioGeoJson, styleRevision]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !styleReadyRef.current) return;
    const camSrc = map.getSource(CAMERAS_SOURCE_ID) as GeoJSONSource | undefined;
    camSrc?.setData(camerasGeoJson as unknown as GeoJSONSourceSpecification['data']);
  }, [camerasGeoJson, styleRevision]);

  // Keep new Turn 9 overlay GeoJSON sources synced
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !styleReadyRef.current) return;
    (map.getSource(QUAKES_SOURCE_ID) as GeoJSONSource | undefined)?.setData(quakesGeoJson as unknown as GeoJSONSourceSpecification['data']);
  }, [quakesGeoJson, styleRevision]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !styleReadyRef.current) return;
    (map.getSource(DISASTERS_SOURCE_ID) as GeoJSONSource | undefined)?.setData(disastersGeoJson as unknown as GeoJSONSourceSpecification['data']);
  }, [disastersGeoJson, styleRevision]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !styleReadyRef.current) return;
    (map.getSource(AIRPORTS_SOURCE_ID) as GeoJSONSource | undefined)?.setData(airportsGeoJson as unknown as GeoJSONSourceSpecification['data']);
  }, [airportsGeoJson, styleRevision]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !styleReadyRef.current) return;
    (map.getSource(PORTS_SOURCE_ID) as GeoJSONSource | undefined)?.setData(portsGeoJson as unknown as GeoJSONSourceSpecification['data']);
  }, [portsGeoJson, styleRevision]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !styleReadyRef.current) return;
    (map.getSource(POWER_SOURCE_ID) as GeoJSONSource | undefined)?.setData(powerPlantsGeoJson as unknown as GeoJSONSourceSpecification['data']);
  }, [powerPlantsGeoJson, styleRevision]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !styleReadyRef.current) return;
    (map.getSource(CABLES_SOURCE_ID) as GeoJSONSource | undefined)?.setData(
      (cablesGeoJson ?? {type: 'FeatureCollection', features: []}) as unknown as GeoJSONSourceSpecification['data'],
    );
  }, [cablesGeoJson, styleRevision]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !styleReadyRef.current) return;
    (map.getSource(ISS_TRACK_SOURCE_ID) as GeoJSONSource | undefined)?.setData(issTrackGeoJson as unknown as GeoJSONSourceSpecification['data']);
    (map.getSource(ISS_POS_SOURCE_ID) as GeoJSONSource | undefined)?.setData(issPosGeoJson as unknown as GeoJSONSourceSpecification['data']);
  }, [issPosGeoJson, issTrackGeoJson, styleRevision]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !styleReadyRef.current) return;
    (map.getSource(HERITAGE_SOURCE_ID) as GeoJSONSource | undefined)?.setData(heritageGeoJson as unknown as GeoJSONSourceSpecification['data']);
  }, [heritageGeoJson, styleRevision]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !styleReadyRef.current) return;
    (map.getSource(BIODIVERSITY_SOURCE_ID) as GeoJSONSource | undefined)?.setData(biodiversityGeoJson as unknown as GeoJSONSourceSpecification['data']);
  }, [biodiversityGeoJson, styleRevision]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !styleReadyRef.current) return;
    (map.getSource(WIND_SOURCE_ID) as GeoJSONSource | undefined)?.setData(windGeoJson as unknown as GeoJSONSourceSpecification['data']);
  }, [windGeoJson, styleRevision]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !styleReadyRef.current) return;
    (map.getSource(TERMINATOR_POLY_SOURCE_ID) as GeoJSONSource | undefined)?.setData(terminatorGeoJson.polygon as unknown as GeoJSONSourceSpecification['data']);
    (map.getSource(TERMINATOR_LINE_SOURCE_ID) as GeoJSONSource | undefined)?.setData(terminatorGeoJson.line as unknown as GeoJSONSourceSpecification['data']);
  }, [terminatorGeoJson, styleRevision]);

  // 3D Globe / flat Mercator projection toggle
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !styleReadyRef.current) return;
    try {
      (map as unknown as {setProjection: (spec: {type: string}) => void}).setProjection({
        type: projection,
      });
    } catch {
      // Fallback gracefully if older WebGL renderer rejects globe projection
    }
  }, [projection, styleRevision]);

  // Apply dynamic per-layer opacity sliders cleanly
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !styleReadyRef.current) return;
    const op = (id: keyof typeof layerOpacity, fallback: number) =>
      Math.max(0.05, Math.min(1, layerOpacity[id] ?? fallback));

    if (map.getLayer(TERMINATOR_FILL_LAYER)) {
      map.setPaintProperty(TERMINATOR_FILL_LAYER, 'fill-opacity', op('terminator', 0.34));
    }
    if (map.getLayer(RADAR_RASTER_LAYER)) {
      map.setPaintProperty(RADAR_RASTER_LAYER, 'raster-opacity', op('radar', 0.62));
    }
    if (map.getLayer(GIBS_RASTER_LAYER)) {
      map.setPaintProperty(GIBS_RASTER_LAYER, 'raster-opacity', op('satelliteImagery', 0.78));
    }
    if (map.getLayer(WIND_CIRCLE_LAYER)) {
      map.setPaintProperty(WIND_CIRCLE_LAYER, 'circle-opacity', op('wind', 0.85) * 0.42);
      map.setPaintProperty(WIND_CIRCLE_LAYER, 'circle-stroke-opacity', op('wind', 0.85) * 0.72);
    }
    if (map.getLayer(WIND_ARROW_LAYER)) {
      const wOp = op('wind', 0.85);
      map.setPaintProperty(WIND_ARROW_LAYER, 'icon-opacity', wOp);
      map.setPaintProperty(WIND_ARROW_LAYER, 'text-opacity', wOp);
    }
    if (map.getLayer(CABLES_LINE_LAYER)) {
      map.setPaintProperty(CABLES_LINE_LAYER, 'line-opacity', op('cables', 0.72));
    }
    if (map.getLayer(QUAKES_CIRCLE_LAYER)) {
      map.setPaintProperty(QUAKES_CIRCLE_LAYER, 'circle-opacity', op('earthquakes', 0.72));
    }
    if (map.getLayer(HERITAGE_CIRCLE_LAYER)) {
      map.setPaintProperty(HERITAGE_CIRCLE_LAYER, 'circle-opacity', op('heritage', 0.9));
    }
    if (map.getLayer(BIODIVERSITY_CIRCLE_LAYER)) {
      map.setPaintProperty(BIODIVERSITY_CIRCLE_LAYER, 'circle-opacity', op('biodiversity', 0.88));
    }
    if (map.getLayer(ADMIN_BOUNDARIES_FILL_LAYER)) {
      map.setPaintProperty(ADMIN_BOUNDARIES_FILL_LAYER, 'fill-opacity', op('adminBoundaries', 0.65) * 0.2);
    }
    if (map.getLayer(ADMIN_BOUNDARIES_LINE_LAYER)) {
      map.setPaintProperty(ADMIN_BOUNDARIES_LINE_LAYER, 'line-opacity', op('adminBoundaries', 0.65));
    }
    if (map.getLayer(ADMIN_BOUNDARIES_LABEL_LAYER)) {
      map.setPaintProperty(ADMIN_BOUNDARIES_LABEL_LAYER, 'text-opacity', op('adminBoundaries', 0.65));
    }
  }, [layerOpacity, layers.radar, layers.satelliteImagery, layers.adminBoundaries, styleRevision]);

  // RainViewer animated raster precipitation radar tile layer
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !styleReadyRef.current) return;
    if (layers.radar && radarFrame) {
      if (map.getLayer(RADAR_RASTER_LAYER)) map.removeLayer(RADAR_RASTER_LAYER);
      if (map.getSource(RADAR_SOURCE_ID)) map.removeSource(RADAR_SOURCE_ID);
      map.addSource(RADAR_SOURCE_ID, {
        type: 'raster',
        tiles: [radarFrame.tileUrl],
        tileSize: 256,
        maxzoom: 7,
      });
      map.addLayer(
        {
          id: RADAR_RASTER_LAYER,
          type: 'raster',
          source: RADAR_SOURCE_ID,
          paint: {
            'raster-opacity': layerOpacity.radar ?? 0.62,
            'raster-fade-duration': 200,
          },
        },
        COUNTRIES_LINE_LAYER,
      );
    } else {
      if (map.getLayer(RADAR_RASTER_LAYER)) map.removeLayer(RADAR_RASTER_LAYER);
      if (map.getSource(RADAR_SOURCE_ID)) map.removeSource(RADAR_SOURCE_ID);
    }
  }, [layerOpacity.radar, layers.radar, radarFrame, styleRevision]);

  // NASA GIBS open seasonal satellite imagery raster layer (NDVI / Snow / True Color)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !styleReadyRef.current) return;
    if (layers.satelliteImagery && gibsFrame) {
      if (map.getLayer(GIBS_RASTER_LAYER)) map.removeLayer(GIBS_RASTER_LAYER);
      if (map.getSource(GIBS_SOURCE_ID)) map.removeSource(GIBS_SOURCE_ID);
      map.addSource(GIBS_SOURCE_ID, {
        type: 'raster',
        tiles: [gibsFrame.tileUrl],
        tileSize: 256,
        maxzoom: gibsFrame.maxzoom,
      });
      const beforeId = map.getLayer(RADAR_RASTER_LAYER)
        ? RADAR_RASTER_LAYER
        : map.getLayer(COUNTRIES_LINE_LAYER)
          ? COUNTRIES_LINE_LAYER
          : undefined;
      map.addLayer(
        {
          id: GIBS_RASTER_LAYER,
          type: 'raster',
          source: GIBS_SOURCE_ID,
          paint: {
            'raster-opacity': layerOpacity.satelliteImagery ?? 0.78,
            'raster-fade-duration': 250,
          },
        },
        beforeId,
      );
    } else {
      if (map.getLayer(GIBS_RASTER_LAYER)) map.removeLayer(GIBS_RASTER_LAYER);
      if (map.getSource(GIBS_SOURCE_ID)) map.removeSource(GIBS_SOURCE_ID);
    }
  }, [gibsFrame, layerOpacity.satelliteImagery, layers.satelliteImagery, styleRevision]);

  // Direct great-circle measurement line & A/B point markers
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !styleReadyRef.current) return;
    const lineSource = map.getSource(MEASURE_LINE_SOURCE_ID) as GeoJSONSource | undefined;
    const ptsSource = map.getSource(MEASURE_POINTS_SOURCE_ID) as GeoJSONSource | undefined;

    const stopLetters = 'ABCDEFGHIJ';
    if (ptsSource) {
      ptsSource.setData({
        type: 'FeatureCollection',
        features: measurePoints.map((coord, idx) => ({
          type: 'Feature',
          properties: {label: stopLetters[idx] ?? String(idx + 1)},
          geometry: {type: 'Point', coordinates: coord},
        })),
      });
    }
    if (lineSource) {
      const features: Array<{
        type: 'Feature';
        properties: Record<string, never>;
        geometry: {type: 'LineString'; coordinates: Array<[number, number]>};
      }> = [];
      for (let i = 1; i < measurePoints.length; i++) {
        const segments = buildMeasureLineSegments(measurePoints[i - 1], measurePoints[i], 64);
        for (const coords of segments) {
          features.push({
            type: 'Feature',
            properties: {},
            geometry: {type: 'LineString', coordinates: coords},
          });
        }
      }
      lineSource.setData({
        type: 'FeatureCollection',
        features,
      });
    }
    map.getCanvas().style.cursor = measureMode ? 'crosshair' : '';
  }, [measureMode, measurePoints, styleRevision]);

  // geoBoundaries ADM1 sub-national administrative boundaries layer (interactive & clickable!)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !styleReadyRef.current) return;

    const shouldShow =
      layers.adminBoundaries &&
      adminBoundariesGeoJson &&
      adminBoundariesGeoJson.features.length > 0;

    if (!shouldShow) {
      if (map.getLayer(ADMIN_BOUNDARIES_LABEL_LAYER)) map.removeLayer(ADMIN_BOUNDARIES_LABEL_LAYER);
      if (map.getLayer(ADMIN_BOUNDARIES_SELECTED_LINE_LAYER)) map.removeLayer(ADMIN_BOUNDARIES_SELECTED_LINE_LAYER);
      if (map.getLayer(ADMIN_BOUNDARIES_LINE_LAYER)) map.removeLayer(ADMIN_BOUNDARIES_LINE_LAYER);
      if (map.getLayer(ADMIN_BOUNDARIES_FILL_LAYER)) map.removeLayer(ADMIN_BOUNDARIES_FILL_LAYER);
      if (map.getSource(ADMIN_BOUNDARIES_SOURCE_ID)) map.removeSource(ADMIN_BOUNDARIES_SOURCE_ID);
      return;
    }

    const op = Math.max(0.15, Math.min(1, layerOpacity.adminBoundaries ?? 0.65));
    const selectedId = selectedAdminRegion?.shapeID ?? '';
    const existing = map.getSource(ADMIN_BOUNDARIES_SOURCE_ID) as GeoJSONSource | undefined;

    if (existing) {
      existing.setData(adminBoundariesGeoJson);
      if (map.getLayer(ADMIN_BOUNDARIES_FILL_LAYER)) {
        map.setPaintProperty(ADMIN_BOUNDARIES_FILL_LAYER, 'fill-color', [
          'case',
          ['==', ['get', 'shapeID'], selectedId],
          '#f59e0b',
          '#38bdf8',
        ] as never);
        map.setPaintProperty(ADMIN_BOUNDARIES_FILL_LAYER, 'fill-opacity', [
          'case',
          ['==', ['get', 'shapeID'], selectedId],
          Math.min(0.55, op * 0.62),
          Math.max(0.14, op * 0.25),
        ] as never);
      }
      if (map.getLayer(ADMIN_BOUNDARIES_SELECTED_LINE_LAYER)) {
        map.setFilter(ADMIN_BOUNDARIES_SELECTED_LINE_LAYER, ['==', ['get', 'shapeID'], selectedId] as never);
      }
      return;
    }

    // Insert provinces above country polygons & below point markers so pins remain clickable
    const beforeId = map.getLayer(RADIO_CIRCLE_LAYER)
      ? RADIO_CIRCLE_LAYER
      : map.getLayer(QUAKES_CIRCLE_LAYER)
        ? QUAKES_CIRCLE_LAYER
        : undefined;

    map.addSource(ADMIN_BOUNDARIES_SOURCE_ID, {
      type: 'geojson',
      data: adminBoundariesGeoJson,
    });

    map.addLayer(
      {
        id: ADMIN_BOUNDARIES_FILL_LAYER,
        type: 'fill',
        source: ADMIN_BOUNDARIES_SOURCE_ID,
        paint: {
          'fill-color': [
            'case',
            ['==', ['get', 'shapeID'], selectedId],
            '#f59e0b',
            '#38bdf8',
          ],
          'fill-opacity': [
            'case',
            ['==', ['get', 'shapeID'], selectedId],
            Math.min(0.55, op * 0.62),
            Math.max(0.14, op * 0.25),
          ],
        },
      },
      beforeId,
    );

    map.addLayer(
      {
        id: ADMIN_BOUNDARIES_LINE_LAYER,
        type: 'line',
        source: ADMIN_BOUNDARIES_SOURCE_ID,
        paint: {
          'line-color': isDark ? '#7dd3fc' : '#0284c7',
          'line-width': 1.35,
          'line-dasharray': [2, 1.4],
          'line-opacity': op,
        },
      },
      beforeId,
    );

    map.addLayer(
      {
        id: ADMIN_BOUNDARIES_SELECTED_LINE_LAYER,
        type: 'line',
        source: ADMIN_BOUNDARIES_SOURCE_ID,
        filter: ['==', ['get', 'shapeID'], selectedId],
        paint: {
          'line-color': '#f59e0b',
          'line-width': 2.6,
          'line-opacity': 1,
        },
      },
      beforeId,
    );

    map.addLayer(
      {
        id: ADMIN_BOUNDARIES_LABEL_LAYER,
        type: 'symbol',
        source: ADMIN_BOUNDARIES_SOURCE_ID,
        minzoom: 3.5,
        layout: {
          'text-field': ['get', 'shapeName'],
          'text-size': 11,
          'text-max-width': 10,
        },
        paint: {
          'text-color': isDark ? '#e0f2fe' : '#0c4a6e',
          'text-halo-color': isDark ? 'rgba(9,13,20,0.9)' : 'rgba(255,255,255,0.9)',
          'text-halo-width': 1.3,
          'text-opacity': Math.max(0.5, op),
        },
      },
      beforeId,
    );

    const onMoveRegion = (e: MapLayerMouseEvent) => {
      const name = String(e.features?.[0]?.properties?.shapeName ?? '').trim();
      if (name) {
        map.getCanvas().style.cursor = 'pointer';
        setHoveredPointLabel(`📍 ${name}`);
      }
    };
    const onLeaveRegion = () => {
      map.getCanvas().style.cursor = '';
      setHoveredPointLabel(null);
    };
    map.on('mousemove', ADMIN_BOUNDARIES_FILL_LAYER, onMoveRegion);
    map.on('mouseleave', ADMIN_BOUNDARIES_FILL_LAYER, onLeaveRegion);

    return () => {
      map.off('mousemove', ADMIN_BOUNDARIES_FILL_LAYER, onMoveRegion);
      map.off('mouseleave', ADMIN_BOUNDARIES_FILL_LAYER, onLeaveRegion);
    };
  }, [
    adminBoundariesGeoJson,
    isDark,
    layerOpacity.adminBoundaries,
    layers.adminBoundaries,
    selectedAdminRegion?.shapeID,
    styleRevision,
  ]);

  // Terra Draw interactive drawing controller lifecycle
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !styleReadyRef.current || !drawMode) {
      if (terraDrawRef.current) {
        try {
          terraDrawRef.current.stop();
        } catch {
          // Ignore teardown errors when map style swapped
        }
        terraDrawRef.current = null;
      }
      return;
    }

    const draw = new TerraDraw({
      adapter: new TerraDrawMapLibreGLAdapter({map}),
      modes: [
        new TerraDrawSelectMode({
          flags: {
            point: {feature: {draggable: true}},
            linestring: {feature: {draggable: true, coordinates: {midpoints: true, draggable: true, deletable: true}}},
            polygon: {feature: {draggable: true, coordinates: {midpoints: true, draggable: true, deletable: true}}},
            rectangle: {feature: {draggable: true, coordinates: {resizable: 'opposite'}}},
            circle: {feature: {draggable: true, coordinates: {resizable: 'center'}}},
            freehand: {feature: {draggable: true, coordinates: {midpoints: true, draggable: true, deletable: true}}},
          },
        }),
        new TerraDrawPointMode(),
        new TerraDrawLineStringMode(),
        new TerraDrawPolygonMode(),
        new TerraDrawRectangleMode(),
        new TerraDrawCircleMode(),
        new TerraDrawFreehandMode(),
      ],
    });

    try {
      draw.start();
      draw.setMode(drawToolMode);
    } catch {
      return;
    }

    const handleDrawChange = () => {
      try {
        const snapshot = draw.getSnapshot() as unknown as GeoJSON.Feature[];
        const clean = snapshot.filter((f) => {
          const props = (f.properties ?? {}) as Record<string, unknown>;
          return props.mode !== 'select' && !props.selectionPoint && !props.midPoint;
        });
        onDrawnFeaturesChangeRef.current(clean);
      } catch {
        // Ignore transient snapshots
      }
    };

    draw.on('change', handleDrawChange);
    terraDrawRef.current = draw;
    handleDrawChange();

    return () => {
      try {
        draw.off('change', handleDrawChange);
        draw.stop();
      } catch {
        // Ignore teardown errors
      }
      terraDrawRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [drawMode, styleRevision]);

  // Update Terra Draw active tool mode without restarting the drawing session
  useEffect(() => {
    const draw = terraDrawRef.current;
    if (!draw || !drawMode) return;
    try {
      draw.setMode(drawToolMode);
    } catch {
      // Ignore if Terra Draw is still transitioning
    }
  }, [drawMode, drawToolMode]);

  // Clear all drawn features when requested by toolbar
  useEffect(() => {
    if (drawClearNonce === 0) return;
    const draw = terraDrawRef.current;
    if (!draw) return;
    try {
      draw.clear();
      onDrawnFeaturesChangeRef.current([]);
    } catch {
      // Ignore if inactive
    }
  }, [drawClearNonce]);

  // Export drawn features as GeoJSON file
  useEffect(() => {
    if (drawExportNonce === 0) return;
    const draw = terraDrawRef.current;
    if (!draw) return;
    try {
      const snapshot = (draw.getSnapshot() as unknown as GeoJSON.Feature[]).filter((f) => {
        const props = (f.properties ?? {}) as Record<string, unknown>;
        return props.mode !== 'select' && !props.selectionPoint && !props.midPoint;
      });
      if (snapshot.length === 0) return;
      const collection: GeoJSON.FeatureCollection = {
        type: 'FeatureCollection',
        features: snapshot,
      };
      const blob = new Blob([JSON.stringify(collection, null, 2)], {
        type: 'application/geo+json',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `saqr-drawing-${new Date().toISOString().slice(0, 10)}.geojson`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch {
      // Ignore export errors
    }
  }, [drawExportNonce]);

  // Sync aircraft, vessels, selected ring, and route line immediately when data changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !styleReadyRef.current) return;
    syncDynamicSources(map, Date.now());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aircraft, vessels, selectedAircraft, selectedVessel, aircraftRoute, styleRevision]);

  // Smooth 1-second dead-reckoning motion for live aircraft & vessels (zero React re-renders!)
  useEffect(() => {
    if (!layers.aircraft && !layers.ships) return;
    const id = globalThis.setInterval(() => {
      const map = mapRef.current;
      if (!map || !styleReadyRef.current) return;
      if (
        aircraftRef.current.length === 0 &&
        vesselsRef.current.length === 0 &&
        !selectedAircraftRef.current &&
        !selectedVesselRef.current
      ) {
        return;
      }
      syncDynamicSources(map, Date.now());
    }, 1000);
    return () => globalThis.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [layers.aircraft, layers.ships]);

  // Layer visibility toggles
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !styleReadyRef.current) return;

    const setVis = (id: string, visible: boolean) => {
      if (map.getLayer(id)) {
        map.setLayoutProperty(id, 'visibility', visible ? 'visible' : 'none');
      }
    };

    setVis(COUNTRIES_FILL_LAYER, layers.boundaries);
    setVis(COUNTRIES_LINE_LAYER, layers.boundaries);
    setVis(COUNTRIES_SELECTED_LAYER, layers.boundaries);
    setVis(RADIO_CIRCLE_LAYER, layers.radio);
    setVis(CAMERAS_CIRCLE_LAYER, layers.cameras);
    setVis(AIRCRAFT_SYMBOL_LAYER, layers.aircraft);
    setVis(VESSELS_SYMBOL_LAYER, layers.ships);
    setVis(QUAKES_CIRCLE_LAYER, layers.earthquakes);
    setVis(DISASTERS_CIRCLE_LAYER, layers.disasters);
    setVis(AIRPORTS_CIRCLE_LAYER, layers.airports);
    setVis(PORTS_CIRCLE_LAYER, layers.ports);
    setVis(POWER_CIRCLE_LAYER, layers.powerPlants);
    setVis(CABLES_LINE_LAYER, layers.cables);
    setVis(ISS_TRACK_LINE_LAYER, layers.satellites);
    setVis(ISS_POS_HALO_LAYER, layers.satellites);
    setVis(ISS_POS_DOT_LAYER, layers.satellites);
    setVis(TERMINATOR_FILL_LAYER, layers.terminator);
    setVis(TERMINATOR_LINE_LAYER, layers.terminator);
    setVis(HERITAGE_CIRCLE_LAYER, layers.heritage);
    setVis(BIODIVERSITY_CIRCLE_LAYER, layers.biodiversity);
    setVis(WIND_CIRCLE_LAYER, layers.wind);
    setVis(WIND_ARROW_LAYER, layers.wind);
  }, [layers, styleRevision]);

  // Highlight selected country polygon & apply region filter
  const prevSelectedRef = useRef<string | null>(null);
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !styleReadyRef.current || !map.getSource(COUNTRIES_SOURCE_ID)) return;

    if (prevSelectedRef.current && prevSelectedRef.current !== selectedCountryCcn3) {
      map.setFeatureState(
        {source: COUNTRIES_SOURCE_ID, id: prevSelectedRef.current},
        {selected: false},
      );
    }
    if (selectedCountryCcn3) {
      map.setFeatureState(
        {source: COUNTRIES_SOURCE_ID, id: selectedCountryCcn3},
        {selected: true},
      );
    }
    prevSelectedRef.current = selectedCountryCcn3;
  }, [selectedCountryCcn3, styleRevision]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !styleReadyRef.current || !map.getLayer(COUNTRIES_FILL_LAYER)) return;

    if (!regionCcn3Set || regionCcn3Set.size === 0) {
      map.setFilter(COUNTRIES_FILL_LAYER, null);
      map.setFilter(COUNTRIES_LINE_LAYER, null);
      return;
    }

    const filterExpr: unknown[] = ['in', ['get', 'id'], ['literal', Array.from(regionCcn3Set)]];
    map.setFilter(COUNTRIES_FILL_LAYER, filterExpr as never);
    map.setFilter(COUNTRIES_LINE_LAYER, filterExpr as never);
  }, [regionCcn3Set, styleRevision]);

  // Dynamic Choropleth Heatmap country coloring + transparent selected fill when ADM1 provinces are active
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !styleReadyRef.current || !map.getLayer(COUNTRIES_FILL_LAYER)) return;
    const defaultFill = isDark ? '#141923' : '#d8e2ee';
    const hasAdm1Overlay =
      layers.adminBoundaries &&
      Boolean(adminBoundariesGeoJson && adminBoundariesGeoJson.features.length > 0);
    const entries = Object.entries(choroplethColorsByCcn3);
    if (!choroplethMetric || entries.length === 0) {
      map.setPaintProperty(COUNTRIES_FILL_LAYER, 'fill-color', [
        'case',
        ['boolean', ['feature-state', 'selected'], false],
        '#3b82f6',
        ['boolean', ['feature-state', 'hover'], false],
        '#22d3ee',
        defaultFill,
      ]);
      map.setPaintProperty(COUNTRIES_FILL_LAYER, 'fill-opacity', [
        'case',
        ['boolean', ['feature-state', 'selected'], false],
        hasAdm1Overlay ? 0.0 : 0.34,
        ['boolean', ['feature-state', 'hover'], false],
        0.22,
        isDark ? 0.3 : 0.18,
      ]);
      return;
    }

    const matchPairs: unknown[] = [];
    for (const [ccn3, hex] of entries) {
      matchPairs.push(ccn3, hex);
    }
    map.setPaintProperty(COUNTRIES_FILL_LAYER, 'fill-color', [
      'case',
      ['boolean', ['feature-state', 'selected'], false],
      '#3b82f6',
      ['match', ['get', 'id'], ...matchPairs, defaultFill],
    ] as never);
    map.setPaintProperty(COUNTRIES_FILL_LAYER, 'fill-opacity', [
      'case',
      ['boolean', ['feature-state', 'selected'], false],
      hasAdm1Overlay ? 0.0 : 0.78,
      ['boolean', ['feature-state', 'hover'], false],
      0.74,
      0.62,
    ]);
  }, [adminBoundariesGeoJson, choroplethColorsByCcn3, choroplethMetric, isDark, layers.adminBoundaries, styleRevision]);

  // Handle imperative flyTo requests (search, reset, neighbor click, corridor hub)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !flyToTarget) return;
    map.flyTo({
      center: [flyToTarget.longitude, flyToTarget.latitude],
      zoom: flyToTarget.zoom,
      duration: 900,
    });
  }, [flyToTarget]);

  // Handle imperative fitBounds requests (Focus full flight route)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !fitBoundsTarget) return;
    map.fitBounds(fitBoundsTarget.bounds, {
      padding: fitBoundsTarget.padding ?? 72,
      maxZoom: 8,
      duration: 900,
    });
  }, [fitBoundsTarget]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => mapRef.current?.resize());
    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="relative h-full w-full overflow-hidden bg-background">
      <div
        ref={containerRef}
        dir="ltr"
        className="h-full w-full"
        aria-label="SAQR صقر Interactive World Atlas"
      />

      {mapError && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-background/85 p-6 text-center">
          <p className="text-sm text-muted-foreground">{mapError}</p>
        </div>
      )}

      {(hoveredPointLabel || hoveredCountryName) && (
        <div className="pointer-events-none absolute bottom-20 start-4 z-10 max-w-[90vw] truncate rounded-md border border-border bg-card/95 px-3 py-1.5 text-xs font-medium text-foreground shadow-md backdrop-blur-md">
          {hoveredPointLabel ?? hoveredCountryName}
        </div>
      )}

      {showCoordinates && (
        <div
          dir="ltr"
          className="pointer-events-none absolute bottom-3 left-3 z-10 hidden items-center gap-2 rounded border border-border bg-card/85 px-2.5 py-1 font-mono text-[11px] text-muted-foreground backdrop-blur-sm tabular-nums md:flex"
        >
          <span>
            {pointerCoords
              ? `${formatCoordinate(pointerCoords.lat, 'lat', 2)}  ${formatCoordinate(pointerCoords.lng, 'lng', 2)}`
              : s.clickCountryHint}
          </span>
          <span aria-hidden="true">·</span>
          <span>z{zoomLevel.toFixed(1)}</span>
        </div>
      )}
    </div>
  );
}
