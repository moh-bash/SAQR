import {z} from 'zod';
import {fetchPublicJson} from '@/services/api/http-client';
import type {RadioStation} from '@/types/atlas';

const RadioStationRawSchema = z.object({
  stationuuid: z.string(),
  name: z.string(),
  url: z.string().optional(),
  url_resolved: z.string().optional(),
  homepage: z.string().optional(),
  favicon: z.string().optional(),
  tags: z.string().optional(),
  country: z.string().optional(),
  countrycode: z.string().optional(),
  state: z.string().optional(),
  language: z.string().optional(),
  codec: z.string().optional(),
  bitrate: z.number().optional(),
  votes: z.number().optional(),
  clickcount: z.number().optional(),
  geo_lat: z.number().nullable().optional(),
  geo_long: z.number().nullable().optional(),
});

const RadioStationsSchema = z.array(RadioStationRawSchema);

const RADIO_BROWSER_MIRRORS = [
  'https://de1.api.radio-browser.info',
  'https://at1.api.radio-browser.info',
  'https://nl1.api.radio-browser.info',
];

function normalizeStation(raw: z.infer<typeof RadioStationRawSchema>): RadioStation | null {
  const streamUrl = (raw.url_resolved || raw.url || '').trim();
  if (!streamUrl || !streamUrl.startsWith('http')) {
    return null;
  }

  return {
    stationuuid: raw.stationuuid,
    name: raw.name.trim() || 'Unnamed Station',
    url: raw.url ?? streamUrl,
    urlResolved: streamUrl,
    homepage: raw.homepage ?? '',
    favicon: raw.favicon ?? '',
    tags: raw.tags
      ? raw.tags
          .split(',')
          .map((tag) => tag.trim())
          .filter(Boolean)
          .slice(0, 4)
      : [],
    country: raw.country ?? '',
    countrycode: raw.countrycode ?? '',
    state: raw.state ?? '',
    language: raw.language ?? '',
    codec: raw.codec ?? '',
    bitrate: raw.bitrate ?? 0,
    votes: raw.votes ?? 0,
    clickcount: raw.clickcount ?? 0,
    geoLat: typeof raw.geo_lat === 'number' && Number.isFinite(raw.geo_lat) ? raw.geo_lat : null,
    geoLng: typeof raw.geo_long === 'number' && Number.isFinite(raw.geo_long) ? raw.geo_long : null,
  };
}

async function fetchFromRadioMirrors(path: string, signal?: AbortSignal): Promise<RadioStation[]> {
  let lastError: unknown;
  for (const base of RADIO_BROWSER_MIRRORS) {
    try {
      const raw = await fetchPublicJson({
        sourceId: 'radio-browser',
        url: `${base}${path}`,
        schema: RadioStationsSchema,
        timeoutMs: 10_000,
        signal,
      });
      return raw
        .map(normalizeStation)
        .filter((item): item is RadioStation => item !== null);
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError instanceof Error ? lastError : new Error('Unable to reach Radio Browser mirrors.');
}

export function fetchStationsByCountry(
  iso2: string,
  limit = 25,
  signal?: AbortSignal,
): Promise<RadioStation[]> {
  const code = encodeURIComponent(iso2.toUpperCase());
  return fetchFromRadioMirrors(
    `/json/stations/bycountrycodeexact/${code}?limit=${limit}&order=clickcount&reverse=true&hidebroken=true`,
    signal,
  );
}

export function fetchGlobalMappedStations(
  limit = 220,
  signal?: AbortSignal,
): Promise<RadioStation[]> {
  return fetchFromRadioMirrors(
    `/json/stations/search?has_geo_info=true&hidebroken=true&order=clickcount&reverse=true&limit=${limit}`,
    signal,
  );
}
