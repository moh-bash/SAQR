import {useQuery} from '@tanstack/react-query';
import {useMemo} from 'react';
import {apiKeyFingerprint, useUserApiKeysStore} from '@/store/useUserApiKeysStore';
import {
  fetchEvChargers,
  fetchNasaFirmsFires,
  fetchWaqiStations,
  OptionalLayerError,
} from '@/services/adapters/optional-layers.adapter';
import {fetchAircraftEnrichment} from '@/services/adapters/aircraft-details.adapter';
import {fetchLiveAircraftInViewport} from '@/services/adapters/aircraft.adapter';
import {fetchCountryCameras, isCameraCountrySupported} from '@/services/adapters/cameras.adapter';
import {fetchNasaEonetEvents, fetchUsgsEarthquakes} from '@/services/adapters/hazards.adapter';
import {
  fetchGbifBiodiversity,
  fetchUnescoHeritageSites,
} from '@/services/adapters/heritage.adapter';
import {
  fetchMajorAirports,
  fetchMajorPorts,
  fetchMajorPowerPlants,
  fetchSubmarineCables,
} from '@/services/adapters/infrastructure.adapter';
import {fetchAdminBoundariesAdm1} from '@/services/adapters/geoboundaries.adapter';
import {fetchCountryMeals, fetchMealDetail} from '@/services/adapters/food.adapter';
import {fetchCountryWikiDishes} from '@/services/adapters/food-wiki.adapter';
import {fetchCountryMilitaryProfile} from '@/services/adapters/military.adapter';
import {fetchCountryNews} from '@/services/adapters/news.adapter';
import {fetchOnThisDayEvents} from '@/services/adapters/onthisday.adapter';
import {fetchAllWorldCities} from '@/services/adapters/prayer.adapter';
import {fetchRainViewerFrames} from '@/services/adapters/radar.adapter';
import {fetchStationsByCountry} from '@/services/adapters/radio-browser.adapter';
import {fetchAllCountries} from '@/services/adapters/rest-countries.adapter';
import {
  fetchActiveSatellitesCatalog,
  fetchIssLiveAndTrack,
} from '@/services/adapters/satellite.adapter';
import {
  fetchExchangeRatesForCurrency,
  fetchPublicHolidays,
} from '@/services/adapters/travel.adapter';
import {fetchDigitrafficVessels} from '@/services/adapters/vessels.service';
import {fetchCountryPhotos} from '@/services/adapters/country-photos.adapter';
import {
  fetchCountryFoundingYears,
  fetchGlobalWorldBankRanking,
  type BulkWbIndicatorKey,
} from '@/services/adapters/rankings.adapter';
import {fetchCountryBooks, type BookTopicFilter} from '@/services/adapters/books.adapter';
import {fetchCountryMonthlyClimate} from '@/services/adapters/climate.adapter';
import {fetchCountryDemographics} from '@/services/adapters/demographics.adapter';
import {fetchCountryHealthEducation} from '@/services/adapters/health-education.adapter';
import {fetchCountrySymbolsAndLandmarks} from '@/services/adapters/symbols.adapter';
import {fetchCountryHistoricalTimeline} from '@/services/adapters/timeline.adapter';
import {fetchCountryUniversities} from '@/services/adapters/universities.adapter';
import {fetchCountryVideos} from '@/services/adapters/videos.adapter';
import {fetchCountryWeatherAndAqi} from '@/services/adapters/weather.adapter';
import {fetchCountryWikidataProfile} from '@/services/adapters/wikidata.adapter';
import {fetchGlobalWindAndDustGrid} from '@/services/adapters/wind.adapter';
import type {CompareIndicatorId} from '@/services/adapters/world-bank.adapter';
import {fetchCountryIndicators, fetchCountrySeries} from '@/services/adapters/world-bank.adapter';
import type {CountryProfile, LiveAircraft} from '@/types/atlas';
import type {LanguageMode} from '@/types/preferences';

export function useCountriesQuery() {
  const query = useQuery({
    queryKey: ['atlas', 'countries'],
    queryFn: ({signal}) => fetchAllCountries(signal),
    staleTime: 60 * 60 * 1000,
    gcTime: 24 * 60 * 60 * 1000,
  });

  const byCcn3 = useMemo(() => {
    const map = new Map<string, CountryProfile>();
    for (const c of query.data ?? []) {
      if (c.ccn3) map.set(c.ccn3, c);
    }
    return map;
  }, [query.data]);

  const byCca3 = useMemo(() => {
    const map = new Map<string, CountryProfile>();
    for (const c of query.data ?? []) {
      map.set(c.cca3, c);
    }
    return map;
  }, [query.data]);

  const byCca2 = useMemo(() => {
    const map = new Map<string, CountryProfile>();
    for (const c of query.data ?? []) {
      map.set(c.cca2, c);
    }
    return map;
  }, [query.data]);

  return {
    ...query,
    byCcn3,
    byCca3,
    byCca2,
  };
}

export function useCountryRadioQuery(iso2: string | null) {
  return useQuery({
    queryKey: ['atlas', 'radio', iso2],
    queryFn: ({signal}) => fetchStationsByCountry(iso2!, 40, signal),
    enabled: Boolean(iso2),
    staleTime: 10 * 60 * 1000,
  });
}

export function useCountryCamerasQuery(iso2: string | null) {
  return useQuery({
    queryKey: ['atlas', 'cameras', iso2?.toUpperCase()],
    queryFn: ({signal}) => fetchCountryCameras(iso2!, signal),
    enabled: Boolean(iso2 && isCameraCountrySupported(iso2)),
    staleTime: 15 * 60 * 1000,
    gcTime: 60 * 60 * 1000,
    retry: 1,
  });
}

export function useCountryIndicatorsQuery(iso2: string | null) {
  return useQuery({
    queryKey: ['atlas', 'indicators', iso2],
    queryFn: ({signal}) => fetchCountryIndicators(iso2!, signal),
    enabled: Boolean(iso2),
    staleTime: 60 * 60 * 1000,
  });
}

export function useCountryWeatherQuery(country: CountryProfile | null) {
  const lat = country?.latlng[0];
  const lon = country?.latlng[1];
  return useQuery({
    queryKey: ['atlas', 'weather', country?.cca2],
    queryFn: ({signal}) => fetchCountryWeatherAndAqi(lat!, lon!, signal),
    enabled: Boolean(country && Number.isFinite(lat) && Number.isFinite(lon)),
    staleTime: 15 * 60 * 1000,
    retry: 1,
  });
}

export function useCountryNewsQuery(country: CountryProfile | null, language: LanguageMode) {
  return useQuery({
    queryKey: ['atlas', 'news', country?.cca2, language],
    queryFn: ({signal}) =>
      fetchCountryNews(
        language === 'ar' ? country!.nameArabic : country!.nameCommon,
        country!.nameCommon,
        language,
        signal,
      ),
    enabled: Boolean(country?.cca2),
    staleTime: 15 * 60 * 1000,
    retry: 1,
  });
}

export function useCountryWikidataQuery(
  country: CountryProfile | null,
  language: LanguageMode,
) {
  return useQuery({
    queryKey: ['atlas', 'wikidata', country?.cca2, language],
    queryFn: ({signal}) =>
      fetchCountryWikidataProfile(
        country!.cca2,
        language === 'ar' ? country!.nameArabic : country!.nameCommon,
        country!.nameCommon,
        language,
        signal,
      ),
    enabled: Boolean(country?.cca2),
    staleTime: 60 * 60 * 1000,
  });
}

export function useLiveAircraftQuery(
  enabled: boolean,
  viewport: {
    lat: number;
    lon: number;
    zoom?: number;
    bbox?: [number, number, number, number];
  },
  refreshNonce: number,
) {
  const latBucket = Math.round(viewport.lat * 1.2) / 1.2;
  const lonBucket = Math.round(viewport.lon * 1.2) / 1.2;
  const zoomBucket = Math.round((viewport.zoom ?? 5) * 2) / 2;
  const bbox: [number, number, number, number] = viewport.bbox ?? [
    viewport.lat - 6,
    viewport.lon - 8,
    viewport.lat + 6,
    viewport.lon + 8,
  ];

  return useQuery({
    queryKey: ['atlas', 'aircraft', latBucket, lonBucket, zoomBucket, refreshNonce],
    queryFn: ({signal}) =>
      fetchLiveAircraftInViewport(
        viewport.lat,
        viewport.lon,
        bbox,
        viewport.zoom ?? 5,
        signal,
        refreshNonce > 0 ? refreshNonce : undefined,
      ),
    enabled,
    staleTime: 10 * 1000,
    refetchInterval: enabled ? 18 * 1000 : false,
    placeholderData: (prev) => prev,
    retry: 1,
  });
}

export function useAircraftEnrichmentQuery(aircraft: LiveAircraft | null) {
  return useQuery({
    queryKey: ['atlas', 'aircraft-enrichment', aircraft?.hex, aircraft?.callsign],
    queryFn: ({signal}) => fetchAircraftEnrichment(aircraft!.hex, aircraft!.callsign, signal),
    enabled: Boolean(aircraft?.hex),
    staleTime: 30 * 60 * 1000,
    gcTime: 60 * 60 * 1000,
    retry: 1,
  });
}

export function useDigitrafficVesselsQuery(enabled: boolean, refreshNonce = 0) {
  return useQuery({
    queryKey: ['atlas', 'vessels-digitraffic', refreshNonce],
    queryFn: ({signal}) => fetchDigitrafficVessels(signal),
    enabled,
    staleTime: 25 * 1000,
    refetchInterval: enabled ? 35 * 1000 : false,
    retry: 1,
  });
}

export function useEarthquakesQuery(enabled: boolean) {
  return useQuery({
    queryKey: ['atlas', 'earthquakes'],
    queryFn: ({signal}) => fetchUsgsEarthquakes(signal),
    enabled,
    staleTime: 45 * 1000,
    refetchInterval: enabled ? 60 * 1000 : false,
    retry: 1,
  });
}

export function useDisastersQuery(enabled: boolean) {
  return useQuery({
    queryKey: ['atlas', 'disasters'],
    queryFn: ({signal}) => fetchNasaEonetEvents(signal),
    enabled,
    staleTime: 5 * 60 * 1000,
    refetchInterval: enabled ? 10 * 60 * 1000 : false,
    retry: 1,
  });
}

export function useIssQuery(enabled: boolean) {
  return useQuery({
    queryKey: ['atlas', 'iss'],
    queryFn: ({signal}) => fetchIssLiveAndTrack(signal),
    enabled,
    staleTime: 8 * 1000,
    refetchInterval: enabled ? 10 * 1000 : false,
    retry: 1,
  });
}

export function useMajorAirportsQuery(enabled: boolean) {
  return useQuery({
    queryKey: ['atlas', 'major-airports'],
    queryFn: ({signal}) => fetchMajorAirports(signal),
    enabled,
    staleTime: Infinity,
    gcTime: 24 * 60 * 60 * 1000,
    retry: 1,
  });
}

export function useMajorPortsQuery(enabled: boolean) {
  return useQuery({
    queryKey: ['atlas', 'major-ports'],
    queryFn: ({signal}) => fetchMajorPorts(signal),
    enabled,
    staleTime: Infinity,
    gcTime: 24 * 60 * 60 * 1000,
    retry: 1,
  });
}

export function useSubmarineCablesQuery(enabled: boolean) {
  return useQuery({
    queryKey: ['atlas', 'submarine-cables'],
    queryFn: ({signal}) => fetchSubmarineCables(signal),
    enabled,
    staleTime: Infinity,
    gcTime: 24 * 60 * 60 * 1000,
    retry: 1,
  });
}

export function useMajorPowerPlantsQuery(enabled: boolean) {
  return useQuery({
    queryKey: ['atlas', 'power-plants'],
    queryFn: ({signal}) => fetchMajorPowerPlants(signal),
    enabled,
    staleTime: Infinity,
    gcTime: 24 * 60 * 60 * 1000,
    retry: 1,
  });
}

export function useCompareSeriesQuery(
  iso2: string | null,
  indicatorId: CompareIndicatorId,
  enabled: boolean,
) {
  return useQuery({
    queryKey: ['atlas', 'wb-series', iso2, indicatorId],
    queryFn: ({signal}) => fetchCountrySeries(iso2!, indicatorId, 25, signal),
    enabled: Boolean(enabled && iso2),
    staleTime: 60 * 60 * 1000,
    retry: 1,
  });
}

export function useActiveSatellitesQuery(enabled: boolean) {
  return useQuery({
    queryKey: ['atlas', 'active-satellites-tle'],
    queryFn: ({signal}) => fetchActiveSatellitesCatalog(signal),
    enabled,
    staleTime: 30 * 60 * 1000,
    gcTime: 60 * 60 * 1000,
    retry: 1,
  });
}

export function useRainViewerQuery(enabled: boolean) {
  return useQuery({
    queryKey: ['atlas', 'rainviewer'],
    queryFn: ({signal}) => fetchRainViewerFrames(signal),
    enabled,
    staleTime: 5 * 60 * 1000,
    refetchInterval: enabled ? 10 * 60 * 1000 : false,
    retry: 1,
  });
}

export function useUnescoHeritageQuery(enabled: boolean) {
  return useQuery({
    queryKey: ['atlas', 'unesco-heritage'],
    queryFn: ({signal}) => fetchUnescoHeritageSites(signal),
    enabled,
    staleTime: Infinity,
    gcTime: 24 * 60 * 60 * 1000,
    retry: 1,
  });
}

export function useGbifBiodiversityQuery(enabled: boolean) {
  return useQuery({
    queryKey: ['atlas', 'gbif-biodiversity'],
    queryFn: ({signal}) => fetchGbifBiodiversity(signal),
    enabled,
    staleTime: 30 * 60 * 1000,
    retry: 1,
  });
}

export function usePublicHolidaysQuery(iso2: string | null) {
  const year = new Date().getFullYear();
  return useQuery({
    queryKey: ['atlas', 'holidays', iso2, year],
    queryFn: ({signal}) => fetchPublicHolidays(iso2!, year, signal),
    enabled: Boolean(iso2),
    staleTime: 24 * 60 * 60 * 1000,
    retry: 0,
  });
}

export function useExchangeRatesQuery(currencyCode: string | null) {
  return useQuery({
    queryKey: ['atlas', 'fx', currencyCode?.toUpperCase()],
    queryFn: ({signal}) => fetchExchangeRatesForCurrency(currencyCode!, signal),
    enabled: Boolean(currencyCode && currencyCode.length === 3),
    staleTime: 30 * 60 * 1000,
    retry: 1,
  });
}

export function useWorldCitiesQuery(enabled: boolean) {
  return useQuery({
    queryKey: ['atlas', 'world-cities'],
    queryFn: ({signal}) => fetchAllWorldCities(signal),
    enabled,
    staleTime: Infinity,
    gcTime: 24 * 60 * 60 * 1000,
    retry: 1,
  });
}

export function useGlobalWindDustQuery(enabled: boolean) {
  return useQuery({
    queryKey: ['atlas', 'wind-dust-grid'],
    queryFn: ({signal}) => fetchGlobalWindAndDustGrid(signal),
    enabled,
    staleTime: 10 * 60 * 1000,
    refetchInterval: enabled ? 15 * 60 * 1000 : false,
    retry: 1,
  });
}

export function useOnThisDayQuery(country: CountryProfile | null, language: LanguageMode) {
  const dayKey = new Date().toISOString().slice(0, 10);
  return useQuery({
    queryKey: ['atlas', 'onthisday', country?.cca2, language, dayKey],
    queryFn: ({signal}) =>
      fetchOnThisDayEvents(
        country!.nameCommon,
        country!.nameArabic,
        country!.capital[0],
        language,
        signal,
      ),
    enabled: Boolean(country?.cca2),
    staleTime: 6 * 60 * 60 * 1000,
    retry: 1,
  });
}

export function useCountryPhotosQuery(country: CountryProfile | null) {
  return useQuery({
    queryKey: ['atlas', 'country-photos', country?.cca2],
    queryFn: ({signal}) => fetchCountryPhotos(country!.nameCommon, country!.capital[0], signal),
    enabled: Boolean(country?.cca2),
    staleTime: 6 * 60 * 60 * 1000,
    retry: 1,
  });
}

export function useBulkRankingQuery(key: BulkWbIndicatorKey | null, enabled: boolean) {
  return useQuery({
    queryKey: ['atlas', 'bulk-ranking', key],
    queryFn: ({signal}) => fetchGlobalWorldBankRanking(key!, signal),
    enabled: Boolean(enabled && key),
    staleTime: 60 * 60 * 1000,
    retry: 1,
  });
}

export function useCountryFoundingYearsQuery(enabled: boolean) {
  return useQuery({
    queryKey: ['atlas', 'country-founding-years'],
    queryFn: ({signal}) => fetchCountryFoundingYears(signal),
    enabled,
    staleTime: 24 * 60 * 60 * 1000,
    retry: 1,
  });
}

export function useAdminBoundariesQuery(iso3: string | null, enabled: boolean) {
  return useQuery({
    queryKey: ['atlas', 'admin-boundaries-adm1', iso3?.toUpperCase()],
    queryFn: ({signal}) => fetchAdminBoundariesAdm1(iso3!, signal),
    enabled: Boolean(enabled && iso3 && iso3.length === 3),
    staleTime: 24 * 60 * 60 * 1000,
    gcTime: 24 * 60 * 60 * 1000,
    retry: 1,
  });
}

export function useCountryMealsQuery(country: CountryProfile | null) {
  return useQuery({
    queryKey: ['atlas', 'country-meals', country?.cca2],
    queryFn: ({signal}) => fetchCountryMeals(country!, signal),
    enabled: Boolean(country?.cca2),
    staleTime: 24 * 60 * 60 * 1000,
    retry: 1,
  });
}

export function useCountryWikiDishesQuery(country: CountryProfile | null, language: LanguageMode) {
  return useQuery({
    queryKey: ['atlas', 'country-wiki-dishes', country?.cca2, language],
    queryFn: ({signal}) => fetchCountryWikiDishes(country!, language, signal),
    enabled: Boolean(country?.cca2),
    staleTime: 24 * 60 * 60 * 1000,
    retry: 1,
  });
}

export function useMealDetailQuery(mealId: string | null) {
  return useQuery({
    queryKey: ['atlas', 'meal-detail', mealId],
    queryFn: ({signal}) => fetchMealDetail(mealId!, signal),
    enabled: Boolean(mealId),
    staleTime: 24 * 60 * 60 * 1000,
    retry: 1,
  });
}

export function useCountryVideosQuery(country: CountryProfile | null) {
  return useQuery({
    queryKey: ['atlas', 'country-videos', country?.cca2],
    queryFn: ({signal}) => fetchCountryVideos(country!.nameCommon, signal),
    enabled: Boolean(country?.cca2),
    staleTime: 6 * 60 * 60 * 1000,
    retry: 1,
  });
}

export function useCountryUniversitiesQuery(iso2: string | null) {
  return useQuery({
    queryKey: ['atlas', 'universities', iso2?.toUpperCase()],
    queryFn: ({signal}) => fetchCountryUniversities(iso2!, signal),
    enabled: Boolean(iso2),
    staleTime: Infinity,
    gcTime: 24 * 60 * 60 * 1000,
    retry: 1,
  });
}

export function useCountryMonthlyClimateQuery(country: CountryProfile | null) {
  const lat = country?.latlng[0];
  const lon = country?.latlng[1];
  return useQuery({
    queryKey: ['atlas', 'monthly-climate', country?.cca2],
    queryFn: ({signal}) => fetchCountryMonthlyClimate(lat!, lon!, signal),
    enabled: Boolean(country && Number.isFinite(lat) && Number.isFinite(lon)),
    staleTime: 24 * 60 * 60 * 1000,
    retry: 1,
  });
}

export function useCountryHealthEducationQuery(iso2: string | null) {
  return useQuery({
    queryKey: ['atlas', 'health-education', iso2?.toUpperCase()],
    queryFn: ({signal}) => fetchCountryHealthEducation(iso2!, signal),
    enabled: Boolean(iso2),
    staleTime: 60 * 60 * 1000,
    retry: 1,
  });
}

export function useCountryTimelineQuery(country: CountryProfile | null, language: LanguageMode) {
  return useQuery({
    queryKey: ['atlas', 'country-timeline', country?.cca2, language],
    queryFn: ({signal}) => fetchCountryHistoricalTimeline(country!.cca2, language, signal),
    enabled: Boolean(country?.cca2),
    staleTime: 24 * 60 * 60 * 1000,
    retry: 1,
  });
}

export function useCountryBooksQuery(country: CountryProfile | null, topic: BookTopicFilter) {
  return useQuery({
    queryKey: ['atlas', 'country-books', country?.cca2, topic],
    queryFn: ({signal}) => fetchCountryBooks(country!.nameCommon, topic, signal),
    enabled: Boolean(country?.nameCommon),
    staleTime: 24 * 60 * 60 * 1000,
    retry: 1,
  });
}

export function useCountrySymbolsQuery(country: CountryProfile | null, language: LanguageMode) {
  return useQuery({
    queryKey: ['atlas', 'country-symbols', country?.cca2, language],
    queryFn: ({signal}) => fetchCountrySymbolsAndLandmarks(country!.cca2, language, signal),
    enabled: Boolean(country?.cca2),
    staleTime: 24 * 60 * 60 * 1000,
    retry: 1,
  });
}

export function useCountryDemographicsQuery(iso2: string | null) {
  return useQuery({
    queryKey: ['atlas', 'country-demographics', iso2?.toUpperCase()],
    queryFn: ({signal}) => fetchCountryDemographics(iso2!, signal),
    enabled: Boolean(iso2),
    staleTime: 60 * 60 * 1000,
    retry: 1,
  });
}

function shouldRetryOptionalLayer(failureCount: number, error: unknown): boolean {
  if (error instanceof OptionalLayerError && (error.kind === 'invalid-key' || error.kind === 'rate-limited')) {
    return false;
  }
  return failureCount < 1;
}

export function useWaqiStationsQuery(
  enabled: boolean,
  bbox: [number, number, number, number],
) {
  const token = useUserApiKeysStore((s) => s.keys.waqi);
  const keyFp = apiKeyFingerprint(token);
  const bucketKey = bbox.map((n) => Math.round(n)).join(',');
  return useQuery({
    queryKey: ['atlas', 'waqi-aqi', bucketKey, keyFp],
    queryFn: ({signal}) => fetchWaqiStations(bbox, token, signal),
    enabled: Boolean(enabled && token),
    staleTime: 10 * 60 * 1000,
    retry: shouldRetryOptionalLayer,
  });
}

export function useActiveFiresQuery(enabled: boolean) {
  const apiKey = useUserApiKeysStore((s) => s.keys.firms);
  const keyFp = apiKeyFingerprint(apiKey);
  return useQuery({
    queryKey: ['atlas', 'nasa-firms-fires', keyFp],
    queryFn: ({signal}) => fetchNasaFirmsFires(apiKey, signal),
    enabled: Boolean(enabled && apiKey),
    staleTime: 15 * 60 * 1000,
    retry: shouldRetryOptionalLayer,
  });
}

export function useEvChargersQuery(
  enabled: boolean,
  bbox: [number, number, number, number],
) {
  const apiKey = useUserApiKeysStore((s) => s.keys.openchargemap);
  const keyFp = apiKeyFingerprint(apiKey);
  const bucketKey = bbox.map((n) => Math.round(n * 2) / 2).join(',');
  return useQuery({
    queryKey: ['atlas', 'ev-chargers', bucketKey, keyFp],
    queryFn: ({signal}) => fetchEvChargers(bbox, apiKey, signal),
    enabled: Boolean(enabled && apiKey),
    staleTime: 20 * 60 * 1000,
    retry: shouldRetryOptionalLayer,
  });
}

export function useCountryMilitaryQuery(
  country: Pick<CountryProfile, 'cca2' | 'nameCommon'> | null,
  language: LanguageMode,
  enabled: boolean,
) {
  const iso2 = country?.cca2?.toUpperCase() ?? '';
  return useQuery({
    queryKey: ['atlas', 'country-military', iso2, language],
    queryFn: ({signal}) => fetchCountryMilitaryProfile(country!, language, signal),
    enabled: Boolean(enabled && country && iso2),
    staleTime: 6 * 60 * 60 * 1000,
    retry: 1,
  });
}

