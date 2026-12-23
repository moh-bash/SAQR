import * as satellite from 'satellite.js';
import {z} from 'zod';
import {fetchPublicJson} from '@/services/api/http-client';
import type {SatelliteState} from '@/types/atlas';

const TleMemberSchema = z.object({
  satelliteId: z.number(),
  name: z.string(),
  date: z.string().nullish(),
  line1: z.string(),
  line2: z.string(),
});

const TleSearchSchema = z.object({
  member: z.array(TleMemberSchema),
});

const IssPositionSchema = z.object({
  id: z.number(),
  name: z.string(),
  latitude: z.number(),
  longitude: z.number(),
  altitude: z.number(),
  velocity: z.number(),
  visibility: z.string(),
  footprint: z.number(),
  timestamp: z.number(),
});

const IssTrackSchema = z.array(
  z.object({
    latitude: z.number(),
    longitude: z.number(),
    timestamp: z.number(),
  }),
);

/**
 * Splits an ordered array of [lon, lat] points whenever the track crosses
 * the +/-180° antimeridian so MapLibre never draws a horizontal line across the globe.
 */
export function splitTrackAtAntimeridian(
  points: Array<[number, number]>,
): Array<Array<[number, number]>> {
  const segments: Array<Array<[number, number]>> = [];
  let current: Array<[number, number]> = [];

  for (const pt of points) {
    if (current.length > 0) {
      const prevLon = current[current.length - 1][0];
      if (Math.abs(pt[0] - prevLon) > 180) {
        if (current.length >= 2) segments.push(current);
        current = [];
      }
    }
    current.push(pt);
  }
  if (current.length >= 2) segments.push(current);
  return segments;
}

function classifySatellite(name: string, id: number): SatelliteState['category'] {
  const upper = name.toUpperCase();
  if (id === 25544 || upper.includes('ISS')) return 'iss';
  if (id === 20580 || upper.includes('HST') || upper.includes('HUBBLE')) return 'telescope';
  if (upper.includes('STARLINK')) return 'starlink';
  if (upper.includes('CSS') || upper.includes('TIANGONG')) return 'station';
  return 'other';
}

export function propagateTle(
  id: number,
  name: string,
  tle1: string,
  tle2: string,
  now: Date = new Date(),
  includeTrack = false,
): SatelliteState | null {
  try {
    const satrec = satellite.twoline2satrec(tle1, tle2);
    const pv = satellite.propagate(satrec, now);
    if (!pv || typeof pv.position === 'boolean' || !pv.position) return null;

    const gmst = satellite.gstime(now);
    const geo = satellite.eciToGeodetic(pv.position, gmst);
    const lat = satellite.degreesLat(geo.latitude);
    const lon = satellite.degreesLong(geo.longitude);
    const altitudeKm = geo.height;

    if (!Number.isFinite(lat) || !Number.isFinite(lon) || !Number.isFinite(altitudeKm)) {
      return null;
    }

    let velocityKmh = 27_500;
    if (pv.velocity && typeof pv.velocity !== 'boolean') {
      const speedKmSec = Math.sqrt(
        pv.velocity.x * pv.velocity.x +
          pv.velocity.y * pv.velocity.y +
          pv.velocity.z * pv.velocity.z,
      );
      if (Number.isFinite(speedKmSec)) velocityKmh = speedKmSec * 3600;
    }

    const earthRadiusKm = 6371;
    const horizonAngle = Math.acos(earthRadiusKm / (earthRadiusKm + Math.max(100, altitudeKm)));
    const footprintKm = 2 * earthRadiusKm * horizonAngle;

    let trackSegments: Array<Array<[number, number]>> = [];
    if (includeTrack) {
      const rawPoints: Array<[number, number]> = [];
      for (let min = -20; min <= 90; min += 3) {
        const t = new Date(now.getTime() + min * 60_000);
        const tpv = satellite.propagate(satrec, t);
        if (!tpv || typeof tpv.position === 'boolean' || !tpv.position) continue;
        const tgmst = satellite.gstime(t);
        const tgeo = satellite.eciToGeodetic(tpv.position, tgmst);
        const tlat = satellite.degreesLat(tgeo.latitude);
        const tlon = satellite.degreesLong(tgeo.longitude);
        if (Number.isFinite(tlat) && Number.isFinite(tlon)) {
          rawPoints.push([tlon, tlat]);
        }
      }
      trackSegments = splitTrackAtAntimeridian(rawPoints);
    }

    return {
      id,
      name: name.trim(),
      category: classifySatellite(name, id),
      lat,
      lon,
      altitudeKm,
      velocityKmh,
      visibility: 'orbital',
      footprintKm: Number.isFinite(footprintKm) ? footprintKm : 4400,
      timestamp: Math.floor(now.getTime() / 1000),
      tle1,
      tle2,
      trackSegments,
    };
  } catch {
    return null;
  }
}

export async function fetchActiveSatellitesCatalog(
  signal?: AbortSignal,
): Promise<SatelliteState[]> {
  const [popular, hubble, starlink] = await Promise.all([
    fetchPublicJson({
      sourceId: 'tle-api-satellites',
      url: 'https://tle.ivanstanojevic.me/api/tle/?page-size=12&sort=popularity',
      schema: TleSearchSchema,
      timeoutMs: 12_000,
      signal,
    }).catch(() => ({member: []})),
    fetchPublicJson({
      sourceId: 'tle-api-satellites',
      url: 'https://tle.ivanstanojevic.me/api/tle/?search=HST&page-size=2',
      schema: TleSearchSchema,
      timeoutMs: 12_000,
      signal,
    }).catch(() => ({member: []})),
    fetchPublicJson({
      sourceId: 'tle-api-satellites',
      url: 'https://tle.ivanstanojevic.me/api/tle/?search=STARLINK&page-size=10',
      schema: TleSearchSchema,
      timeoutMs: 12_000,
      signal,
    }).catch(() => ({member: []})),
  ]);

  const seen = new Set<number>();
  const now = new Date();
  const list: SatelliteState[] = [];

  for (const m of [...popular.member, ...hubble.member, ...starlink.member]) {
    if (seen.has(m.satelliteId)) continue;
    seen.add(m.satelliteId);
    const isIss = m.satelliteId === 25544 || m.name.toUpperCase().includes('ISS (ZARYA)');
    const sat = propagateTle(m.satelliteId, m.name, m.line1, m.line2, now, isIss);
    if (sat) list.push(sat);
  }

  return list;
}

export function repropagateSatellites(
  sats: SatelliteState[],
  selectedId: number | null,
  now: Date = new Date(),
): SatelliteState[] {
  return sats.map((sat) => {
    if (!sat.tle1 || !sat.tle2) return sat;
    const includeTrack = sat.id === 25544 || sat.id === selectedId || sat.category === 'iss';
    const next = propagateTle(sat.id, sat.name, sat.tle1, sat.tle2, now, includeTrack);
    return next ?? sat;
  });
}

export async function fetchIssLiveAndTrack(signal?: AbortSignal): Promise<SatelliteState> {
  const nowSec = Math.floor(Date.now() / 1000);
  const timestamps: number[] = [];
  for (let offset = -30 * 60; offset <= 66 * 60; offset += 6 * 60) {
    timestamps.push(nowSec + offset);
  }

  const [pos, track] = await Promise.all([
    fetchPublicJson({
      sourceId: 'wheretheiss',
      url: 'https://api.wheretheiss.at/v1/satellites/25544',
      schema: IssPositionSchema,
      timeoutMs: 10_000,
      signal,
    }),
    fetchPublicJson({
      sourceId: 'wheretheiss',
      url: `https://api.wheretheiss.at/v1/satellites/25544/positions?timestamps=${timestamps.join(',')}&units=kilometers`,
      schema: IssTrackSchema,
      timeoutMs: 10_000,
      signal,
    }).catch(() => []),
  ]);

  const rawPoints: Array<[number, number]> = track.map((p) => [p.longitude, p.latitude]);
  const trackSegments = splitTrackAtAntimeridian(rawPoints);

  return {
    id: pos.id,
    name: 'ISS (ZARYA)',
    category: 'iss',
    lat: pos.latitude,
    lon: pos.longitude,
    altitudeKm: pos.altitude,
    velocityKmh: pos.velocity,
    visibility: pos.visibility,
    footprintKm: pos.footprint,
    timestamp: pos.timestamp,
    trackSegments,
  };
}
