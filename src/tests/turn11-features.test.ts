import {describe, expect, it} from 'vitest';
import {
  buildMeasureLineSegments,
  computeFlightMeasure,
  formatFlightDuration,
  getCardinalForBearing,
} from '@/lib/geo/measure';
import {buildGibsMonthlyFrames} from '@/services/adapters/gibs.adapter';

describe('Direct flight path measurement helpers', () => {
  it('computes distance, bearing, and flight duration from Damascus to London', () => {
    const damascus: [number, number] = [36.29, 33.51];
    const london: [number, number] = [-0.12, 51.5];
    const res = computeFlightMeasure(damascus, london);

    expect(res.distanceKm).toBeGreaterThan(3400);
    expect(res.distanceKm).toBeLessThan(3650);
    expect(res.distanceNm).toBeGreaterThan(1800);
    expect(res.bearingDeg).toBeGreaterThan(295);
    expect(res.bearingDeg).toBeLessThan(320);
    expect(res.cardinalEn).toBe('NW');
    expect(res.cardinalAr).toBe('شمال غرب');
    expect(res.flightMinutes).toBeGreaterThan(240);
    expect(res.flightMinutes).toBeLessThan(310);
  });

  it('splits trans-Pacific great-circle segments across the antimeridian', () => {
    const tokyo: [number, number] = [139.69, 35.69];
    const la: [number, number] = [-118.24, 34.05];
    const segments = buildMeasureLineSegments(tokyo, la, 64);

    expect(segments.length).toBeGreaterThanOrEqual(2);
    for (const seg of segments) {
      for (let i = 1; i < seg.length; i++) {
        expect(Math.abs(seg[i][0] - seg[i - 1][0])).toBeLessThanOrEqual(180);
      }
    }
  });

  it('formats durations and cardinals cleanly in Arabic and English', () => {
    expect(formatFlightDuration(145, false)).toBe('2h 25m');
    expect(formatFlightDuration(145, true)).toBe('2 س 25 د');
    expect(formatFlightDuration(40, false)).toBe('40m');
    expect(getCardinalForBearing(0).en).toBe('N');
    expect(getCardinalForBearing(180).ar).toBe('جنوب');
  });
});

describe('NASA GIBS seasonal satellite archive frames', () => {
  it('builds 12 chronological lagging WMTS frames for each mode', () => {
    const ref = new Date('2026-12-23T12:00:00Z');
    for (const mode of ['ndvi', 'snow', 'truecolor'] as const) {
      const frames = buildGibsMonthlyFrames(mode, 12, ref);
      expect(frames).toHaveLength(12);
      expect(frames[0].tileUrl).toContain('gibs.earthdata.nasa.gov/wmts/epsg3857/best/');
      expect(frames[frames.length - 1].date <= '2026-12-09').toBe(true);
      for (let i = 1; i < frames.length; i++) {
        expect(frames[i].date >= frames[i - 1].date).toBe(true);
      }
    }
  });
});
