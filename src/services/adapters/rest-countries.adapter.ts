import {z} from 'zod';
import {fetchPublicJson} from '@/services/api/http-client';
import type {CountryProfile} from '@/types/atlas';

const CountryRawSchema = z.object({
  name: z.object({
    common: z.string(),
    official: z.string(),
  }),
  translations: z
    .record(
      z.string(),
      z.object({
        official: z.string().nullish(),
        common: z.string().nullish(),
      }),
    )
    .nullish(),
  cca2: z.string(),
  cca3: z.string(),
  ccn3: z.string().nullish(),
  independent: z.boolean().nullish(),
  unMember: z.boolean().nullish(),
  currencies: z
    .record(
      z.string(),
      z.object({
        name: z.string().nullish(),
        symbol: z.string().nullish(),
      }),
    )
    .nullish(),
  capital: z.array(z.string()).nullish(),
  region: z.string().nullish(),
  subregion: z.string().nullish(),
  languages: z.record(z.string(), z.string()).nullish(),
  latlng: z.array(z.number()).nullish(),
  borders: z.array(z.string()).nullish(),
  area: z.number().nullish(),
  population: z.number().nullish(),
  timezones: z.array(z.string()).nullish(),
  landlocked: z.boolean().nullish(),
  tld: z.array(z.string()).nullish(),
  cioc: z.string().nullish(),
  idd: z
    .object({
      root: z.string().nullish(),
      suffixes: z.array(z.string()).nullish(),
    })
    .nullish(),
  demonyms: z
    .record(
      z.string(),
      z.object({
        m: z.string().nullish(),
        f: z.string().nullish(),
      }),
    )
    .nullish(),
});

const CountriesArraySchema = z.array(CountryRawSchema);

const WorldBankPopEntrySchema = z.object({
  countryiso3code: z.string().nullish(),
  country: z.object({id: z.string().nullish()}).nullish(),
  value: z.number().nullish(),
});

const WorldBankPopResponseSchema = z.tuple([
  z.unknown(),
  z.array(WorldBankPopEntrySchema).nullish(),
]);

function normalizeCountry(
  raw: z.infer<typeof CountryRawSchema>,
  popByIso3: Map<string, number>,
  popByIso2: Map<string, number>,
): CountryProfile {
  const lat = raw.latlng?.[0] ?? 0;
  const lng = raw.latlng?.[1] ?? 0;
  const arabicCommon = raw.translations?.ara?.common ?? null;
  const iso2Lower = raw.cca2.toLowerCase();
  const ccn3Normalized = raw.ccn3 ? raw.ccn3.trim().padStart(3, '0') : '';
  const population =
    raw.population ??
    popByIso3.get(raw.cca3.toUpperCase()) ??
    popByIso2.get(raw.cca2.toUpperCase()) ??
    0;

  return {
    cca2: raw.cca2,
    cca3: raw.cca3,
    ccn3: ccn3Normalized,
    nameCommon: raw.name.common,
    nameOfficial: raw.name.official,
    nameArabic: arabicCommon || raw.name.common,
    capital: raw.capital ?? [],
    region: raw.region ?? 'Other',
    subregion: raw.subregion ?? '',
    population,
    area: raw.area ?? 0,
    languages: raw.languages ? Object.values(raw.languages) : [],
    currencies: raw.currencies
      ? Object.entries(raw.currencies).map(([code, meta]) => ({
          code,
          name: meta.name ?? code,
          symbol: meta.symbol ?? '',
        }))
      : [],
    timezones: raw.timezones ?? [],
    latlng: [lat, lng],
    borders: raw.borders ?? [],
    flagPng: iso2Lower ? `https://flagcdn.com/w160/${iso2Lower}.png` : '',
    flagSvg: iso2Lower ? `https://flagcdn.com/${iso2Lower}.svg` : '',
    flagAlt: raw.name.common,
    independent: Boolean(raw.independent),
    unMember: Boolean(raw.unMember),
    landlocked: Boolean(raw.landlocked),
    callingCodes: raw.idd?.root
      ? raw.idd.suffixes && raw.idd.suffixes.length > 0
        ? raw.idd.suffixes.slice(0, 3).map((suf) => `${raw.idd!.root}${suf}`)
        : [raw.idd.root]
      : [],
    tld: raw.tld ?? [],
    cioc: raw.cioc ?? '',
    demonym: raw.demonyms?.eng?.m ?? '',
    googleMapsUrl: `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=5/${lat}/${lng}`,
  };
}

const COUNTRIES_CACHE_KEY = 'saqr:countries:cache:v1';

function readCountriesCache(): CountryProfile[] | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(COUNTRIES_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) && parsed.length > 50 ? (parsed as CountryProfile[]) : null;
  } catch {
    return null;
  }
}

function writeCountriesCache(list: CountryProfile[]): void {
  try {
    if (typeof localStorage === 'undefined' || list.length < 50) return;
    localStorage.setItem(COUNTRIES_CACHE_KEY, JSON.stringify(list));
  } catch {
    // Ignore storage quota errors
  }
}

/**
 * Loads country metadata from the CORS-enabled open dataset mledoze/countries
 * and enriches live population from the World Bank Open Data API (SP.POP.TOTL).
 * Falls back cleanly to cached localStorage snapshot for offline/PWA resilience.
 */
export async function fetchAllCountries(signal?: AbortSignal): Promise<CountryProfile[]> {
  const [countriesResult, populationResult] = await Promise.allSettled([
    fetchPublicJson({
      sourceId: 'rest-countries',
      url: 'https://raw.githubusercontent.com/mledoze/countries/master/countries.json',
      schema: CountriesArraySchema,
      timeoutMs: 15_000,
      signal,
    }),
    fetchPublicJson({
      sourceId: 'world-bank-population',
      url: 'https://api.worldbank.org/v2/country/all/indicator/SP.POP.TOTL?format=json&mrv=1&per_page=300',
      schema: WorldBankPopResponseSchema,
      timeoutMs: 10_000,
      signal,
    }),
  ]);

  if (countriesResult.status === 'rejected') {
    const cached = readCountriesCache();
    if (cached) return cached;
    throw countriesResult.reason;
  }

  const popByIso3 = new Map<string, number>();
  const popByIso2 = new Map<string, number>();
  if (populationResult.status === 'fulfilled') {
    for (const row of populationResult.value[1] ?? []) {
      if (typeof row.value === 'number' && Number.isFinite(row.value)) {
        if (row.countryiso3code) popByIso3.set(row.countryiso3code.toUpperCase(), row.value);
        if (row.country?.id) popByIso2.set(row.country.id.toUpperCase(), row.value);
      }
    }
  }

  const normalized = countriesResult.value
    .map((raw) => normalizeCountry(raw, popByIso3, popByIso2))
    .sort((a, b) => a.nameCommon.localeCompare(b.nameCommon));

  writeCountriesCache(normalized);
  return normalized;
}
