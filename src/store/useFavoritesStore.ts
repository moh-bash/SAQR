import {create} from 'zustand';
import {createJSONStorage, persist} from 'zustand/middleware';
import type {CountryCity, CountryProfile} from '@/types/atlas';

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
  homeCountryIso2: string | null;
  dismissedAlertIds: string[];
  prayerReminder: PrayerReminderPrefs;

  toggleFavoriteCountry: (country: CountryProfile) => void;
  removeFavoriteCountry: (cca2: string) => void;
  isFavoriteCountry: (cca2: string) => boolean;

  toggleFavoriteCity: (city: CountryCity, country: CountryProfile) => void;
  removeFavoriteCity: (cityId: string) => void;
  isFavoriteCity: (cityId: string) => boolean;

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
        homeCountryIso2: state.homeCountryIso2,
        prayerReminder: state.prayerReminder,
      }),
    },
  ),
);
