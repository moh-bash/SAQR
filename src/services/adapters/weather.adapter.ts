import {z} from 'zod';
import {fetchPublicJson} from '@/services/api/http-client';
import type {CountryWeather} from '@/types/atlas';

const ForecastSchema = z.object({
  current: z.object({
    time: z.string().nullish(),
    temperature_2m: z.number(),
    relative_humidity_2m: z.number().nullish(),
    wind_speed_10m: z.number().nullish(),
    weather_code: z.number().nullish(),
    surface_pressure: z.number().nullish(),
  }),
  daily: z
    .object({
      temperature_2m_max: z.array(z.number().nullish()).nullish(),
      temperature_2m_min: z.array(z.number().nullish()).nullish(),
    })
    .nullish(),
});

const AirQualitySchema = z.object({
  current: z.object({
    us_aqi: z.number().nullish(),
    pm2_5: z.number().nullish(),
    pm10: z.number().nullish(),
    ozone: z.number().nullish(),
    nitrogen_dioxide: z.number().nullish(),
  }),
});

export function describeWmoWeatherCode(code: number, lang: 'en' | 'ar'): string {
  const table: Record<number, {en: string; ar: string}> = {
    0: {en: 'Clear sky', ar: 'سماء صافية'},
    1: {en: 'Mainly clear', ar: 'غالبًا صافٍ'},
    2: {en: 'Partly cloudy', ar: 'غائم جزئياً'},
    3: {en: 'Overcast', ar: 'غائم كلياً'},
    45: {en: 'Fog', ar: 'ضباب'},
    48: {en: 'Depositing rime fog', ar: 'ضباب كثيف متجمد'},
    51: {en: 'Light drizzle', ar: 'رذاذ خفيف'},
    53: {en: 'Moderate drizzle', ar: 'رذاذ متوسط'},
    55: {en: 'Dense drizzle', ar: 'رذاذ كثيف'},
    61: {en: 'Slight rain', ar: 'أمطار خفيفة'},
    63: {en: 'Moderate rain', ar: 'أمطار متوسطة'},
    65: {en: 'Heavy rain', ar: 'أمطار غزيرة'},
    71: {en: 'Slight snow', ar: 'ثلوج خفيفة'},
    73: {en: 'Moderate snow', ar: 'ثلوج متوسطة'},
    75: {en: 'Heavy snow', ar: 'ثلوج كثيفة'},
    80: {en: 'Rain showers', ar: 'زخات مطر'},
    81: {en: 'Moderate showers', ar: 'زخات مطر متوسطة'},
    82: {en: 'Violent showers', ar: 'زخات مطر عنيفة'},
    95: {en: 'Thunderstorm', ar: 'عاصفة رعدية'},
    96: {en: 'Thunderstorm w/ hail', ar: 'عاصفة رعدية وبرد'},
    99: {en: 'Severe thunderstorm', ar: 'عاصفة رعدية شديدة'},
  };
  return table[code]?.[lang] ?? (lang === 'ar' ? 'متقلب' : 'Variable');
}

export async function fetchCountryWeatherAndAqi(
  lat: number,
  lon: number,
  signal?: AbortSignal,
): Promise<CountryWeather> {
  const latStr = lat.toFixed(3);
  const lonStr = lon.toFixed(3);

  const [forecast, aqi] = await Promise.all([
    fetchPublicJson({
      sourceId: 'open-meteo',
      url: `https://api.open-meteo.com/v1/forecast?latitude=${latStr}&longitude=${lonStr}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code,surface_pressure&daily=temperature_2m_max,temperature_2m_min&timezone=auto`,
      schema: ForecastSchema,
      timeoutMs: 10_000,
      signal,
    }),
    fetchPublicJson({
      sourceId: 'open-meteo',
      url: `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${latStr}&longitude=${lonStr}&current=us_aqi,pm10,pm2_5,ozone,nitrogen_dioxide`,
      schema: AirQualitySchema,
      timeoutMs: 10_000,
      signal,
    }).catch(() => null),
  ]);

  return {
    temperatureC: forecast.current.temperature_2m,
    humidityPct: forecast.current.relative_humidity_2m ?? 0,
    windSpeedKmh: forecast.current.wind_speed_10m ?? 0,
    pressureHpa: forecast.current.surface_pressure ?? 0,
    weatherCode: forecast.current.weather_code ?? 0,
    tempMaxC: forecast.daily?.temperature_2m_max?.[0] ?? null,
    tempMinC: forecast.daily?.temperature_2m_min?.[0] ?? null,
    usAqi: aqi?.current.us_aqi ?? null,
    pm25: aqi?.current.pm2_5 ?? null,
    pm10: aqi?.current.pm10 ?? null,
    ozone: aqi?.current.ozone ?? null,
    no2: aqi?.current.nitrogen_dioxide ?? null,
    updatedAt: forecast.current.time ?? null,
  };
}
