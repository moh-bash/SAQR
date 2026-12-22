import {create} from 'zustand';
import type {
  ActiveSidePanel,
  AirportFeature,
  AtlasLayerId,
  EarthquakeEvent,
  InspectorPanelTab,
  LiveAircraft,
  LiveVessel,
  NaturalDisasterEvent,
  PortFeature,
  PowerPlantFeature,
  RadioStation,
  RegionFilter,
  SatelliteState,
  SubmarineCableFeature,
} from '@/types/atlas';

interface AtlasState {
  layers: Record<AtlasLayerId, boolean>;
  regionFilter: RegionFilter;
  searchQuery: string;
  activePanel: ActiveSidePanel;
  selectedCountryCcn3: string | null;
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
  inspectorTab: InspectorPanelTab;
  compareOpen: boolean;
  compareIsoA: string | null;
  compareIsoB: string | null;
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
  setRegionFilter: (region: RegionFilter) => void;
  setSearchQuery: (query: string) => void;
  setActivePanel: (panel: ActiveSidePanel) => void;
  togglePanel: (panel: Exclude<ActiveSidePanel, 'none'>) => void;
  selectCountry: (ccn3: string | null, tab?: InspectorPanelTab) => void;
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
  setInspectorTab: (tab: InspectorPanelTab) => void;
  openCompare: (isoA?: string | null, isoB?: string | null) => void;
  closeCompare: () => void;
  setCompareIsoA: (iso: string | null) => void;
  setCompareIsoB: (iso: string | null) => void;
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
};

export const useAtlasStore = create<AtlasState>()((set) => ({
  layers: {
    boundaries: true,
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
  },
  regionFilter: 'all',
  searchQuery: '',
  activePanel: 'none',
  ...EMPTY_SELECTIONS,
  inspectorTab: 'info',
  compareOpen: false,
  compareIsoA: 'EG',
  compareIsoB: 'SA',
  playingStation: null,
  isRadioPlaying: false,
  radioVolume: 0.75,
  flyToTarget: null,
  fitBoundsTarget: null,

  toggleLayer: (layer) =>
    set((state) => ({
      layers: {
        ...state.layers,
        [layer]: !state.layers[layer],
      },
    })),

  setLayer: (layer, enabled) =>
    set((state) => ({
      layers: {
        ...state.layers,
        [layer]: enabled,
      },
    })),

  setRegionFilter: (regionFilter) => set({regionFilter}),
  setSearchQuery: (searchQuery) => set({searchQuery}),
  setActivePanel: (activePanel) => set({activePanel}),
  togglePanel: (panel) =>
    set((state) => ({
      activePanel: state.activePanel === panel ? 'none' : panel,
    })),

  selectCountry: (selectedCountryCcn3, tab = 'info') =>
    set({
      ...EMPTY_SELECTIONS,
      selectedCountryCcn3,
      inspectorTab: tab,
    }),

  selectAircraft: (selectedAircraft) =>
    set({
      ...EMPTY_SELECTIONS,
      selectedAircraft,
    }),

  selectVessel: (selectedVessel) =>
    set({
      ...EMPTY_SELECTIONS,
      selectedVessel,
    }),

  selectCameraId: (selectedCameraId) => set({selectedCameraId}),

  selectEarthquake: (selectedEarthquake) =>
    set({
      ...EMPTY_SELECTIONS,
      selectedEarthquake,
    }),

  selectDisaster: (selectedDisaster) =>
    set({
      ...EMPTY_SELECTIONS,
      selectedDisaster,
    }),

  selectAirport: (selectedAirport) =>
    set({
      ...EMPTY_SELECTIONS,
      selectedAirport,
    }),

  selectPort: (selectedPort) =>
    set({
      ...EMPTY_SELECTIONS,
      selectedPort,
    }),

  selectPowerPlant: (selectedPowerPlant) =>
    set({
      ...EMPTY_SELECTIONS,
      selectedPowerPlant,
    }),

  selectCable: (selectedCable) =>
    set({
      ...EMPTY_SELECTIONS,
      selectedCable,
    }),

  selectSatellite: (selectedSatellite) =>
    set({
      ...EMPTY_SELECTIONS,
      selectedSatellite,
    }),

  setInspectorTab: (inspectorTab) => set({inspectorTab}),

  openCompare: (isoA, isoB) =>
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
    })),

  closeCompare: () => set({compareOpen: false}),
  setCompareIsoA: (compareIsoA) => set({compareIsoA}),
  setCompareIsoB: (compareIsoB) => set({compareIsoB}),

  playStation: (station) =>
    set({
      playingStation: station,
      isRadioPlaying: true,
    }),

  toggleRadioPlayback: () =>
    set((state) => ({
      isRadioPlaying: state.playingStation ? !state.isRadioPlaying : false,
    })),

  stopRadio: () =>
    set({
      playingStation: null,
      isRadioPlaying: false,
    }),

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
