import {describe, expect, it} from 'vitest';
import {
  EMPTY_PLACEHOLDER,
  formatCompactNumber,
  formatCoordinate,
  formatDateValue,
  formatDistance,
  formatNumber,
} from '@/lib/utils/format';

describe('format utilities', () => {
  it('returns placeholder for missing or invalid numbers', () => {
    expect(formatNumber(null)).toBe(EMPTY_PLACEHOLDER);
    expect(formatNumber(undefined)).toBe(EMPTY_PLACEHOLDER);
    expect(formatNumber(Number.NaN)).toBe(EMPTY_PLACEHOLDER);
    expect(formatCompactNumber(null)).toBe(EMPTY_PLACEHOLDER);
  });

  it('formats latitude and longitude with directional indicators', () => {
    expect(formatCoordinate(48.8566, 'lat', 2)).toBe('48.86° N');
    expect(formatCoordinate(-33.8688, 'lat', 2)).toBe('33.87° S');
    expect(formatCoordinate(-74.006, 'lng', 2)).toBe('74.01° W');
    expect(formatCoordinate(139.6917, 'lng', 2)).toBe('139.69° E');
  });

  it('converts distances between metric and imperial units', () => {
    expect(formatDistance(100, 'metric')).toBe('100 km');
    expect(formatDistance(100, 'imperial')).toBe('62.1 mi');
    expect(formatDistance(null, 'metric')).toBe(EMPTY_PLACEHOLDER);
  });

  it('formats ISO dates and handles invalid strings safely', () => {
    expect(formatDateValue(null)).toBe(EMPTY_PLACEHOLDER);
    expect(formatDateValue('not-a-date')).toBe(EMPTY_PLACEHOLDER);
    expect(formatDateValue('2026-12-22T10:30:00.000Z', 'medium')).toContain('2026');
  });
});
