import {create} from 'zustand';
import {createJSONStorage, persist} from 'zustand/middleware';
import type {CountryCity, CountryProfile, LiveAircraft, LiveVessel} from '@/types/atlas';

export interface TrackedAircraft {
  hex: string;
  callsign: string;
  aircraftType: string | null;
  lastLat: number;
  lastLon: number;
  alertOnLanding: boolean;
  alertZoneLat: number | null;
  alertZoneLon: number | null;
  alertZoneLabel: string | null;
  savedAt: number;
}

export interface TrackedVessel {
  mmsi: string;
  name: string;
  destination: string | null;
  lastLat: number;
  lastLon: number;
  alertZoneLat: number | null;
  alertZoneLon: number | null;
  alertZoneLabel: string | null;
  savedAt: number;
}

export interface FavoriteCountry {
  ccn3: string;
  cca2: string;
  cca3: string;
  nameCommon: string;
  nameArabic: string;
  flagPng: string;
  lat: number;
  lon: number;
  currencyCode: string | null;
  timezone: string | null;
  savedAt: number;
}

export interface FavoriteCity {
  id: string;
  countryCcn3: string;
  countryCca2: string;
  countryNameAr: string;
  countryNameEn: string;
  nameEn: string;
  nameAr: string | null;
  lat: number;
  lon: number;
  timezone: string | null;
  savedAt: number;
}

export interface PrayerReminderPrefs {
  enabled: boolean;
  leadMinutes: number;
  soundEnabled: boolean;
  browserNotify: boolean;
}

interface FavoritesState {
  favoriteCountries: FavoriteCountry[];
  favoriteCities: FavoriteCity[];
  trackedAircraft: TrackedAircraft[];
  trackedVessels: TrackedVessel[];
  homeCountryIso2: string | null;
  dismissedAlertIds: string[];
  prayerReminder: PrayerReminderPrefs;

  toggleFavoriteCountry: (country: CountryProfile) => void;
  removeFavoriteCountry: (cca2: string) => void;
  isFavoriteCountry: (cca2: string) => boolean;

  toggleFavoriteCity: (city: CountryCity, country: CountryProfile) => void;
  removeFavoriteCity: (cityId: string) => void;
  isFavoriteCity: (cityId: string) => boolean;

  toggleTrackedAircraft: (ac: LiveAircraft, zone?: {lat: number; lon: number; label: string} | null) => void;
  removeTrackedAircraft: (hex: string) => void;
  toggleTrackedVessel: (v: LiveVessel, zone?: {lat: number; lon: number; label: string} | null) => void;
  removeTrackedVessel: (mmsi: string) => void;

  setHomeCountryIso2: (iso2: string | null) => void;
  setPrayerReminder: (partial: Partial<PrayerReminderPrefs>) => void;
  dismissAlert: (id: string) => void;
  clearDismissedAlerts: () => void;
}

export const useFavoritesStore = create<FavoritesState>()(
  persist(
    (set, get) => ({
      favoriteCountries: [],
      favoriteCities: [],
      trackedAircraft: [],
      trackedVessels: [],
      homeCountryIso2: null,
      dismissedAlertIds: [],
      prayerReminder: {
        enabled: false,
        leadMinutes: 10,
        soundEnabled: true,
        browserNotify: false,
      },

      toggleFavoriteCountry: (country) =>
        set((state) => {
          const exists = state.favoriteCountries.some((c) => c.cca2 === country.cca2);
          if (exists) {
            return {
              favoriteCountries: state.favoriteCountries.filter((c) => c.cca2 !== country.cca2),
            };
          }
          const entry: FavoriteCountry = {
            ccn3: country.ccn3,
            cca2: country.cca2,
            cca3: country.cca3,
            nameCommon: country.nameCommon,
            nameArabic: country.nameArabic,
            flagPng: country.flagPng,
            lat: country.latlng[0],
            lon: country.latlng[1],
            currencyCode: country.currencies[0]?.code ?? null,
            timezone: country.timezones[0] ?? null,
            savedAt: Date.now(),
          };
          return {
            favoriteCountries: [entry, ...state.favoriteCountries].slice(0, 20),
          };
        }),

      removeFavoriteCountry: (cca2) =>
        set((state) => ({
          favoriteCountries: state.favoriteCountries.filter((c) => c.cca2 !== cca2),
        })),

      isFavoriteCountry: (cca2) => get().favoriteCountries.some((c) => c.cca2 === cca2),

      toggleFavoriteCity: (city, country) =>
        set((state) => {
          const exists = state.favoriteCities.some((c) => c.id === city.id);
          if (exists) {
            return {
              favoriteCities: state.favoriteCities.filter((c) => c.id !== city.id),
            };
          }
          const entry: FavoriteCity = {
            id: city.id,
            countryCcn3: country.ccn3,
            countryCca2: country.cca2,
            countryNameAr: country.nameArabic,
            countryNameEn: country.nameCommon,
            nameEn: city.nameEn,
            nameAr: city.nameAr,
            lat: city.lat,
            lon: city.lon,
            timezone: country.timezones[0] ?? null,
            savedAt: Date.now(),
          };
          return {
            favoriteCities: [entry, ...state.favoriteCities].slice(0, 30),
          };
        }),

      removeFavoriteCity: (cityId) =>
        set((state) => ({
          favoriteCities: state.favoriteCities.filter((c) => c.id !== cityId),
        })),

      isFavoriteCity: (cityId) => get().favoriteCities.some((c) => c.id === cityId),

      toggleTrackedAircraft: (ac, zone) =>
        set((state) => {
          const exists = state.trackedAircraft.some((t) => t.hex === ac.hex);
          if (exists) {
            return {trackedAircraft: state.trackedAircraft.filter((t) => t.hex !== ac.hex)};
          }
          const entry: TrackedAircraft = {
            hex: ac.hex,
            callsign: ac.callsign || ac.hex.toUpperCase(),
            aircraftType: ac.aircraftType,
            lastLat: ac.lat,
            lastLon: ac.lon,
            alertOnLanding: true,
            alertZoneLat: zone?.lat ?? null,
            alertZoneLon: zone?.lon ?? null,
            alertZoneLabel: zone?.label ?? null,
            savedAt: Date.now(),
          };
          return {trackedAircraft: [entry, ...state.trackedAircraft].slice(0, 20)};
        }),

      removeTrackedAircraft: (hex) =>
        set((state) => ({
          trackedAircraft: state.trackedAircraft.filter((t) => t.hex !== hex),
        })),

      toggleTrackedVessel: (v, zone) =>
        set((state) => {
          const exists = state.trackedVessels.some((t) => t.mmsi === v.mmsi);
          if (exists) {
            return {trackedVessels: state.trackedVessels.filter((t) => t.mmsi !== v.mmsi)};
          }
          const entry: TrackedVessel = {
            mmsi: v.mmsi,
            name: v.name || `MMSI ${v.mmsi}`,
            destination: v.destination,
            lastLat: v.lat,
            lastLon: v.lon,
            alertZoneLat: zone?.lat ?? null,
            alertZoneLon: zone?.lon ?? null,
            alertZoneLabel: zone?.label ?? null,
            savedAt: Date.now(),
          };
          return {trackedVessels: [entry, ...state.trackedVessels].slice(0, 20)};
        }),

      removeTrackedVessel: (mmsi) =>
        set((state) => ({
          trackedVessels: state.trackedVessels.filter((t) => t.mmsi !== mmsi),
        })),

      setHomeCountryIso2: (homeCountryIso2) => set({homeCountryIso2}),

      setPrayerReminder: (partial) =>
        set((state) => ({
          prayerReminder: {
            ...state.prayerReminder,
            ...partial,
          },
        })),

      dismissAlert: (id) =>
        set((state) => ({
          dismissedAlertIds: state.dismissedAlertIds.includes(id)
            ? state.dismissedAlertIds
            : [...state.dismissedAlertIds.slice(-30), id],
        })),

      clearDismissedAlerts: () => set({dismissedAlertIds: []}),
    }),
    {
      name: 'saqr:favorites:v1',
      storage: createJSONStorage(() => localStorage),
      version: 1,
      partialize: (state) => ({
        favoriteCountries: state.favoriteCountries,
        favoriteCities: state.favoriteCities,
        trackedAircraft: state.trackedAircraft,
        trackedVessels: state.trackedVessels,
        homeCountryIso2: state.homeCountryIso2,
        prayerReminder: state.prayerReminder,
      }),
    },
  ),
);
