import {z} from 'zod';
import {decodeDigitrafficEta} from '@/lib/maritime/ais-helpers';
import {fetchPublicJson} from '@/services/api/http-client';
import type {LiveVessel, StreamConnectionState} from '@/types/atlas';

export interface VesselStreamCallbacks {
  onStatus: (status: StreamConnectionState, message?: string) => void;
  onVessel: (vessel: LiveVessel) => void;
}

const DigitrafficLocationsSchema = z.object({
  features: z.array(
    z.object({
      mmsi: z.number(),
      geometry: z.object({
        coordinates: z.tuple([z.number(), z.number()]),
      }),
      properties: z.object({
        sog: z.number().nullish(),
        cog: z.number().nullish(),
        heading: z.number().nullish(),
        navStat: z.number().nullish(),
        timestampExternal: z.number().nullish(),
      }),
    }),
  ),
});

const DigitrafficVesselsSchema = z.array(
  z.object({
    mmsi: z.number(),
    name: z.string().nullish(),
    callSign: z.string().nullish(),
    destination: z.string().nullish(),
    draught: z.number().nullish(),
    eta: z.number().nullish(),
    imo: z.number().nullish(),
    shipType: z.number().nullish(),
    referencePointA: z.number().nullish(),
    referencePointB: z.number().nullish(),
    referencePointC: z.number().nullish(),
    referencePointD: z.number().nullish(),
  }),
);

/**
 * Fetches real live maritime AIS vessel positions + rich static profiles (name, IMO,
 * destination, ETA, ship type, length, beam, draught) from Finland's open CC BY 4.0
 * Digitraffic Marine API (CORS *, zero key).
 */
export async function fetchDigitrafficVessels(signal?: AbortSignal): Promise<LiveVessel[]> {
  const [locationsRes, metaRes] = await Promise.allSettled([
    fetchPublicJson({
      sourceId: 'digitraffic-ais',
      url: 'https://meri.digitraffic.fi/api/ais/v1/locations',
      schema: DigitrafficLocationsSchema,
      timeoutMs: 12_000,
      signal,
    }),
    fetchPublicJson({
      sourceId: 'digitraffic-vessels',
      url: 'https://meri.digitraffic.fi/api/ais/v1/vessels',
      schema: DigitrafficVesselsSchema,
      timeoutMs: 12_000,
      signal,
    }),
  ]);

  if (locationsRes.status === 'rejected') {
    throw locationsRes.reason;
  }

  const metaByMmsi = new Map<
    string,
    z.infer<typeof DigitrafficVesselsSchema>[number]
  >();
  if (metaRes.status === 'fulfilled') {
    for (const m of metaRes.value) {
      metaByMmsi.set(String(m.mmsi), m);
    }
  }

  const now = Date.now();
  return locationsRes.value.features
    .filter((f) => {
      const [lon, lat] = f.geometry.coordinates;
      return Number.isFinite(lat) && Number.isFinite(lon);
    })
    .slice(0, 320)
    .map((f) => {
      const mmsi = String(f.mmsi);
      const [lon, lat] = f.geometry.coordinates;
      const meta = metaByMmsi.get(mmsi);
      const rawHeading = f.properties.heading;
      const heading =
        typeof rawHeading === 'number' && rawHeading >= 0 && rawHeading < 360
          ? rawHeading
          : null;
      const lengthM =
        meta && typeof meta.referencePointA === 'number' && typeof meta.referencePointB === 'number'
          ? meta.referencePointA + meta.referencePointB
          : null;
      const beamM =
        meta && typeof meta.referencePointC === 'number' && typeof meta.referencePointD === 'number'
          ? meta.referencePointC + meta.referencePointD
          : null;
      const cleanName = meta?.name?.trim();
      const cleanDest = meta?.destination?.trim();
      const cleanCallSign = meta?.callSign?.trim();

      return {
        mmsi,
        name: cleanName && cleanName.length > 0 ? cleanName : `MMSI ${mmsi}`,
        lat,
        lon,
        sog: typeof f.properties.sog === 'number' ? f.properties.sog : null,
        cog:
          typeof f.properties.cog === 'number' && f.properties.cog < 360
            ? f.properties.cog
            : null,
        heading,
        shipTypeCode: meta?.shipType ?? null,
        shipType: null,
        navStatusCode:
          typeof f.properties.navStat === 'number' && f.properties.navStat < 15
            ? f.properties.navStat
            : null,
        destination: cleanDest && cleanDest.length > 0 ? cleanDest : null,
        eta: decodeDigitrafficEta(meta?.eta),
        imo: meta?.imo && meta.imo > 0 ? String(meta.imo) : null,
        callSign: cleanCallSign && cleanCallSign.length > 0 ? cleanCallSign : null,
        draughtM:
          meta && typeof meta.draught === 'number' && meta.draught > 0
            ? Number((meta.draught / 10).toFixed(1))
            : null,
        lengthM: lengthM && lengthM > 0 ? lengthM : null,
        beamM: beamM && beamM > 0 ? beamM : null,
        updatedAt:
          typeof f.properties.timestampExternal === 'number' &&
          f.properties.timestampExternal > 0
            ? f.properties.timestampExternal
            : now,
        source: 'digitraffic' as const,
      };
    });
}

/**
 * Clamps a viewport bounding box to <= 90 sq degrees so Open Waters anonymous
 * WebSocket subscriptions (limit: 100 sq deg) are always accepted.
 */
function clampBboxToLimit(bbox: [number, number, number, number]): [number, number, number, number] {
  const [south, west, north, east] = bbox;
  const centerLat = Math.max(-75, Math.min(75, (south + north) / 2));
  const centerLon = (west + east) / 2;
  const latSpan = Math.min(Math.max(1, Math.abs(north - south)), 8.5);
  const lonSpan = Math.min(Math.max(1, Math.abs(east - west)), 9.5);
  const clampedSouth = Number(Math.max(-85, centerLat - latSpan / 2).toFixed(3));
  const clampedNorth = Number(Math.min(85, centerLat + latSpan / 2).toFixed(3));
  const clampedWest = Number(Math.max(-180, centerLon - lonSpan / 2).toFixed(3));
  const clampedEast = Number(Math.min(180, centerLon + lonSpan / 2).toFixed(3));
  return [clampedSouth, clampedWest, clampedNorth, clampedEast];
}

function decodeWsEta(etaObj: unknown): string | null {
  if (!etaObj || typeof etaObj !== 'object') return null;
  const e = etaObj as Record<string, unknown>;
  const month = Number(e.Month);
  const day = Number(e.Day);
  const hour = Number(e.Hour);
  const minute = Number(e.Minute);
  if (
    !Number.isFinite(month) ||
    month < 1 ||
    month > 12 ||
    !Number.isFinite(day) ||
    day < 1 ||
    day > 31
  ) {
    return null;
  }
  const pad = (n: number) => String(Math.max(0, Math.min(59, Math.floor(n)))).padStart(2, '0');
  return `${pad(month)}-${pad(day)} ${pad(Number.isFinite(hour) ? hour : 0)}:${pad(Number.isFinite(minute) ? minute : 0)} UTC`;
}

/**
 * Connects directly from the browser to the open AIS WebSocket stream (wss://ais.openwaters.io/v1/stream).
 * Properly clamps bbox <= 100 sq deg and decodes real PositionReport + ShipStaticData message frames.
 */
export function openVesselStream(
  bbox: [number, number, number, number],
  callbacks: VesselStreamCallbacks,
): () => void {
  if (typeof WebSocket === 'undefined') {
    callbacks.onStatus('error', 'WebSocket is not supported in this browser.');
    return () => {};
  }

  let closedByUser = false;
  let ws: WebSocket | null = null;
  const staticCache = new Map<string, Partial<LiveVessel>>();

  try {
    callbacks.onStatus('connecting');
    ws = new WebSocket('wss://ais.openwaters.io/v1/stream');

    const timeout = globalThis.setTimeout(() => {
      if (ws && ws.readyState === WebSocket.CONNECTING) {
        callbacks.onStatus('error', 'AIS stream connection timed out.');
        ws.close();
      }
    }, 10_000);

    ws.onopen = () => {
      globalThis.clearTimeout(timeout);
      callbacks.onStatus('connected');
      const clamped = clampBboxToLimit(bbox);
      ws?.send(
        JSON.stringify({
          type: 'subscribe',
          bbox: [clamped],
        }),
      );
    };

    ws.onmessage = (event) => {
      try {
        const payload = JSON.parse(String(event.data)) as Record<string, unknown>;
        if (payload.type !== 'event') return;
        const mmsiRaw = payload.mmsi;
        if (!mmsiRaw) return;
        const mmsi = String(mmsiRaw);
        const msg = (payload.message ?? {}) as Record<string, unknown>;
        const msgType = String(payload.msg_type ?? '');

        if (msgType === 'ShipStaticData' || msgType === 'StaticDataReport') {
          const dim = (msg.Dimension ?? {}) as Record<string, unknown>;
          const a = typeof dim.A === 'number' ? dim.A : 0;
          const b = typeof dim.B === 'number' ? dim.B : 0;
          const c = typeof dim.C === 'number' ? dim.C : 0;
          const d = typeof dim.D === 'number' ? dim.D : 0;
          const rawName = typeof msg.Name === 'string' ? msg.Name.trim() : '';
          const rawDest = typeof msg.Destination === 'string' ? msg.Destination.trim() : '';
          const rawCall = typeof msg.CallSign === 'string' ? msg.CallSign.trim() : '';
          staticCache.set(mmsi, {
            ...(rawName ? {name: rawName} : {}),
            ...(rawDest ? {destination: rawDest} : {}),
            ...(rawCall ? {callSign: rawCall} : {}),
            ...(typeof msg.ImoNumber === 'number' && msg.ImoNumber > 0
              ? {imo: String(msg.ImoNumber)}
              : {}),
            ...(typeof msg.Type === 'number' && msg.Type > 0
              ? {shipTypeCode: msg.Type}
              : {}),
            ...(typeof msg.MaximumStaticDraught === 'number' && msg.MaximumStaticDraught > 0
              ? {draughtM: Number(msg.MaximumStaticDraught.toFixed(1))}
              : {}),
            ...(a + b > 0 ? {lengthM: a + b} : {}),
            ...(c + d > 0 ? {beamM: c + d} : {}),
            ...(decodeWsEta(msg.Eta) ? {eta: decodeWsEta(msg.Eta)} : {}),
          });
          return;
        }

        const lat = Number(payload.lat ?? msg.Latitude);
        const lon = Number(payload.lon ?? msg.Longitude);
        if (!Number.isFinite(lat) || !Number.isFinite(lon)) return;

        const rawHeading = typeof msg.TrueHeading === 'number' ? msg.TrueHeading : null;
        const heading =
          rawHeading !== null && rawHeading >= 0 && rawHeading < 360 ? rawHeading : null;
        const rawCog = typeof msg.Cog === 'number' ? msg.Cog : null;
        const cog = rawCog !== null && rawCog >= 0 && rawCog < 360 ? rawCog : null;
        const rawSog = typeof msg.Sog === 'number' ? msg.Sog : null;
        const navStatusCode =
          typeof msg.NavigationalStatus === 'number' && msg.NavigationalStatus < 15
            ? msg.NavigationalStatus
            : null;
        const eventTimeMs =
          typeof payload.time === 'string' ? Date.parse(payload.time) : Date.now();
        const cached = staticCache.get(mmsi);

        callbacks.onVessel({
          mmsi,
          name: cached?.name || `MMSI ${mmsi}`,
          lat,
          lon,
          sog: rawSog,
          cog,
          heading,
          shipTypeCode: cached?.shipTypeCode ?? null,
          shipType: null,
          navStatusCode,
          destination: cached?.destination ?? null,
          eta: cached?.eta ?? null,
          imo: cached?.imo ?? null,
          callSign: cached?.callSign ?? null,
          draughtM: cached?.draughtM ?? null,
          lengthM: cached?.lengthM ?? null,
          beamM: cached?.beamM ?? null,
          updatedAt: Number.isFinite(eventTimeMs) ? eventTimeMs : Date.now(),
          source: 'openwaters',
        });
      } catch {
        // Ignore malformed individual frames
      }
    };

    ws.onerror = () => {
      globalThis.clearTimeout(timeout);
      if (!closedByUser) {
        callbacks.onStatus('error', 'Live AIS WebSocket stream unavailable.');
      }
    };

    ws.onclose = () => {
      globalThis.clearTimeout(timeout);
      if (!closedByUser) {
        callbacks.onStatus('error', 'AIS stream disconnected.');
      }
    };
  } catch {
    callbacks.onStatus('error', 'Unable to open live AIS stream.');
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
