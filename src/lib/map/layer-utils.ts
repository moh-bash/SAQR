import type {GeoJSONSourceSpecification, LayerSpecification} from 'maplibre-gl';
import type {GeoJsonLayerSpec, MarkerClusterConfig} from '@/types/map';

export const DEFAULT_CLUSTER_CONFIG: MarkerClusterConfig = {
  enabled: true,
  clusterMaxZoom: 12,
  clusterRadius: 48,
};

/**
 * Planned GeoJSON overlay registry. None are populated with fake data in Phase 01.
 */
export const PLANNED_MAP_LAYERS: readonly GeoJsonLayerSpec[] = [
  {
    id: 'countries-boundaries',
    label: 'Country Boundaries',
    category: 'geography',
    sourceId: 'natural-earth',
    visible: false,
    geometryType: 'polygon',
    description: 'Sovereign state polygons and administrative borders.',
    plannedPhase: 'Phase 02',
  },
  {
    id: 'airports-points',
    label: 'Civil Airports',
    category: 'airports',
    sourceId: 'ourairports',
    visible: false,
    geometryType: 'point',
    cluster: DEFAULT_CLUSTER_CONFIG,
    description: 'Clustered ICAO/IATA airport point locations.',
    plannedPhase: 'Phase 04',
  },
  {
    id: 'aircraft-vectors',
    label: 'Live Aircraft Vectors',
    category: 'aviation',
    sourceId: 'opensky-network',
    visible: false,
    geometryType: 'point',
    description: 'ADS-B aircraft tracks where rate limits and CORS allow.',
    plannedPhase: 'Phase 05',
  },
  {
    id: 'surveillance-nodes',
    label: 'Mapped Cameras',
    category: 'surveillance',
    sourceId: 'osm-overpass',
    visible: false,
    geometryType: 'point',
    cluster: DEFAULT_CLUSTER_CONFIG,
    description: 'Viewport-bounded community-mapped camera points.',
    plannedPhase: 'Phase 06',
  },
  {
    id: 'infrastructure-assets',
    label: 'Infrastructure Network',
    category: 'infrastructure',
    sourceId: 'open-energy-infra',
    visible: false,
    geometryType: 'line',
    description: 'Energy facilities, transmission corridors, and subsea links.',
    plannedPhase: 'Phase 07',
  },
];

export function createGeoJsonSourceSpec(
  data: GeoJSONSourceSpecification['data'],
  cluster?: MarkerClusterConfig,
): GeoJSONSourceSpecification {
  return {
    type: 'geojson',
    data,
    ...(cluster?.enabled
      ? {
          cluster: true,
          clusterMaxZoom: cluster.clusterMaxZoom,
          clusterRadius: cluster.clusterRadius,
        }
      : {}),
  };
}

export function createClusterCircleLayer(
  id: string,
  sourceId: string,
  accentHex = '#38bdf8',
): LayerSpecification {
  return {
    id,
    type: 'circle',
    source: sourceId,
    filter: ['has', 'point_count'],
    paint: {
      'circle-color': accentHex,
      'circle-radius': ['step', ['get', 'point_count'], 14, 50, 18, 250, 24],
      'circle-opacity': 0.85,
      'circle-stroke-width': 1,
      'circle-stroke-color': '#0b0d11',
    },
  };
}
