import {describe, expect, it} from 'vitest';
import {buildSolarTerminatorGeoJson, getSolarSubpoint} from '@/lib/map/solar-terminator';
import {computeCityPrayerTimes, getCitiesForCountry} from '@/services/adapters/prayer.adapter';
import {propagateTle, splitTrackAtAntimeridian} from '@/services/adapters/satellite.adapter';
import type {CountryCity} from '@/types/atlas';

describe('Solar terminator (zero-API UTC day/night calculation)', () => {
  it('computes a valid subsolar coordinate near equinox UTC noon', () => {
    const sub = getSolarSubpoint(new Date('2026-03-20T12:00:00Z'));
    expect(Math.abs(sub.lat)).toBeLessThan(2);
    expect(Math.abs(sub.lon)).toBeLessThan(5);
  });

  it('builds a closed night polygon and bounded terminator line', () => {
    const data = buildSolarTerminatorGeoJson(new Date('2026-06-21T18:00:00Z'));
    const ring = data.polygon.features[0].geometry.coordinates[0];
    expect(ring.length).toBeGreaterThan(100);
    expect(ring[0]).toEqual(ring[ring.length - 1]);

    const line = data.line.features[0].geometry.coordinates;
    for (const [lon, lat] of line) {
      expect(lon).toBeGreaterThanOrEqual(-180);
      expect(lon).toBeLessThanOrEqual(180);
      expect(lat).toBeGreaterThanOrEqual(-85);
      expect(lat).toBeLessThanOrEqual(85);
    }
  });
});

describe('Prayer times & multi-city country lookup (adhan)', () => {
  it('returns chronologically ordered prayer times for Damascus, Syria', () => {
    const date = new Date('2026-05-15T12:00:00Z');
    const times = computeCityPrayerTimes(33.5138, 36.2765, 'SY', date);
    expect(times.fajr.getTime()).toBeLessThan(times.sunrise.getTime());
    expect(times.sunrise.getTime()).toBeLessThan(times.dhuhr.getTime());
    expect(times.dhuhr.getTime()).toBeLessThan(times.asr.getTime());
    expect(times.asr.getTime()).toBeLessThan(times.maghrib.getTime());
    expect(times.maghrib.getTime()).toBeLessThan(times.isha.getTime());
  });

  it('filters cities by country code and sorts capital first', () => {
    const sample: CountryCity[] = [
      {
        id: '1',
        nameEn: 'Aleppo',
        nameAr: 'حلب',
        region: 'Aleppo',
        iso2: 'SY',
        adm0A3: 'SYR',
        lat: 36.2,
        lon: 37.16,
        population: 2_100_000,
        isCapital: false,
      },
      {
        id: '2',
        nameEn: 'Damascus',
        nameAr: 'دمشق',
        region: 'Damascus',
        iso2: 'SY',
        adm0A3: 'SYR',
        lat: 33.51,
        lon: 36.29,
        population: 1_750_000,
        isCapital: true,
      },
      {
        id: '3',
        nameEn: 'Cairo',
        nameAr: 'القاهرة',
        region: 'Cairo',
        iso2: 'EG',
        adm0A3: 'EGY',
        lat: 30.04,
        lon: 31.23,
        population: 9_500_000,
        isCapital: true,
      },
    ];

    const syrian = getCitiesForCountry(sample, 'SY', 'SYR');
    expect(syrian.map((c) => c.nameEn)).toEqual(['Damascus', 'Aleppo']);
  });
});

describe('satellite.js TLE orbital propagation', () => {
  it('propagates a real ISS TLE into valid coordinates and orbital track segments', () => {
    const tle1 = '1 25544U 98067A   26100.51782528  .00016717  00000+0  29812-3 0  9997';
    const tle2 = '2 25544  51.6416  24.8123 0004921  85.1234 275.0123 15.49815345448123';
    const sat = propagateTle(25544, 'ISS (ZARYA)', tle1, tle2, new Date('2026-04-10T12:25:00Z'), true);
    expect(sat).not.toBeNull();
    if (!sat) return;
    expect(sat.category).toBe('iss');
    expect(sat.lat).toBeGreaterThanOrEqual(-90);
    expect(sat.lat).toBeLessThanOrEqual(90);
    expect(sat.lon).toBeGreaterThanOrEqual(-180);
    expect(sat.lon).toBeLessThanOrEqual(180);
    expect(sat.altitudeKm).toBeGreaterThan(300);
    expect(sat.altitudeKm).toBeLessThan(600);
    expect(sat.trackSegments.length).toBeGreaterThan(0);
  });

  it('splits tracks cleanly across the antimeridian', () => {
    const segs = splitTrackAtAntimeridian([
      [170, 10],
      [178, 11],
      [-179, 12],
      [-170, 13],
    ]);
    expect(segs.length).toBe(2);
    expect(segs[0]).toHaveLength(2);
    expect(segs[1]).toHaveLength(2);
  });
});
