import {describe, expect, it} from 'vitest';
import {
  bearingToCardinal,
  computeDistanceKm,
  computeDistanceToMakkahKm,
  computeQiblaBearing,
} from '@/lib/geo/qibla';
import {fetchLiveAircraftInViewport} from '@/services/adapters/aircraft.adapter';
import {getWorldCountriesGeoJson} from '@/services/adapters/world-geography';

function maxLonJumpInRing(ring: number[][]): number {
  let maxJump = 0;
  for (let i = 1; i < ring.length; i++) {
    const jump = Math.abs(ring[i][0] - ring[i - 1][0]);
    if (jump > maxJump) maxJump = jump;
  }
  return maxJump;
}

describe('SAQR world geography antimeridian & synthetic IDs', () => {
  it('splits Russia (643) and Fiji (242) with zero horizontal antimeridian jumps', () => {
    const fc = getWorldCountriesGeoJson();
    for (const id of ['643', '242']) {
      const feature = fc.features.find((f) => String(f.properties?.id) === id);
      expect(feature).toBeDefined();
      const geom = feature!.geometry;
      const polygons = (
        geom.type === 'Polygon' ? [geom.coordinates] : geom.coordinates
      ) as number[][][][];
      for (const poly of polygons) {
        for (const ring of poly) {
          expect(maxLonJumpInRing(ring)).toBeLessThanOrEqual(180);
        }
      }
    }
  });

  it('assigns synthetic IDs to Kosovo (901), N. Cyprus (902), and Somaliland (903)', () => {
    const fc = getWorldCountriesGeoJson();
    const ids = new Set(fc.features.map((f) => String(f.properties?.id)));
    expect(ids.has('901')).toBe(true);
    expect(ids.has('902')).toBe(true);
    expect(ids.has('903')).toBe(true);
  });
});

describe('SAQR Turf.js Qibla & spatial calculations', () => {
  it('computes accurate Qibla bearing and distance for Damascus and Cairo', () => {
    const damascusBearing = computeQiblaBearing(33.5138, 36.2765);
    const damascusDist = computeDistanceToMakkahKm(33.5138, 36.2765);
    expect(damascusBearing).toBeGreaterThan(158);
    expect(damascusBearing).toBeLessThan(172);
    expect(damascusDist).toBeGreaterThan(1340);
    expect(damascusDist).toBeLessThan(1430);

    const cairoBearing = computeQiblaBearing(30.0444, 31.2357);
    const cairoDist = computeDistanceToMakkahKm(30.0444, 31.2357);
    expect(cairoBearing).toBeGreaterThan(130);
    expect(cairoBearing).toBeLessThan(142);
    expect(cairoDist).toBeGreaterThan(1240);
    expect(cairoDist).toBeLessThan(1330);

    expect(bearingToCardinal(damascusBearing, 'en')).toBe('S');
    expect(bearingToCardinal(cairoBearing, 'en')).toBe('SE');
    expect(bearingToCardinal(damascusBearing, 'ar')).toBe('جنوب');
  });

  it('computes great-circle distance and exports viewport aircraft loader', () => {
    const dist = computeDistanceKm(33.5138, 36.2765, 36.2021, 37.1343);
    expect(dist).toBeGreaterThan(295);
    expect(dist).toBeLessThan(325);
    expect(typeof fetchLiveAircraftInViewport).toBe('function');
  });
});
