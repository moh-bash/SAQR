import {z} from 'zod';
import {fetchPublicJson} from '@/services/api/http-client';
import type {LiveAircraft} from '@/types/atlas';

const AdsbAircraftSchema = z.object({
  hex: z.string(),
  flight: z.string().nullish(),
  lat: z.number().nullish(),
  lon: z.number().nullish(),
  alt_baro: z.union([z.number(), z.string()]).nullish(),
  gs: z.number().nullish(),
  baro_rate: z.number().nullish(),
  geom_rate: z.number().nullish(),
  track: z.number().nullish(),
  squawk: z.string().nullish(),
  category: z.string().nullish(),
  t: z.string().nullish(),
  r: z.string().nullish(),
});

const AdsbResponseSchema = z.object({
  ac: z.array(AdsbAircraftSchema).nullish(),
});

function normalizeAdsbAircraft(
  data: z.infer<typeof AdsbResponseSchema>,
  source: 'adsb.fi' | 'adsb.lol',
): LiveAircraft[] {
  const now = Date.now();
  return (data.ac ?? [])
    .filter(
      (ac): ac is typeof ac & {lat: number; lon: number} =>
        typeof ac.lat === 'number' &&
        typeof ac.lon === 'number' &&
        Number.isFinite(ac.lat) &&
        Number.isFinite(ac.lon),
    )
    .slice(0, 350)
    .map((ac) => ({
      hex: ac.hex,
      callsign: (ac.flight ?? '').trim() || ac.hex.toUpperCase(),
      lat: ac.lat,
      lon: ac.lon,
      altitudeFt: typeof ac.alt_baro === 'number' ? Math.round(ac.alt_baro) : null,
      groundSpeedKt: typeof ac.gs === 'number' ? Math.round(ac.gs) : null,
      verticalRateFpm:
        typeof ac.baro_rate === 'number'
          ? Math.round(ac.baro_rate)
          : typeof ac.geom_rate === 'number'
            ? Math.round(ac.geom_rate)
            : null,
      trackDeg: typeof ac.track === 'number' && Number.isFinite(ac.track) ? ac.track : 0,
      squawk: ac.squawk ?? null,
      category: ac.category ?? null,
      aircraftType: ac.t ?? null,
      registration: ac.r ?? null,
      updatedAt: now,
      source,
    }));
}

interface FeedCandidate {
  sourceId: string;
  source: 'adsb.fi' | 'adsb.lol';
  url: string;
  timeoutMs: number;
}

function buildFeedCandidates(
  lat: number,
  lon: number,
  distNm: number,
  cacheBust?: number,
): FeedCandidate[] {
  const adsbFiUrl = `https://opendata.adsb.fi/api/v3/lat/${lat}/lon/${lon}/dist/${distNm}`;
  const adsbLolUrl = `https://api.adsb.lol/v2/lat/${lat}/lon/${lon}/dist/${distNm}`;
  const qs = cacheBust ? `&_t=${cacheBust}` : '';

  return [
    {sourceId: 'adsb-fi', source: 'adsb.fi', url: adsbFiUrl, timeoutMs: 4_500},
    {sourceId: 'adsb-lol', source: 'adsb.lol', url: adsbLolUrl, timeoutMs: 4_500},
    {
      sourceId: 'adsb-fi-cors',
      source: 'adsb.fi',
      url: `https://api.allorigins.win/raw?url=${encodeURIComponent(adsbFiUrl)}${qs}`,
      timeoutMs: 12_000,
    },
    {
      sourceId: 'adsb-lol-cors',
      source: 'adsb.lol',
      url: `https://api.allorigins.win/raw?url=${encodeURIComponent(adsbLolUrl)}${qs}`,
      timeoutMs: 12_000,
    },
  ];
}

/**
 * Fetches live ADS-B aircraft near the requested coordinates using verified open feeds.
 * Never fabricates or simulates aircraft positions.
 */
export async function fetchLiveAircraftAround(
  lat: number,
  lon: number,
  distNm = 250,
  signal?: AbortSignal,
  cacheBust?: number,
): Promise<LiveAircraft[]> {
  const safeLat = Number(Math.max(-85, Math.min(85, lat)).toFixed(2));
  const safeLon = Number(Math.max(-180, Math.min(180, lon)).toFixed(2));
  const safeDist = Math.max(50, Math.min(250, Math.round(distNm)));

  const candidates = buildFeedCandidates(safeLat, safeLon, safeDist, cacheBust);
  let lastError: unknown;

  for (const candidate of candidates) {
    if (signal?.aborted) {
      throw new DOMException('Aborted', 'AbortError');
    }
    try {
      const data = await fetchPublicJson({
        sourceId: candidate.sourceId,
        url: candidate.url,
        schema: AdsbResponseSchema,
        timeoutMs: candidate.timeoutMs,
        signal,
      });
      return normalizeAdsbAircraft(data, candidate.source);
    } catch (error) {
      lastError = error;
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error('Unable to load live ADS-B aircraft data.');
}
