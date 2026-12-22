import {feature} from 'topojson-client';
import type {GeometryCollection, Topology} from 'topojson-specification';
import countriesAtlasRaw from 'world-atlas/countries-110m.json';

export interface CountryGeoFeatureProperties {
  id: string;
  name: string;
}

export interface CountryGeoCollection {
  type: 'FeatureCollection';
  features: Array<{
    type: 'Feature';
    id: string;
    properties: CountryGeoFeatureProperties;
    geometry: {
      type: 'Polygon' | 'MultiPolygon';
      coordinates: unknown[];
    };
  }>;
}

let cachedGeoJson: CountryGeoCollection | null = null;

/**
 * Converts bundled Natural Earth 110m TopoJSON into a clean GeoJSON FeatureCollection.
 * Zero network calls, zero CORS restrictions, instant country click & hover detection.
 */
export function getWorldCountriesGeoJson(): CountryGeoCollection {
  if (cachedGeoJson) {
    return cachedGeoJson;
  }

  const topology = countriesAtlasRaw as unknown as Topology<{
    countries: GeometryCollection<{name?: string}>;
  }>;
  const fc = feature(topology, topology.objects.countries);

  const normalized: CountryGeoCollection = {
    type: 'FeatureCollection',
    features: fc.features
      .filter((feat) => Boolean(feat.id) && Boolean(feat.geometry))
      .map((feat) => {
        const numericId = String(feat.id).padStart(3, '0');
        return {
          type: 'Feature' as const,
          id: numericId,
          properties: {
            id: numericId,
            name: feat.properties?.name ?? numericId,
          },
          geometry: feat.geometry as unknown as {
            type: 'Polygon' | 'MultiPolygon';
            coordinates: unknown[];
          },
        };
      }),
  };

  cachedGeoJson = normalized;
  return normalized;
}
