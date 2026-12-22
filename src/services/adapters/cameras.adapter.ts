import {z} from 'zod';
import {fetchPublicJson} from '@/services/api/http-client';
import type {PublicCamera} from '@/types/atlas';

/**
 * Countries with verified keyless, CORS-open official public camera feeds.
 * All feeds are public municipal / DOT / open-data streams (zero unauthorized private cameras).
 */
export const CAMERA_SUPPORTED_COUNTRIES = [
  'US',
  'GB',
  'FI',
  'NO',
  'DE',
  'SG',
  'ID',
  'TH',
  'TW',
] as const;

export type CameraSupportedIso2 = (typeof CAMERA_SUPPORTED_COUNTRIES)[number];

export function isCameraCountrySupported(iso2: string | null | undefined): boolean {
  if (!iso2) return false;
  return (CAMERA_SUPPORTED_COUNTRIES as readonly string[]).includes(iso2.toUpperCase());
}

const STREAM_GEOJSON_URL =
  'https://raw.githubusercontent.com/william-ricchiuti/Live-Environment-Streams/main/streams.geojson';

const StreamGeoJsonSchema = z.object({
  type: z.literal('FeatureCollection'),
  features: z.array(
    z.object({
      geometry: z.object({
        type: z.literal('Point'),
        coordinates: z.tuple([z.number(), z.number()]),
      }),
      properties: z.object({
        name: z.string().nullish(),
        url: z.string().nullish(),
        country_code: z.string().nullish(),
        url_type: z.string().nullish(),
        status: z.string().nullish(),
        last_verified: z.string().nullish(),
        attribution: z.string().nullish(),
      }),
    }),
  ),
});

const TflJamCamSchema = z.array(
  z.object({
    id: z.string(),
    commonName: z.string().nullish(),
    lat: z.number().nullish(),
    lon: z.number().nullish(),
    additionalProperties: z
      .array(
        z.object({
          key: z.string(),
          value: z.string().nullish(),
          modified: z.string().nullish(),
        }),
      )
      .nullish(),
  }),
);

const DigitrafficCamSchema = z.object({
  dataUpdatedTime: z.string().nullish(),
  features: z.array(
    z.object({
      id: z.string(),
      geometry: z.object({
        coordinates: z.array(z.number()).min(2),
      }),
      properties: z.object({
        id: z.string().nullish(),
        name: z.string().nullish(),
        collectionStatus: z.string().nullish(),
        dataUpdatedTime: z.string().nullish(),
        presets: z
          .array(
            z.object({
              id: z.string(),
              inCollection: z.boolean().nullish(),
            }),
          )
          .nullish(),
      }),
    }),
  ),
});

const SingaporeTrafficSchema = z.object({
  items: z.array(
    z.object({
      timestamp: z.string().nullish(),
      cameras: z.array(
        z.object({
          camera_id: z.string(),
          timestamp: z.string().nullish(),
          image: z.string().nullish(),
          location: z
            .object({
              latitude: z.number(),
              longitude: z.number(),
            })
            .nullish(),
        }),
      ),
    }),
  ),
});

let cachedGeoJsonPromise: Promise<PublicCamera[]> | null = null;
let cachedGeoJsonAt = 0;

function sampleEvenly<T>(items: T[], limit: number): T[] {
  if (items.length <= limit) return items;
  const result: T[] = [];
  const step = items.length / limit;
  for (let i = 0; i < limit; i++) {
    result.push(items[Math.floor(i * step)]);
  }
  return result;
}

export function normalizeStreamGeoJson(
  data: z.infer<typeof StreamGeoJsonSchema>,
  iso2: string,
  limit = 60,
): PublicCamera[] {
  const target = iso2.toUpperCase();
  const matches: PublicCamera[] = [];

  data.features.forEach((f, idx) => {
    const code = f.properties.country_code?.toUpperCase();
    if (code !== target) return;
    if (f.properties.status && f.properties.status.toLowerCase() !== 'active') return;
    const url = f.properties.url?.trim();
    if (!url || !url.startsWith('https://')) return;
    const [lon, lat] = f.geometry.coordinates;
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) return;

    const rawType = (f.properties.url_type ?? '').toLowerCase();
    const kind: PublicCamera['kind'] =
      rawType === 'mp4'
        ? 'mp4'
        : rawType === 'mjpeg'
          ? 'mjpeg'
          : rawType === 'hls' || url.includes('.m3u8')
            ? 'hls'
            : 'image';

    matches.push({
      id: `les-${target}-${idx}`,
      name: f.properties.name?.trim() || `${target} Public Camera #${idx + 1}`,
      countryCode: target,
      lat,
      lon,
      kind,
      streamUrl: url,
      previewImageUrl: null,
      attribution: f.properties.attribution?.trim() || 'Live Environment Streams (CC BY 4.0)',
      updatedAt: f.properties.last_verified ?? null,
      sourceId: 'live-env-streams',
    });
  });

  return sampleEvenly(matches, limit);
}

export function normalizeTflJamCams(
  data: z.infer<typeof TflJamCamSchema>,
  limit = 60,
): PublicCamera[] {
  const active: PublicCamera[] = [];

  for (const item of data) {
    if (typeof item.lat !== 'number' || typeof item.lon !== 'number') continue;
    const props = item.additionalProperties ?? [];
    const available = props.find((p) => p.key === 'available')?.value;
    if (available && available !== 'true') continue;
    const imageUrl = props.find((p) => p.key === 'imageUrl')?.value?.trim() || null;
    const videoUrl = props.find((p) => p.key === 'videoUrl')?.value?.trim() || null;
    const modified = props.find((p) => p.key === 'videoUrl' || p.key === 'imageUrl')?.modified ?? null;
    const streamUrl = videoUrl || imageUrl;
    if (!streamUrl || !streamUrl.startsWith('https://')) continue;

    active.push({
      id: `tfl-${item.id}`,
      name: item.commonName?.trim() || item.id,
      countryCode: 'GB',
      lat: item.lat,
      lon: item.lon,
      kind: videoUrl ? 'mp4' : 'image',
      streamUrl,
      previewImageUrl: imageUrl,
      attribution: 'Transport for London (Open Data)',
      updatedAt: modified,
      sourceId: 'tfl-jamcams',
    });
  }

  return sampleEvenly(active, limit);
}

export function normalizeDigitrafficCams(
  data: z.infer<typeof DigitrafficCamSchema>,
  limit = 60,
): PublicCamera[] {
  const active: PublicCamera[] = [];

  for (const f of data.features) {
    if (f.properties.collectionStatus && f.properties.collectionStatus !== 'GATHERING') continue;
    const preset = f.properties.presets?.find((p) => p.inCollection !== false);
    if (!preset) continue;
    const [lon, lat] = f.geometry.coordinates;
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;
    const imgUrl = `https://weathercam.digitraffic.fi/${encodeURIComponent(preset.id)}.jpg`;

    active.push({
      id: `fi-${f.id}`,
      name: (f.properties.name ?? f.id).replace(/_/g, ' '),
      countryCode: 'FI',
      lat,
      lon,
      kind: 'image',
      streamUrl: imgUrl,
      previewImageUrl: imgUrl,
      attribution: 'Fintraffic / Digitraffic (CC BY 4.0)',
      updatedAt: f.properties.dataUpdatedTime ?? data.dataUpdatedTime ?? null,
      sourceId: 'digitraffic-weathercams',
    });
  }

  return sampleEvenly(active, limit);
}

export function normalizeSingaporeCams(
  data: z.infer<typeof SingaporeTrafficSchema>,
  limit = 60,
): PublicCamera[] {
  const item = data.items[0];
  if (!item) return [];
  const active: PublicCamera[] = [];

  for (const cam of item.cameras) {
    const img = cam.image?.trim();
    if (!img || !img.startsWith('https://') || !cam.location) continue;
    active.push({
      id: `sg-${cam.camera_id}`,
      name: `Singapore Traffic Cam ${cam.camera_id}`,
      countryCode: 'SG',
      lat: cam.location.latitude,
      lon: cam.location.longitude,
      kind: 'image',
      streamUrl: img,
      previewImageUrl: img,
      attribution: 'Singapore LTA (data.gov.sg)',
      updatedAt: cam.timestamp ?? item.timestamp ?? null,
      sourceId: 'sg-lta-traffic',
    });
  }

  return sampleEvenly(active, limit);
}

async function fetchAllGeoJsonStreams(signal?: AbortSignal): Promise<PublicCamera[]> {
  const now = Date.now();
  if (cachedGeoJsonPromise && now - cachedGeoJsonAt < 30 * 60 * 1000) {
    return cachedGeoJsonPromise;
  }

  cachedGeoJsonAt = now;
  cachedGeoJsonPromise = fetchPublicJson({
    sourceId: 'live-env-streams',
    url: STREAM_GEOJSON_URL,
    schema: StreamGeoJsonSchema,
    timeoutMs: 14_000,
    signal,
  })
    .then((data) => {
      const all: PublicCamera[] = [];
      for (const code of ['US', 'ID', 'TH', 'NO', 'TW', 'DE'] as const) {
        all.push(...normalizeStreamGeoJson(data, code, 60));
      }
      return all;
    })
    .catch((err) => {
      cachedGeoJsonPromise = null;
      throw err;
    });

  return cachedGeoJsonPromise;
}

/**
 * Fetches verified official, keyless, CORS-open public cameras for a given country ISO2 code.
 * Never returns unauthorized private feeds or fabricated cameras.
 */
export async function fetchCountryCameras(
  iso2: string,
  signal?: AbortSignal,
): Promise<PublicCamera[]> {
  const code = iso2.trim().toUpperCase();
  if (!isCameraCountrySupported(code)) {
    return [];
  }

  if (code === 'GB') {
    const data = await fetchPublicJson({
      sourceId: 'tfl-jamcams',
      url: 'https://api.tfl.gov.uk/Place/Type/JamCam',
      schema: TflJamCamSchema,
      timeoutMs: 12_000,
      signal,
    });
    return normalizeTflJamCams(data, 60);
  }

  if (code === 'FI') {
    const data = await fetchPublicJson({
      sourceId: 'digitraffic-weathercams',
      url: 'https://tie.digitraffic.fi/api/weathercam/v1/stations',
      schema: DigitrafficCamSchema,
      timeoutMs: 12_000,
      signal,
    });
    return normalizeDigitrafficCams(data, 60);
  }

  if (code === 'SG') {
    const data = await fetchPublicJson({
      sourceId: 'sg-lta-traffic',
      url: 'https://api.data.gov.sg/v1/transport/traffic-images',
      schema: SingaporeTrafficSchema,
      timeoutMs: 10_000,
      signal,
    });
    return normalizeSingaporeCams(data, 60);
  }

  const all = await fetchAllGeoJsonStreams(signal);
  return all.filter((c) => c.countryCode === code);
}
