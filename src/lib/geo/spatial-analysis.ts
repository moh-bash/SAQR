import booleanPointInPolygon from '@turf/boolean-point-in-polygon';
import {point} from '@turf/helpers';
import type {
  AirportFeature,
  BiodiversitySighting,
  EarthquakeEvent,
  HeritageSite,
  LiveAircraft,
  LiveVessel,
  NaturalDisasterEvent,
  PortFeature,
  PowerPlantFeature,
} from '@/types/atlas';

export interface SpatialDatasets {
  airports?: AirportFeature[];
  ports?: PortFeature[];
  earthquakes?: EarthquakeEvent[];
  disasters?: NaturalDisasterEvent[];
  heritage?: HeritageSite[];
  powerPlants?: PowerPlantFeature[];
  aircraft?: LiveAircraft[];
  vessels?: LiveVessel[];
  biodiversity?: BiodiversitySighting[];
}

export interface SpatialAnalysisResult {
  airports: AirportFeature[];
  ports: PortFeature[];
  earthquakes: EarthquakeEvent[];
  disasters: NaturalDisasterEvent[];
  heritage: HeritageSite[];
  powerPlants: PowerPlantFeature[];
  aircraft: LiveAircraft[];
  vessels: LiveVessel[];
  biodiversity: BiodiversitySighting[];
  totalCount: number;
}

export type PolygonLike = GeoJSON.Feature<GeoJSON.Polygon | GeoJSON.MultiPolygon>;

export function extractPolygons(features: GeoJSON.Feature[]): PolygonLike[] {
  const out: PolygonLike[] = [];
  for (const f of features) {
    if (!f.geometry) continue;
    if (f.geometry.type === 'Polygon' || f.geometry.type === 'MultiPolygon') {
      out.push(f as PolygonLike);
    }
  }
  return out;
}

function isCoordInsideAnyPolygon(lon: number, lat: number, polygons: PolygonLike[]): boolean {
  if (!Number.isFinite(lon) || !Number.isFinite(lat)) return false;
  const pt = point([lon, lat]);
  for (const poly of polygons) {
    try {
      if (booleanPointInPolygon(pt, poly)) {
        return true;
      }
    } catch {
      // Skip malformed geometry
    }
  }
  return false;
}

function filterByCoord<T extends {lat: number; lon: number}>(
  items: T[] | undefined,
  polygons: PolygonLike[],
): T[] {
  if (!items || items.length === 0 || polygons.length === 0) return [];
  return items.filter((item) => isCoordInsideAnyPolygon(item.lon, item.lat, polygons));
}

export function analyzeEntitiesInPolygons(
  features: GeoJSON.Feature[],
  datasets: SpatialDatasets,
): SpatialAnalysisResult {
  const polygons = extractPolygons(features);
  if (polygons.length === 0) {
    return {
      airports: [],
      ports: [],
      earthquakes: [],
      disasters: [],
      heritage: [],
      powerPlants: [],
      aircraft: [],
      vessels: [],
      biodiversity: [],
      totalCount: 0,
    };
  }

  const airports = filterByCoord(datasets.airports, polygons);
  const ports = filterByCoord(datasets.ports, polygons);
  const earthquakes = filterByCoord(datasets.earthquakes, polygons);
  const disasters = filterByCoord(datasets.disasters, polygons);
  const heritage = filterByCoord(datasets.heritage, polygons);
  const powerPlants = filterByCoord(datasets.powerPlants, polygons);
  const aircraft = filterByCoord(datasets.aircraft, polygons);
  const vessels = filterByCoord(datasets.vessels, polygons);
  const biodiversity = filterByCoord(datasets.biodiversity, polygons);

  const totalCount =
    airports.length +
    ports.length +
    earthquakes.length +
    disasters.length +
    heritage.length +
    powerPlants.length +
    aircraft.length +
    vessels.length +
    biodiversity.length;

  return {
    airports,
    ports,
    earthquakes,
    disasters,
    heritage,
    powerPlants,
    aircraft,
    vessels,
    biodiversity,
    totalCount,
  };
}
