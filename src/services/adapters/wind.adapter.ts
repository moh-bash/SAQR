import {z} from 'zod';
import {fetchPublicJson} from '@/services/api/http-client';
import type {WindGridPoint} from '@/types/atlas';

const ForecastItemSchema = z.object({
  latitude: z.number(),
  longitude: z.number(),
  current: z
    .object({
      temperature_2m: z.number().nullish(),
      wind_speed_10m: z.number().nullish(),
      wind_direction_10m: z.number().nullish(),
      pressure_msl: z.number().nullish(),
      wind_speed_250hPa: z.number().nullish(),
      wind_direction_250hPa: z.number().nullish(),
    })
    .optional(),
});

const AqiItemSchema = z.object({
  latitude: z.number(),
  longitude: z.number(),
  current: z
    .object({
      pm2_5: z.number().nullish(),
      dust: z.number().nullish(),
      european_aqi: z.number().nullish(),
    })
    .optional(),
});

// 28 strategically distributed global anchor points spanning Middle East, Europe, Africa, Asia & Americas
const GLOBAL_WEATHER_GRID: Array<[number, number]> = [
  // Middle East & Levant (dense coverage for dust/sand winds)
  [33.51, 36.29], // Damascus
  [36.2, 37.16], // Aleppo
  [33.31, 44.36], // Baghdad
  [24.71, 46.67], // Riyadh
  [21.48, 39.19], // Jeddah
  [25.2, 55.27], // Dubai
  [30.04, 31.24], // Cairo
  [31.95, 35.91], // Amman
  [33.89, 35.5], // Beirut
  [15.37, 44.19], // Sanaa
  [35.69, 51.39], // Tehran
  [41.01, 28.98], // Istanbul
  // Europe & Russia
  [51.51, -0.13], // London
  [48.86, 2.35], // Paris
  [52.52, 13.4], // Berlin
  [40.42, -3.7], // Madrid
  [41.9, 12.5], // Rome
  [55.75, 37.62], // Moscow
  [59.93, 30.33], // St Petersburg
  [56.84, 60.6], // Yekaterinburg
  // Africa
  [33.57, -7.59], // Casablanca
  [36.75, 3.06], // Algiers
  [15.5, 32.56], // Khartoum
  [6.52, 3.38], // Lagos
  [-1.29, 36.82], // Nairobi
  [-26.2, 28.05], // Johannesburg
  // Asia & Oceania
  [28.61, 77.21], // Delhi
  [19.08, 72.88], // Mumbai
  [39.9, 116.4], // Beijing
  [31.23, 121.47], // Shanghai
  [35.68, 139.69], // Tokyo
  [1.35, 103.82], // Singapore
  [-33.87, 151.21], // Sydney
  // Americas
  [40.71, -74.01], // New York
  [34.05, -118.24], // Los Angeles
  [41.88, -87.63], // Chicago
  [19.43, -99.13], // Mexico City
  [-23.55, -46.63], // Sao Paulo
  [-34.6, -58.38], // Buenos Aires
];

/**
 * Fetches live batch wind speed/direction, temperature, PM2.5, dust concentration,
 * and European AQI across global grid points from Open-Meteo (zero API key, CORS *).
 */
export async function fetchGlobalWindAndDustGrid(
  signal?: AbortSignal,
): Promise<WindGridPoint[]> {
  const lats = GLOBAL_WEATHER_GRID.map(([lat]) => lat).join(',');
  const lons = GLOBAL_WEATHER_GRID.map(([, lon]) => lon).join(',');

  const [wxRes, aqiRes] = await Promise.allSettled([
    fetchPublicJson({
      sourceId: 'open-meteo',
      url: `https://api.open-meteo.com/v1/forecast?latitude=${lats}&longitude=${lons}&current=temperature_2m,wind_speed_10m,wind_direction_10m,pressure_msl,wind_speed_250hPa,wind_direction_250hPa`,
      schema: z.union([z.array(ForecastItemSchema), ForecastItemSchema]),
      timeoutMs: 12_000,
      signal,
    }),
    fetchPublicJson({
      sourceId: 'open-meteo',
      url: `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lats}&longitude=${lons}&current=pm2_5,dust,european_aqi`,
      schema: z.union([z.array(AqiItemSchema), AqiItemSchema]),
      timeoutMs: 12_000,
      signal,
    }),
  ]);

  const wxList =
    wxRes.status === 'fulfilled'
      ? Array.isArray(wxRes.value)
        ? wxRes.value
        : [wxRes.value]
      : [];
  const aqiList =
    aqiRes.status === 'fulfilled'
      ? Array.isArray(aqiRes.value)
        ? aqiRes.value
        : [aqiRes.value]
      : [];

  const points: WindGridPoint[] = [];
  for (let i = 0; i < GLOBAL_WEATHER_GRID.length; i++) {
    const [lat, lon] = GLOBAL_WEATHER_GRID[i];
    const wx = wxList[i]?.current;
    const aq = aqiList[i]?.current;
    if (!wx && !aq) continue;

    points.push({
      id: `wx-${i}`,
      lat,
      lon,
      temperatureC: wx?.temperature_2m ?? null,
      windSpeedKmh: wx?.wind_speed_10m ?? 0,
      windDirDeg: wx?.wind_direction_10m ?? 0,
      pm25: aq?.pm2_5 ?? null,
      dust: aq?.dust ?? null,
      aqi: aq?.european_aqi ?? null,
      pressureHpa: wx?.pressure_msl ?? null,
      jetSpeedKmh: wx?.wind_speed_250hPa ?? null,
      jetDirDeg: wx?.wind_direction_250hPa ?? null,
    });
  }

  return points;
}
