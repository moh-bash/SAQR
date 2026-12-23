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

type Ring = Array<[number, number]>;
type PolyCoords = Ring[];

const SYNTHETIC_IDS: Record<string, string> = {
  Kosovo: '901',
  'N. Cyprus': '902',
  Somaliland: '903',
};

function ringCrossesAntimeridian(ring: Ring): boolean {
  for (let i = 1; i < ring.length; i++) {
    if (Math.abs(ring[i][0] - ring[i - 1][0]) > 180) {
      return true;
    }
  }
  return false;
}

function unwrapRing(ring: Ring): Ring {
  if (ring.length === 0) return ring;
  const out: Ring = [[ring[0][0], ring[0][1]]];
  for (let i = 1; i < ring.length; i++) {
    let lon = ring[i][0];
    const lat = ring[i][1];
    const prevLon = out[i - 1][0];
    while (lon - prevLon > 180) lon -= 360;
    while (lon - prevLon < -180) lon += 360;
    out.push([lon, lat]);
  }
  return out;
}

/**
 * Sutherland-Hodgman clip of a closed polygon ring against an x-range [minX, maxX].
 */
function clipRingToLonBand(ring: Ring, minX: number, maxX: number): Ring {
  const clipEdge = (
    input: Ring,
    isInside: (p: [number, number]) => boolean,
    intersectX: number,
  ): Ring => {
    if (input.length === 0) return [];
    const output: Ring = [];
    for (let i = 0; i < input.length; i++) {
      const curr = input[i];
      const prev = input[(i + input.length - 1) % input.length];
      const currIn = isInside(curr);
      const prevIn = isInside(prev);

      if (currIn) {
        if (!prevIn) {
          const dx = curr[0] - prev[0];
          if (Math.abs(dx) > 1e-12) {
            const t = (intersectX - prev[0]) / dx;
            output.push([intersectX, prev[1] + t * (curr[1] - prev[1])]);
          }
        }
        output.push(curr);
      } else if (prevIn) {
        const dx = curr[0] - prev[0];
        if (Math.abs(dx) > 1e-12) {
          const t = (intersectX - prev[0]) / dx;
          output.push([intersectX, prev[1] + t * (curr[1] - prev[1])]);
        }
      }
    }
    return output;
  };

  // Strip duplicate closing vertex before clipping
  const openRing =
    ring.length > 1 &&
    ring[0][0] === ring[ring.length - 1][0] &&
    ring[0][1] === ring[ring.length - 1][1]
      ? ring.slice(0, -1)
      : ring;

  const afterMin = clipEdge(openRing, (p) => p[0] >= minX, minX);
  const afterMax = clipEdge(afterMin, (p) => p[0] <= maxX, maxX);

  if (afterMax.length < 3) return [];
  // Ensure clean closure
  const first = afterMax[0];
  const last = afterMax[afterMax.length - 1];
  if (first[0] !== last[0] || first[1] !== last[1]) {
    afterMax.push([first[0], first[1]]);
  }
  return afterMax;
}

/**
 * Splits any polygon ring crossing the ±180° antimeridian cleanly into valid
 * [-180, 180] sub-polygons so MapLibre renders Russia, Fiji, and Antarctica
 * with zero horizontal band streaks in both Mercator and Globe projections.
 */
export function splitPolygonAtAntimeridian(poly: PolyCoords, featureId: string): PolyCoords[] {
  const outer = poly[0];
  if (!outer || !ringCrossesAntimeridian(outer)) {
    return [poly];
  }

  // Special case: Antarctica spans 360° around the South Pole.
  // Insert a clean southern seam at -85.05° so Mercator never draws a horizontal streak.
  if (featureId === '010') {
    const fixedOuter: Ring = [];
    for (let i = 0; i < outer.length; i++) {
      const pt = outer[i];
      if (i > 0) {
        const prev = outer[i - 1];
        if (prev[0] > 90 && pt[0] < -90) {
          fixedOuter.push([180, prev[1]], [180, -85.05], [-180, -85.05], [-180, pt[1]]);
          continue;
        }
        if (prev[0] < -90 && pt[0] > 90) {
          fixedOuter.push([-180, prev[1]], [-180, -85.05], [180, -85.05], [180, pt[1]]);
          continue;
        }
      }
      fixedOuter.push(pt);
    }
    return [[fixedOuter, ...poly.slice(1)]];
  }

  const unwrapped = unwrapRing(outer);
  let minLon = Infinity;
  let maxLon = -Infinity;
  for (const [lon] of unwrapped) {
    if (lon < minLon) minLon = lon;
    if (lon > maxLon) maxLon = lon;
  }

  const startBand = Math.floor((minLon + 180) / 360);
  const endBand = Math.floor((maxLon + 180) / 360);
  const result: PolyCoords[] = [];

  for (let band = startBand; band <= endBand; band++) {
    const shift = band * 360;
    const minX = -180 + shift;
    const maxX = 180 + shift;
    const clipped = clipRingToLonBand(unwrapped, minX, maxX);
    if (clipped.length >= 4) {
      const shifted: Ring = clipped.map(([lon, lat]) => [
        Math.max(-180, Math.min(180, lon - shift)),
        lat,
      ]);
      result.push([shifted]);
    }
  }

  return result.length > 0 ? result : [poly];
}

let cachedGeoJson: CountryGeoCollection | null = null;

/**
 * Converts bundled Natural Earth 110m TopoJSON into a clean, antimeridian-safe GeoJSON
 * FeatureCollection. Zero network calls, zero CORS restrictions, instant click & hover.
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
      .filter((feat) => Boolean(feat.geometry))
      .map((feat) => {
        const rawName = feat.properties?.name ?? '';
        const numericId = feat.id
          ? String(feat.id).padStart(3, '0')
          : (SYNTHETIC_IDS[rawName] ?? rawName.toLowerCase().replace(/[^a-z0-9]+/g, '-'));

        const geom = feat.geometry as unknown as {
          type: 'Polygon' | 'MultiPolygon';
          coordinates: unknown[];
        };

        let fixedGeom: {type: 'Polygon' | 'MultiPolygon'; coordinates: unknown[]} = geom;
        if (geom.type === 'Polygon') {
          const split = splitPolygonAtAntimeridian(geom.coordinates as PolyCoords, numericId);
          fixedGeom =
            split.length === 1
              ? {type: 'Polygon', coordinates: split[0]}
              : {type: 'MultiPolygon', coordinates: split};
        } else if (geom.type === 'MultiPolygon') {
          const splitAll: PolyCoords[] = [];
          for (const poly of geom.coordinates as PolyCoords[]) {
            splitAll.push(...splitPolygonAtAntimeridian(poly, numericId));
          }
          fixedGeom = {type: 'MultiPolygon', coordinates: splitAll};
        }

        return {
          type: 'Feature' as const,
          id: numericId,
          properties: {
            id: numericId,
            name: rawName || numericId,
          },
          geometry: fixedGeom,
        };
      }),
  };

  cachedGeoJson = normalized;
  return normalized;
}
