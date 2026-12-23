import bearing from '@turf/bearing';
import distance from '@turf/distance';

export interface FlightMeasureResult {
  from: [number, number];
  to: [number, number];
  distanceKm: number;
  distanceNm: number;
  distanceMi: number;
  bearingDeg: number;
  cardinalEn: string;
  cardinalAr: string;
  flightMinutes: number;
  cruiseSpeedKmh: number;
}

const CARDINALS_EN = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'] as const;
const CARDINALS_AR = [
  'شمال',
  'شمال شرق',
  'شرق',
  'جنوب شرق',
  'جنوب',
  'جنوب غرب',
  'غرب',
  'شمال غرب',
] as const;

const COMMERCIAL_CRUISE_KMH = 850;
const KM_TO_NM = 0.5399568;
const KM_TO_MI = 0.6213712;

export function normalizeBearing(deg: number): number {
  return ((deg % 360) + 360) % 360;
}

export function getCardinalForBearing(deg: number): {en: string; ar: string} {
  const idx = Math.round(normalizeBearing(deg) / 45) % 8;
  return {en: CARDINALS_EN[idx], ar: CARDINALS_AR[idx]};
}

export function computeFlightMeasure(
  from: [number, number],
  to: [number, number],
): FlightMeasureResult {
  const distanceKm = Math.max(
    0,
    distance(
      {type: 'Point', coordinates: from},
      {type: 'Point', coordinates: to},
      {units: 'kilometers'},
    ),
  );
  const rawBearing = bearing(
    {type: 'Point', coordinates: from},
    {type: 'Point', coordinates: to},
  );
  const bearingDeg = normalizeBearing(rawBearing);
  const cardinal = getCardinalForBearing(bearingDeg);

  // Commercial flight time estimate (~850 km/h cruise + 20m climb/descent overhead if > 50 km)
  const overheadMinutes = distanceKm > 50 ? 20 : 0;
  const flightMinutes =
    distanceKm < 1 ? 0 : Math.round((distanceKm / COMMERCIAL_CRUISE_KMH) * 60 + overheadMinutes);

  return {
    from,
    to,
    distanceKm,
    distanceNm: distanceKm * KM_TO_NM,
    distanceMi: distanceKm * KM_TO_MI,
    bearingDeg,
    cardinalEn: cardinal.en,
    cardinalAr: cardinal.ar,
    flightMinutes,
    cruiseSpeedKmh: COMMERCIAL_CRUISE_KMH,
  };
}

export function formatFlightDuration(totalMinutes: number, isRtl: boolean): string {
  if (totalMinutes <= 0) return isRtl ? '< 1 دقيقة' : '< 1 min';
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  if (hours === 0) return isRtl ? `${mins} د` : `${mins}m`;
  if (mins === 0) return isRtl ? `${hours} س` : `${hours}h`;
  return isRtl ? `${hours} س ${mins} د` : `${hours}h ${mins}m`;
}

export interface MultiStopRouteResult {
  legs: FlightMeasureResult[];
  totalDistanceKm: number;
  totalDistanceNm: number;
  totalDistanceMi: number;
  totalFlightMinutes: number;
}

export function computeMultiStopRoute(points: Array<[number, number]>): MultiStopRouteResult {
  const legs: FlightMeasureResult[] = [];
  let totalDistanceKm = 0;
  let totalDistanceNm = 0;
  let totalDistanceMi = 0;
  let totalFlightMinutes = 0;

  for (let i = 1; i < points.length; i++) {
    const leg = computeFlightMeasure(points[i - 1], points[i]);
    legs.push(leg);
    totalDistanceKm += leg.distanceKm;
    totalDistanceNm += leg.distanceNm;
    totalDistanceMi += leg.distanceMi;
    totalFlightMinutes += leg.flightMinutes;
  }

  return {
    legs,
    totalDistanceKm,
    totalDistanceNm,
    totalDistanceMi,
    totalFlightMinutes,
  };
}

/**
 * Generates spherical great-circle line segments between two [lon, lat] points,
 * splitting cleanly across the antimeridian (±180°) so MapLibre never draws horizontal stripes.
 */
export function buildMeasureLineSegments(
  from: [number, number],
  to: [number, number],
  steps = 64,
): Array<Array<[number, number]>> {
  const toRad = Math.PI / 180;
  const toDeg = 180 / Math.PI;
  const lat1 = from[1] * toRad;
  const lon1 = from[0] * toRad;
  const lat2 = to[1] * toRad;
  const lon2 = to[0] * toRad;

  const sinDLat = Math.sin((lat2 - lat1) / 2);
  const sinDLon = Math.sin((lon2 - lon1) / 2);
  const a =
    sinDLat * sinDLat +
    Math.cos(lat1) * Math.cos(lat2) * sinDLon * sinDLon;
  const angularDist = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(Math.max(0, 1 - a)));

  if (!Number.isFinite(angularDist) || angularDist < 1e-6) {
    return [[from, to]];
  }

  const sinD = Math.sin(angularDist);
  const points: Array<[number, number]> = [];

  for (let i = 0; i <= steps; i++) {
    const f = i / steps;
    const A = Math.sin((1 - f) * angularDist) / sinD;
    const B = Math.sin(f * angularDist) / sinD;
    const x = A * Math.cos(lat1) * Math.cos(lon1) + B * Math.cos(lat2) * Math.cos(lon2);
    const y = A * Math.cos(lat1) * Math.sin(lon1) + B * Math.cos(lat2) * Math.sin(lon2);
    const z = A * Math.sin(lat1) + B * Math.sin(lat2);
    const lat = Math.atan2(z, Math.sqrt(x * x + y * y)) * toDeg;
    const lon = Math.atan2(y, x) * toDeg;
    points.push([lon, lat]);
  }

  const segments: Array<Array<[number, number]>> = [];
  let current: Array<[number, number]> = [points[0]];

  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1];
    const curr = points[i];
    if (Math.abs(curr[0] - prev[0]) > 180) {
      if (current.length >= 2) segments.push(current);
      current = [curr];
    } else {
      current.push(curr);
    }
  }
  if (current.length >= 2) segments.push(current);

  return segments.length > 0 ? segments : [[from, to]];
}
