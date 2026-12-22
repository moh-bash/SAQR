import type {MapStylePresetId} from './map';

export type ThemeMode = 'dark' | 'light' | 'system';

export type LanguageMode = 'en' | 'ar';

export type UnitSystem = 'metric' | 'imperial';

export type DateFormatPreference = 'iso' | 'medium' | 'relative';

export interface UserPreferences {
  theme: ThemeMode;
  language: LanguageMode;
  sidebarCollapsed: boolean;
  unitSystem: UnitSystem;
  dateFormat: DateFormatPreference;
  mapStylePreset: MapStylePresetId;
  reducedMotionOverride: boolean;
  showMapCoordinates: boolean;
}
