import {describe, expect, it} from 'vitest';
import {buildGibsMonthlyFrames, GIBS_LAYER_SPECS} from '@/services/adapters/gibs.adapter';
import {
  buildOwmTileUrl,
  classifyOptionalLayerMessage,
  KEYLESS_TILE_URLS,
  OptionalLayerError,
  parseFirmsCsv,
  parseRetryAfterHeader,
} from '@/services/adapters/optional-layers.adapter';
import {SOURCE_REGISTRY} from '@/services/sources/source-registry';

describe('Turn 18 keyless & optional map layers', () => {
  it('exposes expanded NASA GIBS atmospheric modes (sst, dust, cloud)', () => {
    for (const mode of ['sst', 'dust', 'cloud'] as const) {
      const spec = GIBS_LAYER_SPECS[mode];
      expect(spec.id).toBe(mode);
      expect(spec.layerName.length).toBeGreaterThan(5);
      const frames = buildGibsMonthlyFrames(mode, 3, new Date('2026-06-20T00:00:00Z'));
      expect(frames).toHaveLength(3);
      expect(frames[0]?.tileUrl).toContain('gibs.earthdata.nasa.gov');
      expect(frames[0]?.tileUrl).toContain(spec.layerName);
    }
  });

  it('defines valid HTTPS keyless tile templates for seamap, railways, topo, terrain, and nightLights', () => {
    expect(KEYLESS_TILE_URLS.seamap).toMatch(/^https:\/\/.*openseamap\.org/);
    expect(KEYLESS_TILE_URLS.railways).toMatch(/^https:\/\/.*openrailwaymap\.org/);
    expect(KEYLESS_TILE_URLS.topo).toMatch(/^https:\/\/.*opentopomap\.org/);
    expect(KEYLESS_TILE_URLS.awsTerrainDem).toMatch(/^https:\/\/.*elevation-tiles-prod\/terrarium/);
    expect(KEYLESS_TILE_URLS.nightLights).toMatch(/^https:\/\/.*VIIRS_Black_Marble/);
  });

  it('builds encoded OpenWeatherMap tile URLs', () => {
    const url = buildOwmTileUrl('pressure_new', ' demo key+1 ');
    expect(url).toBe('https://tile.openweathermap.org/map/pressure_new/{z}/{x}/{y}.png?appid=demo%20key%2B1');
  });

  it('parses NASA FIRMS VIIRS CSV, skips invalid rows, and sorts by FRP descending', () => {
    const sample = [
      'latitude,longitude,bright_ti4,acq_date,acq_time,confidence,frp',
      '34.5,38.2,330.1,2026-06-01,1030,n,18.4',
      'bad,row,310,2026-06-01,1030,n,999',
      '35.1,36.8,350.2,2026-06-01,1035,h,125.9',
      '99.9,10.0,320.0,2026-06-01,1040,l,50.0',
      '33.8,36.3,318.0,2026-06-01,1045,l,4.2',
    ].join('\n');

    const fires = parseFirmsCsv(sample, 2);
    expect(fires).toHaveLength(2);
    expect(fires[0]?.frp).toBe(125.9);
    expect(fires[0]?.confidence).toBe('h');
    expect(fires[1]?.frp).toBe(18.4);
  });

  it('registers all 5 keyless and 5 optional api-key sources in SOURCE_REGISTRY', () => {
    const byId = new Map(SOURCE_REGISTRY.map((s) => [s.id, s]));
    for (const id of [
      'openseamap',
      'openrailwaymap',
      'opentopomap',
      'aws-terrain-tiles',
      'nasa-viirs-black-marble',
    ]) {
      const entry = byId.get(id);
      expect(entry?.authRequirement).toBe('none');
      expect(entry?.status).toBe('connected');
    }
    for (const id of [
      'waqi-aqicn',
      'nasa-firms',
      'openweathermap-tiles',
      'aisstream-io',
      'openchargemap',
    ]) {
      const entry = byId.get(id);
      expect(entry?.authRequirement).toBe('optional-key');
    }
  });

  it('classifies invalid-key, rate-limited, and Retry-After responses properly', () => {
    expect(classifyOptionalLayerMessage('Invalid MAP_KEY')).toBe('invalid-key');
    expect(classifyOptionalLayerMessage('Invalid key')).toBe('invalid-key');
    expect(classifyOptionalLayerMessage('Over quota: too many requests')).toBe('rate-limited');
    expect(classifyOptionalLayerMessage('Connection timed out')).toBe('network');

    expect(parseRetryAfterHeader('120')).toBe(120);
    expect(parseRetryAfterHeader(null)).toBeUndefined();
    const future = new Date(Date.now() + 65_000).toUTCString();
    const parsedFuture = parseRetryAfterHeader(future);
    expect(parsedFuture).toBeGreaterThan(50);

    const err = new OptionalLayerError('rate-limited', '429', {status: 429, retryAfterSeconds: 60});
    expect(err.kind).toBe('rate-limited');
    expect(err.retryAfterSeconds).toBe(60);
  });
});
