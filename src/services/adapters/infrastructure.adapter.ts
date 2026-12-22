import {z} from 'zod';
import {fetchPublicJson} from '@/services/api/http-client';
import type {AirportFeature, PortFeature, PowerPlantFeature} from '@/types/atlas';

const AirportsGeoJsonSchema = z.object({
  features: z.array(
    z.object({
      properties: z.object({
        name: z.string().nullish(),
        iata_code: z.string().nullish(),
        gps_code: z.string().nullish(),
        type: z.string().nullish(),
        scalerank: z.number().nullish(),
        wikipedia: z.string().nullish(),
      }),
      geometry: z.object({
        coordinates: z.array(z.number()),
      }),
    }),
  ),
});

const PortsGeoJsonSchema = z.object({
  features: z.array(
    z.object({
      properties: z.object({
        name: z.string().nullish(),
        scalerank: z.number().nullish(),
        website: z.string().nullish(),
        ne_id: z.number().nullish(),
      }),
      geometry: z.object({
        coordinates: z.array(z.number()),
      }),
    }),
  ),
});

export interface CableGeoJson {
  type: 'FeatureCollection';
  features: Array<{
    type: 'Feature';
    properties: {
      id: string;
      name: string;
      color: string;
      feature_id: string;
    };
    geometry: {
      type: 'MultiLineString' | 'LineString';
      coordinates: unknown;
    };
  }>;
}

export async function fetchMajorAirports(signal?: AbortSignal): Promise<AirportFeature[]> {
  const data = await fetchPublicJson({
    sourceId: 'natural-earth-airports-ports',
    url: 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_airports.geojson',
    schema: AirportsGeoJsonSchema,
    timeoutMs: 15_000,
    signal,
  });

  const airports: AirportFeature[] = [];
  for (let i = 0; i < data.features.length; i += 1) {
    const f = data.features[i];
    const [lon, lat] = f.geometry.coordinates;
    if (!Number.isFinite(lon) || !Number.isFinite(lat)) continue;
    const scalerank = f.properties.scalerank ?? 9;
    const type = (f.properties.type ?? '').toLowerCase();
    // Keep major international hubs for clean readability and fast WebGL rendering
    if (scalerank > 6 && !type.includes('major')) continue;

    const iata = f.properties.iata_code?.trim() || null;
    const icao = f.properties.gps_code?.trim() || null;
    airports.push({
      id: iata ?? icao ?? `ap-${i}`,
      name: f.properties.name?.trim() || 'Airport',
      iata,
      icao,
      type: f.properties.type?.trim() || 'major',
      scalerank,
      wikipedia: f.properties.wikipedia?.trim() || null,
      lat,
      lon,
    });
  }
  return airports;
}

export async function fetchMajorPorts(signal?: AbortSignal): Promise<PortFeature[]> {
  const data = await fetchPublicJson({
    sourceId: 'natural-earth-airports-ports',
    url: 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_ports.geojson',
    schema: PortsGeoJsonSchema,
    timeoutMs: 15_000,
    signal,
  });

  const ports: PortFeature[] = [];
  for (let i = 0; i < data.features.length; i += 1) {
    const f = data.features[i];
    const [lon, lat] = f.geometry.coordinates;
    if (!Number.isFinite(lon) || !Number.isFinite(lat)) continue;
    const scalerank = f.properties.scalerank ?? 8;
    if (scalerank > 7) continue;

    const websiteRaw = f.properties.website?.trim() || null;
    const website = websiteRaw
      ? websiteRaw.startsWith('http')
        ? websiteRaw
        : `https://${websiteRaw}`
      : null;

    ports.push({
      id: String(f.properties.ne_id ?? `port-${i}`),
      name: f.properties.name?.trim() || 'Seaport',
      scalerank,
      website,
      lat,
      lon,
    });
  }
  return ports;
}

export async function fetchSubmarineCables(signal?: AbortSignal): Promise<CableGeoJson> {
  const urls = [
    'https://raw.githubusercontent.com/JesseCallahanBryant/undersea-cables/main/data/cable-geo.json',
    'https://raw.githubusercontent.com/tbotnz/submarine-cables-geojson/main/cables.json',
  ];

  let lastErr: unknown;
  for (const url of urls) {
    try {
      const response = await fetch(url, {signal});
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const json = (await response.json()) as {
        type?: string;
        features?: Array<{
          type?: string;
          properties?: Record<string, unknown>;
          geometry?: {type?: string; coordinates?: unknown};
        }>;
      };
      if (!Array.isArray(json.features)) throw new Error('Invalid cable GeoJSON');
      const features = json.features
        .filter(
          (f) =>
            f.geometry &&
            (f.geometry.type === 'LineString' || f.geometry.type === 'MultiLineString'),
        )
        .map((f, idx) => ({
          type: 'Feature' as const,
          properties: {
            id: String(f.properties?.id ?? `cable-${idx}`),
            name: String(f.properties?.name ?? 'Submarine Cable'),
            color:
              typeof f.properties?.color === 'string' && f.properties.color.startsWith('#')
                ? f.properties.color
                : '#38bdf8',
            feature_id: String(f.properties?.feature_id ?? `${f.properties?.id ?? idx}`),
          },
          geometry: {
            type: f.geometry!.type as 'MultiLineString' | 'LineString',
            coordinates: f.geometry!.coordinates,
          },
        }));
      return {
        type: 'FeatureCollection',
        features,
      };
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr ?? new Error('Unable to load submarine cables');
}

function parseCsvRow(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current);
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current);
  return result;
}

export function parseTopPowerPlantsCsv(csvText: string, limit = 600): PowerPlantFeature[] {
  const lines = csvText.split(/\r?\n/);
  if (lines.length < 2) return [];
  const header = parseCsvRow(lines[0]);
  const idx = (name: string) => header.indexOf(name);
  const iCountry = idx('country');
  const iCountryLong = idx('country_long');
  const iName = idx('name');
  const iId = idx('gppd_idnr');
  const iCap = idx('capacity_mw');
  const iLat = idx('latitude');
  const iLon = idx('longitude');
  const iFuel = idx('primary_fuel');
  const iYear = idx('commissioning_year');
  const iOwner = idx('owner');
  const iUrl = idx('url');

  const plants: PowerPlantFeature[] = [];
  for (let i = 1; i < lines.length; i += 1) {
    const line = lines[i];
    if (!line) continue;
    const cols = parseCsvRow(line);
    const cap = Number(cols[iCap]);
    if (!Number.isFinite(cap) || cap < 800) continue; // fast filter before sorting
    const lat = Number(cols[iLat]);
    const lon = Number(cols[iLon]);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;
    const yrRaw = Number(cols[iYear]);
    plants.push({
      id: cols[iId] || `pp-${i}`,
      name: cols[iName] || 'Power Plant',
      countryCode: cols[iCountry] || '',
      countryName: cols[iCountryLong] || '',
      capacityMw: Math.round(cap),
      primaryFuel: cols[iFuel] || 'Unknown',
      owner: cols[iOwner]?.trim() || null,
      commissioningYear: Number.isFinite(yrRaw) && yrRaw > 1800 ? Math.round(yrRaw) : null,
      url: cols[iUrl]?.startsWith('http') ? cols[iUrl] : null,
      lat,
      lon,
    });
  }

  return plants.sort((a, b) => b.capacityMw - a.capacityMw).slice(0, limit);
}

export async function fetchMajorPowerPlants(signal?: AbortSignal): Promise<PowerPlantFeature[]> {
  const response = await fetch(
    'https://raw.githubusercontent.com/wri/global-power-plant-database/master/output_database/global_power_plant_database.csv',
    {signal},
  );
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const csv = await response.text();
  return parseTopPowerPlantsCsv(csv, 600);
}
