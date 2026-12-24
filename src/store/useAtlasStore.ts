import {create} from 'zustand';
import type {
  ActiveSidePanel,
  AdminRegionSelection,
  AirportFeature,
  AtlasLayerId,
  BiodiversitySighting,
  ChoroplethMetricId,
  EarthquakeEvent,
  HeritageSite,
  InspectorPanelTab,
  LayerPreset,
  LiveAircraft,
  LiveVessel,
  MapProjectionMode,
  NaturalDisasterEvent,
  OwmTileMode,
  PortFeature,
  PowerPlantFeature,
  RadioStation,
  RegionFilter,
  SatelliteState,
  SubmarineCableFeature,
  TimeWindowFilter,
} from '@/types/atlas';

const PRESETS_STORAGE_KEY = 'saqr:layer-presets:v1';

function loadSavedPresets(): LayerPreset[] {
  try {
    if (typeof localStorage === 'undefined') return [];
    const raw = localStorage.getItem(PRESETS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as LayerPreset[]) : [];
  } catch {
    return [];
  }
}

function persistPresets(presets: LayerPreset[]): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(PRESETS_STORAGE_KEY, JSON.stringify(presets));
  } catch {
    // Ignore storage errors
  }
}

interface AtlasState {
  layers: Record<AtlasLayerId, boolean>;
  layerOpacity: Partial<Record<AtlasLayerId, number>>;
  savedPresets: LayerPreset[];
  projection: MapProjectionMode;
  timeWindow: TimeWindowFilter;
  regionFilter: RegionFilter;
  countryFilterIso2: string | null;
  searchQuery: string;
  activePanel: ActiveSidePanel;
  selectedCountryCcn3: string | null;
  selectedCountryName: string | null;
  selectedAdminRegion: AdminRegionSelection | null;
  selectedAircraft: LiveAircraft | null;
  selectedVessel: LiveVessel | null;
  selectedCameraId: string | null;
  selectedEarthquake: EarthquakeEvent | null;
  selectedDisaster: NaturalDisasterEvent | null;
  selectedAirport: AirportFeature | null;
  selectedPort: PortFeature | null;
  selectedPowerPlant: PowerPlantFeature | null;
  selectedCable: SubmarineCableFeature | null;
  selectedSatellite: SatelliteState | null;
  selectedHeritage: HeritageSite | null;
  selectedBiodiversity: BiodiversitySighting | null;
  inspectorTab: InspectorPanelTab;
  compareOpen: boolean;
  compareIsoA: string | null;
  compareIsoB: string | null;
  compareIsoC: string | null;
  rankingsOpen: boolean;
  choroplethMetric: ChoroplethMetricId | null;
  choroplethColorsByCcn3: Record<string, string>;
  measureMode: boolean;
  measurePoints: Array<[number, number]>;
  drawMode: boolean;
  owmMode: OwmTileMode;
  playingStation: RadioStation | null;
  isRadioPlaying: boolean;
  radioVolume: number;
  flyToTarget: {longitude: number; latitude: number; zoom: number; nonce: number} | null;
  fitBoundsTarget: {
    bounds: [[number, number], [number, number]];
    padding?: number;
    nonce: number;
  } | null;

  toggleLayer: (layer: AtlasLayerId) => void;
  setLayer: (layer: AtlasLayerId, enabled: boolean) => void;
  setLayerOpacity: (layer: AtlasLayerId, opacity: number) => void;
  applyPresetLayers: (partial: Partial<Record<AtlasLayerId, boolean>>) => void;
  saveCurrentPreset: (name: string) => void;
  deletePreset: (id: string) => void;
  setProjection: (mode: MapProjectionMode) => void;
  toggleProjection: () => void;
  setTimeWindow: (window: TimeWindowFilter) => void;
  setRegionFilter: (region: RegionFilter) => void;
  setCountryFilterIso2: (iso2: string | null) => void;
  setSearchQuery: (query: string) => void;
  setActivePanel: (panel: ActiveSidePanel) => void;
  togglePanel: (panel: Exclude<ActiveSidePanel, 'none'>) => void;
  selectCountry: (ccn3: string | null, tab?: InspectorPanelTab, fallbackName?: string | null) => void;
  selectAdminRegion: (region: AdminRegionSelection | null) => void;
  clearAdminRegion: () => void;
  selectAircraft: (aircraft: LiveAircraft | null) => void;
  selectVessel: (vessel: LiveVessel | null) => void;
  selectCameraId: (cameraId: string | null) => void;
  selectEarthquake: (eq: EarthquakeEvent | null) => void;
  selectDisaster: (ev: NaturalDisasterEvent | null) => void;
  selectAirport: (airport: AirportFeature | null) => void;
  selectPort: (port: PortFeature | null) => void;
  selectPowerPlant: (plant: PowerPlantFeature | null) => void;
  selectCable: (cable: SubmarineCableFeature | null) => void;
  selectSatellite: (sat: SatelliteState | null) => void;
  selectHeritage: (site: HeritageSite | null) => void;
  selectBiodiversity: (sighting: BiodiversitySighting | null) => void;
  setInspectorTab: (tab: InspectorPanelTab) => void;
  openCompare: (isoA?: string | null, isoB?: string | null, isoC?: string | null) => void;
  closeCompare: () => void;
  setCompareIsoA: (iso: string | null) => void;
  setCompareIsoB: (iso: string | null) => void;
  setCompareIsoC: (iso: string | null) => void;
  openRankings: () => void;
  closeRankings: () => void;
  setChoroplethOverlay: (metric: ChoroplethMetricId | null, colorsByCcn3?: Record<string, string>) => void;
  toggleMeasureMode: () => void;
  setMeasureMode: (enabled: boolean) => void;
  addMeasurePoint: (coord: [number, number]) => void;
  undoLastMeasurePoint: () => void;
  removeMeasurePoint: (index: number) => void;
  swapMeasurePoints: () => void;
  clearMeasurePoints: () => void;
  toggleDrawMode: () => void;
  setDrawMode: (enabled: boolean) => void;
  setOwmMode: (mode: OwmTileMode) => void;
  playStation: (station: RadioStation) => void;
  toggleRadioPlayback: () => void;
  stopRadio: () => void;
  setRadioVolume: (volume: number) => void;
  requestFlyTo: (longitude: number, latitude: number, zoom?: number) => void;
  requestFitBounds: (bounds: [[number, number], [number, number]], padding?: number) => void;
  clearSelection: () => void;
}

const EMPTY_SELECTIONS = {
  selectedCountryCcn3: null,
  selectedCountryName: null,
  selectedAdminRegion: null,
  selectedAircraft: null,
  selectedVessel: null,
  selectedCameraId: null,
  selectedEarthquake: null,
  selectedDisaster: null,
  selectedAirport: null,
  selectedPort: null,
  selectedPowerPlant: null,
  selectedCable: null,
  selectedSatellite: null,
  selectedHeritage: null,
  selectedBiodiversity: null,
};

const BASE_LAYERS: Record<AtlasLayerId, boolean> = {
  boundaries: true,
  terminator: true,
  radar: false,
  wind: false,
  labels: true,
  radio: true,
  cameras: true,
  aircraft: false,
  ships: false,
  earthquakes: false,
  disasters: false,
  airports: false,
  ports: false,
  satellites: false,
  cables: false,
  powerPlants: false,
  heritage: false,
  biodiversity: false,
  satelliteImagery: false,
  adminBoundaries: false,
  seamap: false,
  railways: false,
  terrain: false,
  topo: false,
  nightLights: false,
  jetStream: false,
  waqiAqi: false,
  activeFires: false,
  owmWeather: false,
  evChargers: false,
};

export const useAtlasStore = create<AtlasState>()((set) => ({
  layers: {...BASE_LAYERS},
  layerOpacity: {
    terminator: 0.34,
    radar: 0.68,
    wind: 0.9,
    cables: 0.78,
    earthquakes: 0.9,
    heritage: 0.95,
    biodiversity: 0.85,
    satelliteImagery: 0.78,
    adminBoundaries: 0.65,
    seamap: 0.9,
    railways: 0.85,
    terrain: 0.6,
    topo: 0.7,
    nightLights: 0.82,
    jetStream: 0.9,
    owmWeather: 0.65,
  },
  savedPresets: loadSavedPresets(),
  projection: 'mercator',
  timeWindow: '7d',
  regionFilter: 'all',
  countryFilterIso2: null,
  searchQuery: '',
  activePanel: 'none',
  ...EMPTY_SELECTIONS,
  inspectorTab: 'info',
  compareOpen: false,
  compareIsoA: 'EG',
  compareIsoB: 'SA',
  compareIsoC: null,
  rankingsOpen: false,
  choroplethMetric: null,
  choroplethColorsByCcn3: {},
  measureMode: false,
  measurePoints: [],
  drawMode: false,
  owmMode: 'precipitation_new',
  playingStation: null,
  isRadioPlaying: false,
  radioVolume: 0.75,
  flyToTarget: null,
  fitBoundsTarget: null,

  toggleLayer: (layer) =>
    set((state) => {
      const nextEnabled = !state.layers[layer];
      return {
        layers: {
          ...state.layers,
          [layer]: nextEnabled,
        },
        selectedAdminRegion:
          layer === 'adminBoundaries' && !nextEnabled ? null : state.selectedAdminRegion,
      };
    }),

  setLayer: (layer, enabled) =>
    set((state) => ({
      layers: {
        ...state.layers,
        [layer]: enabled,
      },
      selectedAdminRegion:
        layer === 'adminBoundaries' && !enabled ? null : state.selectedAdminRegion,
    })),

  setLayerOpacity: (layer, opacity) =>
    set((state) => ({
      layerOpacity: {
        ...state.layerOpacity,
        [layer]: Math.max(0.1, Math.min(1, opacity)),
      },
    })),

  applyPresetLayers: (partial) =>
    set((state) => ({
      layers: {
        ...state.layers,
        ...Object.fromEntries(Object.keys(BASE_LAYERS).map((k) => [k, false])),
        ...partial,
      } as Record<AtlasLayerId, boolean>,
    })),

  saveCurrentPreset: (name) =>
    set((state) => {
      const trimmed = name.trim();
      if (!trimmed) return state;
      const preset: LayerPreset = {
        id: `preset-${Date.now()}`,
        name: trimmed.slice(0, 28),
        layers: {...state.layers},
      };
      const next = [preset, ...state.savedPresets].slice(0, 8);
      persistPresets(next);
      return {savedPresets: next};
    }),

  deletePreset: (id) =>
    set((state) => {
      const next = state.savedPresets.filter((p) => p.id !== id);
      persistPresets(next);
      return {savedPresets: next};
    }),

  setProjection: (projection) => set({projection}),
  toggleProjection: () =>
    set((state) => ({projection: state.projection === 'globe' ? 'mercator' : 'globe'})),
  setTimeWindow: (timeWindow) => set({timeWindow}),
  setRegionFilter: (regionFilter) => set({regionFilter}),
  setCountryFilterIso2: (countryFilterIso2) => set({countryFilterIso2}),
  setSearchQuery: (searchQuery) => set({searchQuery}),
  setActivePanel: (activePanel) => set({activePanel}),
  togglePanel: (panel) =>
    set((state) => ({
      activePanel: state.activePanel === panel ? 'none' : panel,
    })),

  selectCountry: (selectedCountryCcn3, tab = 'info', fallbackName = null) =>
    set({
      ...EMPTY_SELECTIONS,
      selectedCountryCcn3,
      selectedCountryName: fallbackName,
      inspectorTab: tab,
    }),
  selectAdminRegion: (selectedAdminRegion) =>
    set((state) => ({
      selectedAdminRegion,
      selectedCountryCcn3: selectedAdminRegion?.countryCcn3 ?? state.selectedCountryCcn3,
      selectedCountryName: selectedAdminRegion?.countryName ?? state.selectedCountryName,
    })),
  clearAdminRegion: () => set({selectedAdminRegion: null}),

  selectAircraft: (selectedAircraft) => set({...EMPTY_SELECTIONS, selectedAircraft}),
  selectVessel: (selectedVessel) => set({...EMPTY_SELECTIONS, selectedVessel}),
  selectCameraId: (selectedCameraId) => set({selectedCameraId}),
  selectEarthquake: (selectedEarthquake) => set({...EMPTY_SELECTIONS, selectedEarthquake}),
  selectDisaster: (selectedDisaster) => set({...EMPTY_SELECTIONS, selectedDisaster}),
  selectAirport: (selectedAirport) => set({...EMPTY_SELECTIONS, selectedAirport}),
  selectPort: (selectedPort) => set({...EMPTY_SELECTIONS, selectedPort}),
  selectPowerPlant: (selectedPowerPlant) => set({...EMPTY_SELECTIONS, selectedPowerPlant}),
  selectCable: (selectedCable) => set({...EMPTY_SELECTIONS, selectedCable}),
  selectSatellite: (selectedSatellite) => set({...EMPTY_SELECTIONS, selectedSatellite}),
  selectHeritage: (selectedHeritage) => set({...EMPTY_SELECTIONS, selectedHeritage}),
  selectBiodiversity: (selectedBiodiversity) => set({...EMPTY_SELECTIONS, selectedBiodiversity}),

  setInspectorTab: (inspectorTab) => set({inspectorTab}),

  openCompare: (isoA, isoB, isoC) =>
    set((state) => ({
      compareOpen: true,
      compareIsoA: isoA ?? state.compareIsoA ?? 'EG',
      compareIsoB:
        isoB ??
        (isoA && state.compareIsoB === isoA
          ? isoA === 'US'
            ? 'DE'
            : 'US'
          : (state.compareIsoB ?? 'SA')),
      compareIsoC: isoC !== undefined ? isoC : state.compareIsoC,
    })),

  closeCompare: () => set({compareOpen: false}),
  setCompareIsoA: (compareIsoA) => set({compareIsoA}),
  setCompareIsoB: (compareIsoB) => set({compareIsoB}),
  setCompareIsoC: (compareIsoC) => set({compareIsoC}),

  openRankings: () => set({rankingsOpen: true}),
  closeRankings: () => set({rankingsOpen: false}),
  setChoroplethOverlay: (choroplethMetric, colorsByCcn3) =>
    set({
      choroplethMetric,
      choroplethColorsByCcn3: choroplethMetric ? (colorsByCcn3 ?? {}) : {},
    }),

  toggleMeasureMode: () =>
    set((state) => ({
      measureMode: !state.measureMode,
      drawMode: !state.measureMode ? false : state.drawMode,
      measurePoints: state.measureMode ? [] : state.measurePoints,
    })),
  setMeasureMode: (measureMode) =>
    set((state) => ({
      measureMode,
      drawMode: measureMode ? false : state.drawMode,
      measurePoints: measureMode ? state.measurePoints : [],
    })),
  addMeasurePoint: (coord) =>
    set((state) => ({
      measurePoints:
        state.measurePoints.length >= 10
          ? [...state.measurePoints.slice(0, 9), coord]
          : [...state.measurePoints, coord],
    })),
  undoLastMeasurePoint: () =>
    set((state) => ({
      measurePoints: state.measurePoints.slice(0, -1),
    })),
  removeMeasurePoint: (index) =>
    set((state) => ({
      measurePoints: state.measurePoints.filter((_, i) => i !== index),
    })),
  swapMeasurePoints: () =>
    set((state) =>
      state.measurePoints.length >= 2
        ? {measurePoints: [...state.measurePoints].reverse()}
        : state,
    ),
  clearMeasurePoints: () => set({measurePoints: []}),
  toggleDrawMode: () =>
    set((state) => ({
      drawMode: !state.drawMode,
      measureMode: !state.drawMode ? false : state.measureMode,
      measurePoints: !state.drawMode ? [] : state.measurePoints,
    })),
  setDrawMode: (drawMode) =>
    set((state) => ({
      drawMode,
      measureMode: drawMode ? false : state.measureMode,
      measurePoints: drawMode ? [] : state.measurePoints,
    })),
  setOwmMode: (owmMode) => set({owmMode}),

  playStation: (station) => set({playingStation: station, isRadioPlaying: true}),
  toggleRadioPlayback: () =>
    set((state) => ({
      isRadioPlaying: state.playingStation ? !state.isRadioPlaying : false,
    })),
  stopRadio: () => set({playingStation: null, isRadioPlaying: false}),
  setRadioVolume: (radioVolume) => set({radioVolume: Math.max(0, Math.min(1, radioVolume))}),

  requestFlyTo: (longitude, latitude, zoom = 4.2) =>
    set({
      flyToTarget: {longitude, latitude, zoom, nonce: Date.now()},
    }),

  requestFitBounds: (bounds, padding = 72) =>
    set({
      fitBoundsTarget: {bounds, padding, nonce: Date.now()},
    }),

  clearSelection: () => set({...EMPTY_SELECTIONS}),
}));
