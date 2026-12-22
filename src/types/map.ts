export type MapStylePresetId = 'dark-matter' | 'positron' | 'graticule';

export type MapStatus = 'initializing' | 'ready' | 'error';

export interface MapViewState {
  longitude: number;
  latitude: number;
  zoom: number;
  bearing?: number;
  pitch?: number;
}

export interface MarkerClusterConfig {
  enabled: boolean;
  clusterMaxZoom: number;
  clusterRadius: number;
}

export interface GeoJsonLayerSpec {
  id: string;
  label: string;
  category: string;
  sourceId: string;
  visible: boolean;
  geometryType: 'point' | 'line' | 'polygon';
  cluster?: MarkerClusterConfig;
  description: string;
  plannedPhase: string;
}
