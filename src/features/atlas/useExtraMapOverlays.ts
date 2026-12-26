import type {GeoJSONSource, MapLayerMouseEvent, Map as MapLibreMap} from 'maplibre-gl';
import {useEffect} from 'react';
import {
  buildOwmTileUrl,
  KEYLESS_TILE_URLS,
} from '@/services/adapters/optional-layers.adapter';
import {useUserApiKeysStore} from '@/store/useUserApiKeysStore';
import type {
  ActiveFirePoint,
  AtlasLayerId,
  EvChargerStation,
  OwmTileMode,
  WaqiStationPoint,
  WindGridPoint,
} from '@/types/atlas';

const BEFORE_ANCHOR_ID = 'gp-countries-line';

const EXTRA_IDS = {
  terrainSrc: 'gp-terrain-dem',
  terrainLayer: 'gp-terrain-hillshade',
  topoSrc: 'gp-topo-tiles',
  topoLayer: 'gp-topo-raster',
  nightSrc: 'gp-night-lights-tiles',
  nightLayer: 'gp-night-lights-raster',
  seamapSrc: 'gp-seamap-tiles',
  seamapLayer: 'gp-seamap-raster',
  railSrc: 'gp-railways-tiles',
  railLayer: 'gp-railways-raster',
  owmSrc: 'gp-owm-tiles',
  owmLayer: 'gp-owm-raster',
  jetSrc: 'gp-jetstream',
  jetCircle: 'gp-jetstream-circle',
  jetLabel: 'gp-jetstream-label',
  waqiSrc: 'gp-waqi',
  waqiCircle: 'gp-waqi-circle',
  firesSrc: 'gp-firms-fires',
  firesCircle: 'gp-firms-fires-circle',
  evSrc: 'gp-ev-chargers',
  evCircle: 'gp-ev-chargers-circle',
} as const;

function safeBeforeId(map: MapLibreMap, candidate = BEFORE_ANCHOR_ID): string | undefined {
  return map.getLayer(candidate) ? candidate : undefined;
}

function syncRasterOverlay(
  map: MapLibreMap,
  sourceId: string,
  layerId: string,
  tileUrl: string | null,
  opacity: number,
  maxzoom: number,
  beforeId?: string,
) {
  if (!tileUrl) {
    if (map.getLayer(layerId)) map.removeLayer(layerId);
    if (map.getSource(sourceId)) map.removeSource(sourceId);
    return;
  }

  const existingSrc = map.getSource(sourceId) as {tiles?: string[]} | undefined;
  const needsRecreate = !existingSrc || existingSrc.tiles?.[0] !== tileUrl;

  if (needsRecreate) {
    if (map.getLayer(layerId)) map.removeLayer(layerId);
    if (map.getSource(sourceId)) map.removeSource(sourceId);
    map.addSource(sourceId, {
      type: 'raster',
      tiles: [tileUrl],
      tileSize: 256,
      maxzoom,
    });
    map.addLayer(
      {
        id: layerId,
        type: 'raster',
        source: sourceId,
        paint: {
          'raster-opacity': opacity,
          'raster-fade-duration': 200,
        },
      },
      beforeId ?? safeBeforeId(map),
    );
  } else if (map.getLayer(layerId)) {
    map.setPaintProperty(layerId, 'raster-opacity', opacity);
  }
}

function bindHover(
  map: MapLibreMap,
  layerId: string,
  getLabel: (props: Record<string, unknown>) => string,
  onHoverLabel: (label: string | null) => void,
) {
  const onEnter = (e: MapLayerMouseEvent) => {
    map.getCanvas().style.cursor = 'pointer';
    const props = (e.features?.[0]?.properties ?? {}) as Record<string, unknown>;
    onHoverLabel(getLabel(props));
  };
  const onLeave = () => {
    map.getCanvas().style.cursor = '';
    onHoverLabel(null);
  };
  map.on('mouseenter', layerId, onEnter);
  map.on('mouseleave', layerId, onLeave);
  return () => {
    map.off('mouseenter', layerId, onEnter);
    map.off('mouseleave', layerId, onLeave);
  };
}

export interface ExtraMapOverlaysParams {
  mapRef: React.MutableRefObject<MapLibreMap | null>;
  styleReadyRef: React.MutableRefObject<boolean>;
  styleRevision: number;
  layers: Record<AtlasLayerId, boolean>;
  layerOpacity: Partial<Record<AtlasLayerId, number>>;
  owmMode: OwmTileMode;
  windPoints: WindGridPoint[];
  waqiStations: WaqiStationPoint[];
  activeFires: ActiveFirePoint[];
  evChargers: EvChargerStation[];
  onHoverLabel: (label: string | null) => void;
}

export function useExtraMapOverlays({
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
  onHoverLabel,
}: ExtraMapOverlaysParams) {
  // 1. AWS Terrain Hillshade (native MapLibre raster-dem terrarium encoding)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !styleReadyRef.current) return;
    if (layers.terrain) {
      const exag = Math.max(0.2, Math.min(1, layerOpacity.terrain ?? 0.6));
      if (!map.getSource(EXTRA_IDS.terrainSrc)) {
        map.addSource(EXTRA_IDS.terrainSrc, {
          type: 'raster-dem',
          tiles: [KEYLESS_TILE_URLS.awsTerrainDem],
          encoding: 'terrarium',
          tileSize: 256,
          maxzoom: 12,
        });
      }
      if (!map.getLayer(EXTRA_IDS.terrainLayer)) {
        map.addLayer(
          {
            id: EXTRA_IDS.terrainLayer,
            type: 'hillshade',
            source: EXTRA_IDS.terrainSrc,
            paint: {
              'hillshade-exaggeration': exag,
              'hillshade-shadow-color': '#0f172a',
              'hillshade-highlight-color': '#e2e8f0',
              'hillshade-accent-color': '#475569',
            },
          },
          safeBeforeId(map),
        );
      } else {
        map.setPaintProperty(EXTRA_IDS.terrainLayer, 'hillshade-exaggeration', exag);
      }
    } else {
      if (map.getLayer(EXTRA_IDS.terrainLayer)) map.removeLayer(EXTRA_IDS.terrainLayer);
      if (map.getSource(EXTRA_IDS.terrainSrc)) map.removeSource(EXTRA_IDS.terrainSrc);
    }
  }, [layerOpacity.terrain, layers.terrain, mapRef, styleReadyRef, styleRevision]);

  // 2. OpenTopoMap contours & relief overlay
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !styleReadyRef.current) return;
    syncRasterOverlay(
      map,
      EXTRA_IDS.topoSrc,
      EXTRA_IDS.topoLayer,
      layers.topo ? KEYLESS_TILE_URLS.topo : null,
      layerOpacity.topo ?? 0.7,
      15,
    );
  }, [layerOpacity.topo, layers.topo, mapRef, styleReadyRef, styleRevision]);

  // 3. NASA VIIRS Black Marble night lights / light pollution overlay
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !styleReadyRef.current) return;
    syncRasterOverlay(
      map,
      EXTRA_IDS.nightSrc,
      EXTRA_IDS.nightLayer,
      layers.nightLights ? KEYLESS_TILE_URLS.nightLights : null,
      layerOpacity.nightLights ?? 0.82,
      8,
    );
  }, [layerOpacity.nightLights, layers.nightLights, mapRef, styleReadyRef, styleRevision]);

  // 4. OpenSeaMap maritime beacons & shipping lanes
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !styleReadyRef.current) return;
    syncRasterOverlay(
      map,
      EXTRA_IDS.seamapSrc,
      EXTRA_IDS.seamapLayer,
      layers.seamap ? KEYLESS_TILE_URLS.seamap : null,
      layerOpacity.seamap ?? 0.9,
      16,
    );
  }, [layerOpacity.seamap, layers.seamap, mapRef, styleReadyRef, styleRevision]);

  // 5. OpenRailwayMap global railway network
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !styleReadyRef.current) return;
    syncRasterOverlay(
      map,
      EXTRA_IDS.railSrc,
      EXTRA_IDS.railLayer,
      layers.railways ? KEYLESS_TILE_URLS.railways : null,
      layerOpacity.railways ?? 0.85,
      16,
    );
  }, [layerOpacity.railways, layers.railways, mapRef, styleReadyRef, styleRevision]);

  // 6. Optional OpenWeatherMap live weather raster tiles (user-owned key from Settings)
  const owmKey = useUserApiKeysStore((s) => s.keys.owm);
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !styleReadyRef.current) return;
    syncRasterOverlay(
      map,
      EXTRA_IDS.owmSrc,
      EXTRA_IDS.owmLayer,
      layers.owmWeather && owmKey ? buildOwmTileUrl(owmMode, owmKey) : null,
      layerOpacity.owmWeather ?? 0.65,
      10,
    );
  }, [layerOpacity.owmWeather, layers.owmWeather, mapRef, owmKey, owmMode, styleReadyRef, styleRevision]);

  // 7. Sea-level pressure (hPa) & Jet Stream (250 hPa) from Open-Meteo grid
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !styleReadyRef.current) return;
    const data: GeoJSON.FeatureCollection = {
      type: 'FeatureCollection',
      features: layers.jetStream
        ? windPoints
            .filter((p) => typeof p.pressureHpa === 'number' || typeof p.jetSpeedKmh === 'number')
            .map((p) => ({
              type: 'Feature' as const,
              properties: {
                id: p.id,
                pressureHpa: p.pressureHpa !== null && p.pressureHpa !== undefined ? Math.round(p.pressureHpa) : null,
                jetSpeedKmh: p.jetSpeedKmh !== null && p.jetSpeedKmh !== undefined ? Math.round(p.jetSpeedKmh) : null,
                jetDirDeg: p.jetDirDeg !== null && p.jetDirDeg !== undefined ? Math.round(p.jetDirDeg) : null,
                label: [
                  typeof p.pressureHpa === 'number' ? `${Math.round(p.pressureHpa)} hPa` : '',
                  typeof p.jetSpeedKmh === 'number' ? `${Math.round(p.jetSpeedKmh)} km/h` : '',
                ]
                  .filter(Boolean)
                  .join('\n'),
              },
              geometry: {type: 'Point' as const, coordinates: [p.lon, p.lat]},
            }))
        : [],
    };

    const existing = map.getSource(EXTRA_IDS.jetSrc) as GeoJSONSource | undefined;
    if (existing) {
      existing.setData(data);
    } else {
      map.addSource(EXTRA_IDS.jetSrc, {type: 'geojson', data});
    }
    const op = Math.max(0.15, Math.min(1, layerOpacity.jetStream ?? 0.9));
    if (!map.getLayer(EXTRA_IDS.jetCircle)) {
      map.addLayer({
        id: EXTRA_IDS.jetCircle,
        type: 'circle',
        source: EXTRA_IDS.jetSrc,
        paint: {
          'circle-radius': [
            'interpolate',
            ['linear'],
            ['coalesce', ['get', 'jetSpeedKmh'], 40],
            20, 6,
            100, 11,
            200, 16,
          ],
          'circle-color': [
            'interpolate',
            ['linear'],
            ['coalesce', ['get', 'pressureHpa'], 1013],
            990, '#ef4444',
            1005, '#f59e0b',
            1013, '#38bdf8',
            1025, '#818cf8',
            1035, '#a855f7',
          ],
          'circle-opacity': op * 0.45,
          'circle-stroke-width': 1.5,
          'circle-stroke-color': '#e0f2fe',
          'circle-stroke-opacity': op * 0.85,
        },
      });
    } else {
      map.setPaintProperty(EXTRA_IDS.jetCircle, 'circle-opacity', op * 0.45);
      map.setPaintProperty(EXTRA_IDS.jetCircle, 'circle-stroke-opacity', op * 0.85);
    }
    if (!map.getLayer(EXTRA_IDS.jetLabel)) {
      map.addLayer({
        id: EXTRA_IDS.jetLabel,
        type: 'symbol',
        source: EXTRA_IDS.jetSrc,
        minzoom: 2.2,
        layout: {
          'text-field': ['get', 'label'],
          'text-size': 10,
          'text-offset': [0, 1.5],
          'text-allow-overlap': false,
        },
        paint: {
          'text-color': '#e0f2fe',
          'text-halo-color': 'rgba(15, 23, 42, 0.88)',
          'text-halo-width': 1.2,
          'text-opacity': op,
        },
      });
    } else {
      map.setPaintProperty(EXTRA_IDS.jetLabel, 'text-opacity', op);
    }

    return bindHover(
      map,
      EXTRA_IDS.jetCircle,
      (props) => {
        const parts: string[] = [];
        if (typeof props.pressureHpa === 'number') parts.push(`Pressure ${props.pressureHpa} hPa`);
        if (typeof props.jetSpeedKmh === 'number') {
          parts.push(`Jet 250hPa: ${props.jetSpeedKmh} km/h`);
        }
        if (typeof props.jetDirDeg === 'number') parts.push(`(${props.jetDirDeg}°)`);
        return `🌀 ${parts.join(' · ')}`;
      },
      onHoverLabel,
    );
  }, [layerOpacity.jetStream, layers.jetStream, mapRef, onHoverLabel, styleReadyRef, styleRevision, windPoints]);

  // 8. Optional WAQI global air quality stations
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !styleReadyRef.current) return;
    const data: GeoJSON.FeatureCollection = {
      type: 'FeatureCollection',
      features: layers.waqiAqi
        ? waqiStations.map((st) => ({
            type: 'Feature' as const,
            properties: {name: st.name, aqi: st.aqi},
            geometry: {type: 'Point' as const, coordinates: [st.lon, st.lat]},
          }))
        : [],
    };
    const existing = map.getSource(EXTRA_IDS.waqiSrc) as GeoJSONSource | undefined;
    if (existing) existing.setData(data);
    else map.addSource(EXTRA_IDS.waqiSrc, {type: 'geojson', data});

    if (!map.getLayer(EXTRA_IDS.waqiCircle)) {
      map.addLayer({
        id: EXTRA_IDS.waqiCircle,
        type: 'circle',
        source: EXTRA_IDS.waqiSrc,
        paint: {
          'circle-radius': 6.5,
          'circle-color': [
            'step',
            ['get', 'aqi'],
            '#10b981', 50,
            '#facc15', 100,
            '#f97316', 150,
            '#ef4444', 200,
            '#a855f7', 300,
            '#881337',
          ],
          'circle-stroke-width': 1.2,
          'circle-stroke-color': '#ffffff',
          'circle-opacity': 0.9,
        },
      });
    }
    return bindHover(
      map,
      EXTRA_IDS.waqiCircle,
      (props) => `🍃 AQI ${String(props.aqi ?? '—')} · ${String(props.name ?? 'Station')}`,
      onHoverLabel,
    );
  }, [layers.waqiAqi, mapRef, onHoverLabel, styleReadyRef, styleRevision, waqiStations]);

  // 9. Optional NASA FIRMS active thermal fires
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !styleReadyRef.current) return;
    const data: GeoJSON.FeatureCollection = {
      type: 'FeatureCollection',
      features: layers.activeFires
        ? activeFires.map((f) => ({
            type: 'Feature' as const,
            properties: {frp: f.frp, brightness: f.brightness, acqDate: f.acqDate, confidence: f.confidence},
            geometry: {type: 'Point' as const, coordinates: [f.lon, f.lat]},
          }))
        : [],
    };
    const existing = map.getSource(EXTRA_IDS.firesSrc) as GeoJSONSource | undefined;
    if (existing) existing.setData(data);
    else map.addSource(EXTRA_IDS.firesSrc, {type: 'geojson', data});

    if (!map.getLayer(EXTRA_IDS.firesCircle)) {
      map.addLayer({
        id: EXTRA_IDS.firesCircle,
        type: 'circle',
        source: EXTRA_IDS.firesSrc,
        paint: {
          'circle-radius': ['interpolate', ['linear'], ['coalesce', ['get', 'frp'], 5], 1, 3.2, 50, 6.5, 250, 11],
          'circle-color': ['interpolate', ['linear'], ['coalesce', ['get', 'frp'], 5], 1, '#facc15', 30, '#f97316', 120, '#dc2626'],
          'circle-opacity': 0.85,
          'circle-stroke-width': 0.8,
          'circle-stroke-color': '#fef2f2',
        },
      });
    }
    return bindHover(
      map,
      EXTRA_IDS.firesCircle,
      (props) => `🔥 FRP ${Number(props.frp ?? 0).toFixed(1)} MW · ${String(props.acqDate ?? '')}`,
      onHoverLabel,
    );
  }, [activeFires, layers.activeFires, mapRef, onHoverLabel, styleReadyRef, styleRevision]);

  // 10. Optional OpenChargeMap EV charging stations
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !styleReadyRef.current) return;
    const data: GeoJSON.FeatureCollection = {
      type: 'FeatureCollection',
      features: layers.evChargers
        ? evChargers.map((s) => ({
            type: 'Feature' as const,
            properties: {title: s.title, maxPowerKw: s.maxPowerKw, numPoints: s.numPoints, operator: s.operator},
            geometry: {type: 'Point' as const, coordinates: [s.lon, s.lat]},
          }))
        : [],
    };
    const existing = map.getSource(EXTRA_IDS.evSrc) as GeoJSONSource | undefined;
    if (existing) existing.setData(data);
    else map.addSource(EXTRA_IDS.evSrc, {type: 'geojson', data});

    if (!map.getLayer(EXTRA_IDS.evCircle)) {
      map.addLayer({
        id: EXTRA_IDS.evCircle,
        type: 'circle',
        source: EXTRA_IDS.evSrc,
        paint: {
          'circle-radius': 5.8,
          'circle-color': '#22c55e',
          'circle-stroke-width': 1.4,
          'circle-stroke-color': '#052e16',
          'circle-opacity': 0.92,
        },
      });
    }
    return bindHover(
      map,
      EXTRA_IDS.evCircle,
      (props) => {
        const kw = typeof props.maxPowerKw === 'number' ? ` · ${props.maxPowerKw} kW` : '';
        return `⚡ ${String(props.title ?? 'EV Charger')}${kw}`;
      },
      onHoverLabel,
    );
  }, [evChargers, layers.evChargers, mapRef, onHoverLabel, styleReadyRef, styleRevision]);
}
