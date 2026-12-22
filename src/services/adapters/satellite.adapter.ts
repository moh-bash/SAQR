import {z} from 'zod';
import {fetchPublicJson} from '@/services/api/http-client';
import type {SatelliteState} from '@/types/atlas';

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

export async function fetchIssLiveAndTrack(signal?: AbortSignal): Promise<SatelliteState> {
  const nowSec = Math.floor(Date.now() / 1000);
  // Sample 96 minutes around now (approx 1 full orbital period of the ISS)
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
