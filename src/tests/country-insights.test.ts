import {describe, expect, it} from 'vitest';
import {computeCountryProximityAlerts} from '@/lib/geo/proximity-alerts';
import {
  formatClockAtOffset,
  formatTimeDifferenceLabel,
  formatUtcOffsetLabel,
  parseUtcOffsetMinutes,
} from '@/lib/geo/timezone';
import {parseAtlasShareUrl} from '@/lib/utils/deep-link';
import type {CountryProfile} from '@/types/atlas';

const SAMPLE_COUNTRY: CountryProfile = {
  cca2: 'SY',
  cca3: 'SYR',
  ccn3: '760',
  nameCommon: 'Syria',
  nameOfficial: 'Syrian Arab Republic',
  nameArabic: 'سوريا',
  capital: ['Damascus'],
  region: 'Asia',
  subregion: 'Western Asia',
  population: 22_000_000,
  area: 185_180,
  languages: ['Arabic'],
  currencies: [{code: 'SYP', name: 'Syrian pound', symbol: '£'}],
  timezones: ['UTC+03:00'],
  latlng: [35.0, 38.0],
  borders: [],
  flagPng: '',
  flagSvg: '',
  flagAlt: '',
  independent: true,
  unMember: true,
  landlocked: false,
  callingCodes: ['+963'],
  tld: ['.sy'],
  cioc: 'SYR',
  demonym: 'Syrian',
};

describe('timezone helpers', () => {
  it('parses UTC offsets accurately', () => {
    expect(parseUtcOffsetMinutes('UTC+03:00')).toBe(180);
    expect(parseUtcOffsetMinutes('UTC-05:30')).toBe(-330);
    expect(parseUtcOffsetMinutes('UTC')).toBe(0);
    expect(formatUtcOffsetLabel(180)).toBe('UTC+03:00');
  });

  it('formats synchronized clock and day difference labels', () => {
    const base = new Date(Date.UTC(2026, 0, 15, 22, 30, 0));
    expect(formatClockAtOffset(base, 180, false, {includeDayDiffFrom: 0})).toBe('1:30 AM (+1)');
    expect(formatTimeDifferenceLabel(180, 0, false)).toBe('+3h ahead');
    expect(formatTimeDifferenceLabel(180, 180, true)).toBe('نفس التوقيت');
  });
});

describe('deep link parser', () => {
  it('validates and parses country, tab, layers, projection, coordinates, and compare params', () => {
    const parsed = parseAtlasShareUrl(
      '?country=sy&tab=prayer&layers=boundaries,earthquakes,invalid&proj=globe&lat=34.8&lon=38.9&z=5.5&compare=sy,eg',
    );
    expect(parsed.countryIso2).toBe('SY');
    expect(parsed.tab).toBe('prayer');
    expect(parsed.projection).toBe('globe');
    expect(parsed.enabledLayers).toEqual(['boundaries', 'earthquakes']);
    expect(parsed.lat).toBe(34.8);
    expect(parsed.lon).toBe(38.9);
    expect(parsed.zoom).toBe(5.5);
    expect(parsed.compare).toEqual(['SY', 'EG']);
  });
});

describe('proximity alerts', () => {
  it('flags strong nearby earthquakes and severe dust concentration', () => {
    const alerts = computeCountryProximityAlerts({
      country: SAMPLE_COUNTRY,
      weather: {
        temperatureC: 34,
        humidityPct: 20,
        windSpeedKmh: 28,
        pressureHpa: 1005,
        weatherCode: 0,
        tempMaxC: 38,
        tempMinC: 24,
        usAqi: 135,
        pm25: 42,
        pm10: 170,
        ozone: 60,
        no2: 12,
        updatedAt: null,
      },
      earthquakes: [
        {
          id: 'eq-near',
          magnitude: 5.8,
          place: 'Eastern Mediterranean',
          time: Date.now(),
          depthKm: 12,
          lon: 36.2,
          lat: 35.8,
          tsunami: false,
          alert: null,
          url: 'https://earthquake.usgs.gov/',
        },
      ],
      disasters: [],
    });

    expect(alerts.some((a) => a.kind === 'earthquake' && a.severity === 'high')).toBe(true);
    expect(alerts.some((a) => a.kind === 'dust' && a.severity === 'high')).toBe(true);
  });
});
