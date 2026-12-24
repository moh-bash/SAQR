import {describe, expect, it} from 'vitest';
import {analyzeEntitiesInPolygons} from '@/lib/geo/spatial-analysis';
import {
  normalizeRssNewsItems,
  parseRssPubDate,
  splitGoogleNewsTitle,
} from '@/services/adapters/news.adapter';
import {useAtlasStore} from '@/store/useAtlasStore';

describe('Google News RSS adapter (primary live news)', () => {
  it('splits headline and publisher cleanly and parses pubDate', () => {
    expect(splitGoogleNewsTitle('Central Bank issues new payment licenses - Al Arabiya')).toEqual({
      title: 'Central Bank issues new payment licenses',
      source: 'Al Arabiya',
    });
    expect(parseRssPubDate('2026-12-24 10:01:00')).toBe('2026-12-24T10:01:00Z');
  });

  it('normalizes and deduplicates RSS items cleanly', () => {
    const out = normalizeRssNewsItems(
      [
        {
          title: 'Major Summit Opens in Damascus Today - Reuters',
          link: 'https://news.google.com/rss/articles/1',
          pubDate: '2026-12-24 09:00:00',
          thumbnail: 'https://cdn.example.com/thumb.jpg',
        },
        {
          title: 'Major Summit Opens in Damascus Today - Reuters',
          link: 'https://news.google.com/rss/articles/1',
          pubDate: '2026-12-24 09:00:00',
        },
      ],
      'en',
    );
    expect(out).toHaveLength(1);
    expect(out[0].sourceName).toBe('Reuters');
    expect(out[0].imageUrl).toBe('https://cdn.example.com/thumb.jpg');
  });
});

describe('analyzeEntitiesInPolygons', () => {
  it('counts only entities located inside the drawn polygon', () => {
    const box: GeoJSON.Feature<GeoJSON.Polygon> = {
      type: 'Feature',
      properties: {},
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [35, 32],
            [40, 32],
            [40, 37],
            [35, 37],
            [35, 32],
          ],
        ],
      },
    };

    const result = analyzeEntitiesInPolygons([box], {
      airports: [
        {id: 'dam', name: 'Damascus', iata: 'DAM', icao: 'OSDI', type: 'major', scalerank: 1, wikipedia: null, lat: 33.41, lon: 36.51},
        {id: 'cai', name: 'Cairo', iata: 'CAI', icao: 'HECA', type: 'major', scalerank: 1, wikipedia: null, lat: 30.12, lon: 31.4},
      ],
      earthquakes: [
        {id: 'q1', magnitude: 4.1, place: 'Inside', time: 1, depthKm: 10, lat: 35.5, lon: 36.2, url: 'https://e', tsunami: false, alert: null},
        {id: 'q2', magnitude: 5.0, place: 'Outside', time: 1, depthKm: 10, lat: 45.0, lon: 10.0, url: 'https://e', tsunami: false, alert: null},
      ],
      heritage: [
        {id: 'h1', nameEn: 'Palmyra', nameAr: 'تدمر', descriptionEn: null, descriptionAr: null, category: 'Cultural', dateInscribed: '1980', danger: true, isoCodes: ['SY'], imageUrl: null, url: 'https://u', lat: 34.55, lon: 38.27},
      ],
    });

    expect(result.airports.map((a) => a.id)).toEqual(['dam']);
    expect(result.earthquakes.map((q) => q.id)).toEqual(['q1']);
    expect(result.heritage.map((h) => h.id)).toEqual(['h1']);
    expect(result.totalCount).toBe(3);
  });
});

describe('ADM1 region selection store behavior', () => {
  it('preserves parent country when selecting a province and clears on layer disable', () => {
    const store = useAtlasStore.getState();
    store.selectCountry('760', 'info', 'Syria');
    store.setLayer('adminBoundaries', true);

    store.selectAdminRegion({
      shapeID: 'SYR-AL',
      shapeName: 'Aleppo',
      shapeISO: 'SYR-HL',
      countryCcn3: '760',
      countryCca3: 'SYR',
      countryName: 'Syria',
      areaKm2: 18500,
      centroid: [36.2, 37.16],
      bounds: [
        [36.5, 35.6],
        [38.2, 36.9],
      ],
      feature: {
        type: 'Feature',
        properties: {shapeID: 'SYR-AL', shapeName: 'Aleppo'},
        geometry: {type: 'Point', coordinates: [37.16, 36.2]},
      },
    });

    expect(useAtlasStore.getState().selectedAdminRegion?.shapeName).toBe('Aleppo');
    expect(useAtlasStore.getState().selectedCountryCcn3).toBe('760');

    store.clearAdminRegion();
    expect(useAtlasStore.getState().selectedAdminRegion).toBeNull();
    expect(useAtlasStore.getState().selectedCountryCcn3).toBe('760');

    store.selectAdminRegion({
      shapeID: 'SYR-DI',
      shapeName: 'Damascus',
      shapeISO: 'SYR-DI',
      countryCcn3: '760',
      countryCca3: 'SYR',
      countryName: 'Syria',
      areaKm2: 105,
      centroid: [33.51, 36.29],
      bounds: [
        [36.2, 33.4],
        [36.4, 33.6],
      ],
      feature: {
        type: 'Feature',
        properties: {shapeID: 'SYR-DI', shapeName: 'Damascus'},
        geometry: {type: 'Point', coordinates: [36.29, 33.51]},
      },
    });
    store.setLayer('adminBoundaries', false);
    expect(useAtlasStore.getState().selectedAdminRegion).toBeNull();
  });
});
