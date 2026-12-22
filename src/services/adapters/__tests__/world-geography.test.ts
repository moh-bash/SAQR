import {describe, expect, it} from 'vitest';
import {getWorldCountriesGeoJson} from '@/services/adapters/world-geography';

describe('getWorldCountriesGeoJson', () => {
  it('converts bundled Natural Earth 110m countries into normalized GeoJSON features', () => {
    const fc = getWorldCountriesGeoJson();
    expect(fc.type).toBe('FeatureCollection');
    expect(fc.features.length).toBeGreaterThan(150);

    for (const feat of fc.features) {
      expect(feat.id).toMatch(/^\d{3}$/);
      expect(feat.properties.id).toBe(feat.id);
      expect(feat.geometry.type === 'Polygon' || feat.geometry.type === 'MultiPolygon').toBe(true);
    }

    const cached = getWorldCountriesGeoJson();
    expect(cached).toBe(fc);
  });
});
