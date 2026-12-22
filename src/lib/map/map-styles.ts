import type {StyleSpecification} from 'maplibre-gl';
import {clientEnv} from '@/config/env.config';
import type {MapStylePresetId} from '@/types/map';

export interface MapStylePreset {
  id: MapStylePresetId;
  label: string;
  description: string;
  attribution: string;
  isOfflineSafe: boolean;
  style: string | StyleSpecification;
}

interface LineFeature {
  type: 'Feature';
  properties: {kind: 'prime' | 'equator' | 'grid'};
  geometry: {
    type: 'LineString';
    coordinates: [number, number][];
  };
}

/**
 * Offline-safe procedural MapLibre style using a lightweight latitude/longitude graticule
 * and clean observatory background. Guarantees the map canvas initializes cleanly even
 * when public tile servers are unreachable or rate-limited.
 */
export function buildGraticuleStyle(isDark: boolean): StyleSpecification {
  const lineFeatures: LineFeature[] = [];

  for (let lon = -180; lon <= 180; lon += 30) {
    lineFeatures.push({
      type: 'Feature',
      properties: {kind: lon === 0 ? 'prime' : 'grid'},
      geometry: {
        type: 'LineString',
        coordinates: Array.from({length: 37}, (_, idx) => [lon, -85 + (idx * 170) / 36]),
      },
    });
  }

  for (let lat = -60; lat <= 60; lat += 30) {
    lineFeatures.push({
      type: 'Feature',
      properties: {kind: lat === 0 ? 'equator' : 'grid'},
      geometry: {
        type: 'LineString',
        coordinates: Array.from({length: 73}, (_, idx) => [-180 + idx * 5, lat]),
      },
    });
  }

  return {
    version: 8,
    name: isDark ? 'Global Pulse Dark Graticule' : 'Global Pulse Light Graticule',
    sources: {
      'gp-graticule': {
        type: 'geojson',
        data: {
          type: 'FeatureCollection',
          features: lineFeatures,
        },
      },
    },
    layers: [
      {
        id: 'gp-background',
        type: 'background',
        paint: {
          'background-color': isDark ? '#0e1117' : '#edf1f6',
        },
      },
      {
        id: 'gp-graticule-lines',
        type: 'line',
        source: 'gp-graticule',
        filter: ['==', ['get', 'kind'], 'grid'],
        paint: {
          'line-color': isDark ? '#1f2937' : '#cbd5e1',
          'line-width': 1,
          'line-opacity': 0.85,
        },
      },
      {
        id: 'gp-graticule-axes',
        type: 'line',
        source: 'gp-graticule',
        filter: ['!=', ['get', 'kind'], 'grid'],
        paint: {
          'line-color': isDark ? '#38bdf8' : '#0284c7',
          'line-width': 1,
          'line-opacity': 0.35,
          'line-dasharray': [4, 4],
        },
      },
    ],
  };
}

export const MAP_STYLE_PRESETS: Record<MapStylePresetId, MapStylePreset> = {
  'dark-matter': {
    id: 'dark-matter',
    label: 'Dark Matter',
    description: 'Low-contrast dark vector basemap suited for geospatial overlays.',
    attribution: '© OpenStreetMap contributors · © CARTO',
    isOfflineSafe: false,
    style:
      clientEnv.VITE_MAP_STYLE_DARK_URL ??
      'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json',
  },
  positron: {
    id: 'positron',
    label: 'Positron',
    description: 'Muted light cartography designed for dense data legibility.',
    attribution: '© OpenStreetMap contributors · © CARTO',
    isOfflineSafe: false,
    style:
      clientEnv.VITE_MAP_STYLE_LIGHT_URL ??
      'https://basemaps.cartocdn.com/gl/positron-gl-style/style.json',
  },
  graticule: {
    id: 'graticule',
    label: 'Reference Graticule',
    description: 'Self-contained coordinate grid requiring no external tile server.',
    attribution: 'MapLibre GL JS · Procedural Graticule',
    isOfflineSafe: true,
    style: buildGraticuleStyle(true),
  },
};

export function resolveMapStyle(
  presetId: MapStylePresetId,
  isDark: boolean,
): string | StyleSpecification {
  if (presetId === 'graticule') {
    return buildGraticuleStyle(isDark);
  }
  return MAP_STYLE_PRESETS[presetId].style;
}
