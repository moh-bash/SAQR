import {z} from 'zod';
import type {
  ActiveFirePoint,
  EvChargerStation,
  LiveVessel,
  OwmTileMode,
  StreamConnectionState,
  WaqiStationPoint,
} from '@/types/atlas';

/* -------------------------------------------------------------------------- */
/* Structured Error & Rate-Limit Classification                               */
/* -------------------------------------------------------------------------- */

export type OptionalLayerErrorKind = 'invalid-key' | 'rate-limited' | 'network';

export class OptionalLayerError extends Error {
  readonly kind: OptionalLayerErrorKind;
  readonly status?: number;
  readonly retryAfterSeconds?: number;

  constructor(
    kind: OptionalLayerErrorKind,
    message: string,
    options?: {status?: number; retryAfterSeconds?: number},
  ) {
    super(message);
    this.name = 'OptionalLayerError';
    this.kind = kind;
    this.status = options?.status;
    this.retryAfterSeconds = options?.retryAfterSeconds;
  }
}

export function parseRetryAfterHeader(value: string | null): number | undefined {
  if (!value) return undefined;
  const trimmed = value.trim();
  const numeric = Number(trimmed);
  if (Number.isFinite(numeric) && numeric >= 0) {
    return Math.ceil(numeric);
  }
  const parsedDate = Date.parse(trimmed);
  if (!Number.isNaN(parsedDate)) {
    const diffSec = Math.ceil((parsedDate - Date.now()) / 1000);
    return diffSec > 0 ? diffSec : undefined;
  }
  return undefined;
}

export function classifyOptionalLayerMessage(message: string): OptionalLayerErrorKind {
  if (/invalid\s*(api\s*)?key|invalid\s*map_key|invalid\s*token|unauthorized|forbidden|bad\s*key/i.test(message)) {
    return 'invalid-key';
  }
  if (/quota|rate\s*limit|exceeded|too\s*many\s*requests|over\s*limit/i.test(message)) {
    return 'rate-limited';
  }
  return 'network';
}

function classifyHttpResponse(provider: string, res: Response, bodyText = ''): OptionalLayerError {
  if (res.status === 401 || res.status === 403) {
    return new OptionalLayerError('invalid-key', `${provider}: invalid or unauthorized API key (${res.status})`, {
      status: res.status,
    });
  }
  if (res.status === 429) {
    const retryAfterSeconds = parseRetryAfterHeader(res.headers.get('retry-after'));
    return new OptionalLayerError('rate-limited', `${provider}: rate limit or quota exceeded (429)`, {
      status: 429,
      retryAfterSeconds,
    });
  }
  const textKind = classifyOptionalLayerMessage(bodyText);
  if (textKind !== 'network') {
    return new OptionalLayerError(textKind, `${provider}: ${bodyText.slice(0, 120)}`, {
      status: res.status,
    });
  }
  return new OptionalLayerError('network', `${provider} request failed (${res.status})`, {
    status: res.status,
  });
}

/* -------------------------------------------------------------------------- */
/* Keyless Static Tile URLs                                                   */
/* -------------------------------------------------------------------------- */

export const KEYLESS_TILE_URLS = {
  seamap: 'https://tiles.openseamap.org/seamark/{z}/{x}/{y}.png',
  railways: 'https://tiles.openrailwaymap.org/standard/{z}/{x}/{y}.png',
  topo: 'https://a.tile.opentopomap.org/{z}/{x}/{y}.png',
  awsTerrainDem: 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png',
  nightLights:
    'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/VIIRS_Black_Marble/default/2016-01-01/GoogleMapsCompatible_Level8/{z}/{y}/{x}.png',
} as const;

/* -------------------------------------------------------------------------- */
/* Optional Key: OpenWeatherMap Live Tiles                                    */
/* -------------------------------------------------------------------------- */

export function buildOwmTileUrl(mode: OwmTileMode, apiKey: string): string {
  return `https://tile.openweathermap.org/map/${mode}/{z}/{x}/{y}.png?appid=${encodeURIComponent(apiKey.trim())}`;
}

/* -------------------------------------------------------------------------- */
/* Optional Key: WAQI / AQICN Global Air Quality Stations                     */
/* -------------------------------------------------------------------------- */

const WaqiResponseSchema = z.object({
  status: z.string(),
  data: z.array(
    z.object({
      lat: z.number(),
      lon: z.number(),
      uid: z.union([z.number(), z.string()]),
      aqi: z.union([z.string(), z.number()]),
      station: z.object({name: z.string().nullish()}).nullish(),
    }),
  ),
});

export async function fetchWaqiStations(
  bbox: [number, number, number, number],
  token: string,
  signal?: AbortSignal,
): Promise<WaqiStationPoint[]> {
  const [south, west, north, east] = bbox;
  const latlng = `${south.toFixed(2)},${west.toFixed(2)},${north.toFixed(2)},${east.toFixed(2)}`;
  const url = `https://api.waqi.info/v2/map/bounds/?latlng=${encodeURIComponent(latlng)}&networks=all&token=${encodeURIComponent(token.trim())}`;
  const res = await fetch(url, {signal, mode: 'cors'});
  if (!res.ok) {
    const bodyText = await res.text().catch(() => '');
    throw classifyHttpResponse('WAQI', res, bodyText);
  }
  const raw = (await res.json()) as {status?: string; data?: unknown};
  if (raw?.status === 'error') {
    const errMsg = typeof raw.data === 'string' ? raw.data : 'WAQI API error';
    throw new OptionalLayerError(classifyOptionalLayerMessage(errMsg), `WAQI: ${errMsg}`);
  }
  const parsed = WaqiResponseSchema.safeParse(raw);
  if (!parsed.success || parsed.data.status !== 'ok') return [];

  const out: WaqiStationPoint[] = [];
  for (const row of parsed.data.data) {
    const aqi = Number(row.aqi);
    if (!Number.isFinite(aqi) || !Number.isFinite(row.lat) || !Number.isFinite(row.lon)) continue;
    out.push({
      id: String(row.uid),
      name: row.station?.name?.trim() || `Station ${row.uid}`,
      lat: row.lat,
      lon: row.lon,
      aqi,
    });
  }
  return out.slice(0, 350);
}

/* -------------------------------------------------------------------------- */
/* Optional Key: NASA FIRMS Active Wildfires (VIIRS CSV)                      */
/* -------------------------------------------------------------------------- */

export function parseFirmsCsv(csvText: string, maxItems = 600): ActiveFirePoint[] {
  const lines = csvText.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) return [];

  const headers = lines[0].split(',').map((h) => h.trim().toLowerCase());
  const idxLat = headers.indexOf('latitude');
  const idxLon = headers.indexOf('longitude');
  const idxBright = headers.indexOf('bright_ti4') !== -1 ? headers.indexOf('bright_ti4') : headers.indexOf('brightness');
  const idxFrp = headers.indexOf('frp');
  const idxDate = headers.indexOf('acq_date');
  const idxTime = headers.indexOf('acq_time');
  const idxConf = headers.indexOf('confidence');

  if (idxLat === -1 || idxLon === -1) return [];

  const parsed: ActiveFirePoint[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split(',');
    const lat = Number(cols[idxLat]);
    const lon = Number(cols[idxLon]);
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) {
      continue;
    }
    const brightness = idxBright !== -1 ? Number(cols[idxBright]) : 0;
    const frp = idxFrp !== -1 ? Number(cols[idxFrp]) : 0;
    parsed.push({
      id: `fire-${i}-${lat.toFixed(2)}-${lon.toFixed(2)}`,
      lat,
      lon,
      brightness: Number.isFinite(brightness) ? brightness : 0,
      frp: Number.isFinite(frp) ? frp : 0,
      acqDate: idxDate !== -1 ? (cols[idxDate]?.trim() ?? '') : '',
      acqTime: idxTime !== -1 ? (cols[idxTime]?.trim() ?? '') : '',
      confidence: idxConf !== -1 ? (cols[idxConf]?.trim() ?? '') : '',
    });
  }

  // Sort by highest Fire Radiative Power so major blazes always stay visible
  parsed.sort((a, b) => b.frp - a.frp);
  return parsed.slice(0, maxItems);
}

export async function fetchNasaFirmsFires(
  apiKey: string,
  signal?: AbortSignal,
): Promise<ActiveFirePoint[]> {
  const url = `https://firms.modaps.eosdis.nasa.gov/api/area/csv/${encodeURIComponent(apiKey.trim())}/VIIRS_SNPP_NRT/world/1`;
  const res = await fetch(url, {signal, mode: 'cors'});
  if (!res.ok) {
    const bodyText = await res.text().catch(() => '');
    throw classifyHttpResponse('NASA FIRMS', res, bodyText);
  }
  const text = await res.text();
  // NASA FIRMS sometimes returns HTTP 200 with a plain-text error instead of CSV
  const firstLine = text.trim().split(/\r?\n/)[0] ?? '';
  if (firstLine && !/latitude/i.test(firstLine)) {
    const textKind = classifyOptionalLayerMessage(firstLine);
    if (textKind !== 'network') {
      throw new OptionalLayerError(textKind, `NASA FIRMS: ${firstLine.slice(0, 120)}`);
    }
  }
  return parseFirmsCsv(text, 600);
}

/* -------------------------------------------------------------------------- */
/* Optional Key: OpenChargeMap EV Charging Stations                           */
/* -------------------------------------------------------------------------- */

const EvPoiSchema = z.array(
  z.object({
    ID: z.number(),
    AddressInfo: z
      .object({
        Title: z.string().nullish(),
        AddressLine1: z.string().nullish(),
        Town: z.string().nullish(),
        Latitude: z.number().nullish(),
        Longitude: z.number().nullish(),
      })
      .nullish(),
    OperatorInfo: z.object({Title: z.string().nullish()}).nullish(),
    NumberOfPoints: z.number().nullish(),
    Connections: z
      .array(z.object({PowerKW: z.number().nullish()}))
      .nullish(),
  }),
);

export async function fetchEvChargers(
  bbox: [number, number, number, number],
  apiKey: string,
  signal?: AbortSignal,
): Promise<EvChargerStation[]> {
  const [south, west, north, east] = bbox;
  const boundingbox = `(${south.toFixed(2)},${west.toFixed(2)}),(${north.toFixed(2)},${east.toFixed(2)})`;
  const url =
    `https://api.openchargemap.io/v3/poi/?output=json&maxresults=180&compact=true&verbose=false` +
    `&boundingbox=${encodeURIComponent(boundingbox)}&key=${encodeURIComponent(apiKey.trim())}`;
  const res = await fetch(url, {signal, mode: 'cors'});
  if (!res.ok) {
    const bodyText = await res.text().catch(() => '');
    throw classifyHttpResponse('OpenChargeMap', res, bodyText);
  }
  const parsed = EvPoiSchema.safeParse(await res.json());
  if (!parsed.success) return [];

  const out: EvChargerStation[] = [];
  for (const poi of parsed.data) {
    const lat = poi.AddressInfo?.Latitude;
    const lon = poi.AddressInfo?.Longitude;
    if (typeof lat !== 'number' || typeof lon !== 'number') continue;
    const powers = (poi.Connections ?? [])
      .map((c) => c.PowerKW)
      .filter((p): p is number => typeof p === 'number' && p > 0);
    out.push({
      id: String(poi.ID),
      title: poi.AddressInfo?.Title?.trim() || `EV Station #${poi.ID}`,
      lat,
      lon,
      address: [poi.AddressInfo?.AddressLine1, poi.AddressInfo?.Town].filter(Boolean).join(', ') || null,
      numPoints: poi.NumberOfPoints ?? null,
      maxPowerKw: powers.length > 0 ? Math.max(...powers) : null,
      operator: poi.OperatorInfo?.Title?.trim() || null,
    });
  }
  return out;
}

/* -------------------------------------------------------------------------- */
/* Optional Key: AISStream.io Global Live Ships WebSocket                     */
/* -------------------------------------------------------------------------- */

export function openAisStreamWithKey(
  bbox: [number, number, number, number],
  apiKey: string,
  callbacks: {
    onStatus: (status: StreamConnectionState, message?: string) => void;
    onVessel: (vessel: LiveVessel) => void;
  },
): () => void {
  if (typeof WebSocket === 'undefined') {
    callbacks.onStatus('error', 'WebSocket not supported.');
    return () => {};
  }

  let closedByUser = false;
  let ws: WebSocket | null = null;
  const [south, west, north, east] = bbox;

  try {
    callbacks.onStatus('connecting', 'AISStream.io');
    ws = new WebSocket('wss://stream.aisstream.io/v0/stream');
    ws.onopen = () => {
      callbacks.onStatus('connected', 'AISStream.io');
      ws?.send(
        JSON.stringify({
          APIKey: apiKey.trim(),
          BoundingBoxes: [
            [
              [Math.max(-85, south), Math.max(-180, west)],
              [Math.min(85, north), Math.min(180, east)],
            ],
          ],
          FilterMessageTypes: ['PositionReport'],
        }),
      );
    };

    ws.onmessage = (event) => {
      try {
        const payload = JSON.parse(String(event.data)) as Record<string, unknown>;
        if (typeof payload.error === 'string' && payload.error.trim()) {
          const errKind = classifyOptionalLayerMessage(payload.error);
          const label =
            errKind === 'invalid-key'
              ? 'AISStream.io: invalid API key'
              : errKind === 'rate-limited'
                ? 'AISStream.io: rate limit / quota exceeded'
                : `AISStream.io: ${payload.error}`;
          callbacks.onStatus('error', label);
          return;
        }
        if (payload.MessageType !== 'PositionReport') return;
        const meta = (payload.MetaData ?? {}) as Record<string, unknown>;
        const msgWrapper = (payload.Message ?? {}) as Record<string, unknown>;
        const pos = (msgWrapper.PositionReport ?? {}) as Record<string, unknown>;
        const mmsi = meta.MMSI ? String(meta.MMSI) : '';
        const lat = Number(meta.latitude ?? pos.Latitude);
        const lon = Number(meta.longitude ?? pos.Longitude);
        if (!mmsi || !Number.isFinite(lat) || !Number.isFinite(lon)) return;
        const nameRaw = typeof meta.ShipName === 'string' ? meta.ShipName.trim() : '';
        callbacks.onVessel({
          mmsi,
          name: nameRaw || `MMSI ${mmsi}`,
          lat,
          lon,
          sog: typeof pos.Sog === 'number' ? pos.Sog : null,
          cog: typeof pos.Cog === 'number' && pos.Cog < 360 ? pos.Cog : null,
          heading: typeof pos.TrueHeading === 'number' && pos.TrueHeading < 360 ? pos.TrueHeading : null,
          shipTypeCode: null,
          shipType: null,
          navStatusCode: typeof pos.NavigationalStatus === 'number' && pos.NavigationalStatus < 15 ? pos.NavigationalStatus : null,
          destination: null,
          eta: null,
          imo: null,
          callSign: null,
          draughtM: null,
          lengthM: null,
          beamM: null,
          updatedAt: Date.now(),
          source: 'openwaters',
        });
      } catch {
        // Ignore individual malformed frames
      }
    };

    ws.onerror = () => {
      if (!closedByUser) callbacks.onStatus('error', 'AISStream.io error');
    };
    ws.onclose = () => {
      if (!closedByUser) callbacks.onStatus('error', 'AISStream.io closed');
    };
  } catch {
    callbacks.onStatus('error', 'AISStream.io unavailable');
  }

  return () => {
    closedByUser = true;
    try {
      ws?.close();
    } catch {
      // Ignore close error
    }
  };
}
