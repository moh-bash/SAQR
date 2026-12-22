import {create} from 'zustand';
import {createJSONStorage, persist} from 'zustand/middleware';
import {APP_CONFIG} from '@/config/app.config';
import type {MapStylePresetId} from '@/types/map';
import type {
  DateFormatPreference,
  LanguageMode,
  ThemeMode,
  UnitSystem,
  UserPreferences,
} from '@/types/preferences';

export interface PreferencesState extends UserPreferences {
  setTheme: (theme: ThemeMode) => void;
  setLanguage: (language: LanguageMode) => void;
  toggleSidebarCollapsed: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  setUnitSystem: (unitSystem: UnitSystem) => void;
  setDateFormat: (dateFormat: DateFormatPreference) => void;
  setMapStylePreset: (preset: MapStylePresetId) => void;
  setShowMapCoordinates: (show: boolean) => void;
  setReducedMotionOverride: (enabled: boolean) => void;
  resetPreferences: () => void;
}

const DEFAULT_PREFERENCES: UserPreferences = {
  theme: 'dark',
  language: 'en',
  sidebarCollapsed: false,
  unitSystem: 'metric',
  dateFormat: 'medium',
  mapStylePreset: 'dark-matter',
  reducedMotionOverride: false,
  showMapCoordinates: true,
};

export const usePreferencesStore = create<PreferencesState>()(
  persist(
    (set) => ({
      ...DEFAULT_PREFERENCES,
      setTheme: (theme) => set({theme}),
      setLanguage: (language) => set({language}),
      toggleSidebarCollapsed: () =>
        set((state) => ({sidebarCollapsed: !state.sidebarCollapsed})),
      setSidebarCollapsed: (sidebarCollapsed) => set({sidebarCollapsed}),
      setUnitSystem: (unitSystem) => set({unitSystem}),
      setDateFormat: (dateFormat) => set({dateFormat}),
      setMapStylePreset: (mapStylePreset) => set({mapStylePreset}),
      setShowMapCoordinates: (showMapCoordinates) => set({showMapCoordinates}),
      setReducedMotionOverride: (reducedMotionOverride) => set({reducedMotionOverride}),
      resetPreferences: () => set(DEFAULT_PREFERENCES),
    }),
    {
      name: APP_CONFIG.storageKeys.preferences,
      storage: createJSONStorage(() => localStorage),
      version: 1,
    },
  ),
);
