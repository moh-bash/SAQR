import bearing from '@turf/bearing';
import distance from '@turf/distance';
import {point} from '@turf/helpers';

// Exact Kaaba coordinates in Makkah al-Mukarramah
export const MAKKAH_COORDS = {
  lat: 21.422487,
  lon: 39.826206,
} as const;

/**
 * Computes exact great-circle Qibla bearing (0°–360° clockwise from True North)
 * powered by @turf/bearing.
 */
export function computeQiblaBearing(lat: number, lon: number): number {
  const from = point([lon, lat]);
  const to = point([MAKKAH_COORDS.lon, MAKKAH_COORDS.lat]);
  const raw = bearing(from, to);
  return ((raw % 360) + 360) % 360;
}

/**
 * Computes great-circle distance in kilometers to Makkah al-Mukarramah
 * powered by @turf/distance.
 */
export function computeDistanceToMakkahKm(lat: number, lon: number): number {
  const from = point([lon, lat]);
  const to = point([MAKKAH_COORDS.lon, MAKKAH_COORDS.lat]);
  return Math.round(distance(from, to, {units: 'kilometers'}));
}

/**
 * Computes great-circle distance in kilometers between any two WGS84 points.
 */
export function computeDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  return distance(point([lon1, lat1]), point([lon2, lat2]), {units: 'kilometers'});
}

const COMPASS_AR = ['شمال', 'ش شرق', 'شرق', 'ج شرق', 'جنوب', 'ج غرب', 'غرب', 'ش غرب'];
const COMPASS_EN = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];

export function bearingToCardinal(deg: number, language: 'ar' | 'en'): string {
  const idx = Math.round((((deg % 360) + 360) % 360) / 45) % 8;
  return language === 'ar' ? COMPASS_AR[idx] : COMPASS_EN[idx];
}
