import {z} from 'zod';
import type {MonthlyClimatePoint} from '@/types/atlas';

const ArchiveDailySchema = z.object({
  daily: z.object({
    time: z.array(z.string()),
    temperature_2m_max: z.array(z.number().nullable()),
    temperature_2m_min: z.array(z.number().nullable()),
    precipitation_sum: z.array(z.number().nullable()),
  }),
});

export interface DailyClimateSeries {
  time: string[];
  temperature_2m_max: Array<number | null>;
  temperature_2m_min: Array<number | null>;
  precipitation_sum: Array<number | null>;
}

/**
 * Aggregates a full year of daily Open-Meteo archive data into 12 monthly climate averages
 * and flags the best months to visit based on comfortable temperature (16°C–27°C) & lower rain.
 */
export function aggregateMonthlyClimate(daily: DailyClimateSeries): MonthlyClimatePoint[] {
  const buckets = Array.from({length: 12}, () => ({
    maxSum: 0,
    maxCount: 0,
    minSum: 0,
    minCount: 0,
    precipSum: 0,
  }));

  for (let i = 0; i < daily.time.length; i++) {
    const dateStr = daily.time[i];
    const monthStr = dateStr?.slice(5, 7);
    const monthIdx = Number(monthStr) - 1;
    if (!Number.isInteger(monthIdx) || monthIdx < 0 || monthIdx > 11) continue;

    const bucket = buckets[monthIdx];
    const maxT = daily.temperature_2m_max[i];
    const minT = daily.temperature_2m_min[i];
    const precip = daily.precipitation_sum[i];

    if (typeof maxT === 'number' && Number.isFinite(maxT)) {
      bucket.maxSum += maxT;
      bucket.maxCount += 1;
    }
    if (typeof minT === 'number' && Number.isFinite(minT)) {
      bucket.minSum += minT;
      bucket.minCount += 1;
    }
    if (typeof precip === 'number' && Number.isFinite(precip)) {
      bucket.precipSum += Math.max(0, precip);
    }
  }

  const points: MonthlyClimatePoint[] = buckets.map((b, idx) => {
    const avgMaxC = b.maxCount > 0 ? b.maxSum / b.maxCount : 0;
    const avgMinC = b.minCount > 0 ? b.minSum / b.minCount : 0;
    const avgMeanC = (avgMaxC + avgMinC) / 2;
    return {
      month: idx + 1,
      avgMaxC: Number(avgMaxC.toFixed(1)),
      avgMinC: Number(avgMinC.toFixed(1)),
      avgMeanC: Number(avgMeanC.toFixed(1)),
      totalPrecipMm: Number(b.precipSum.toFixed(1)),
      isBestMonth: false,
    };
  });

  // Score each month: ideal mean temp ~21.5°C, penalize heavy rain and extremes
  const scored = points.map((p) => {
    const tempPenalty = Math.abs(p.avgMeanC - 21.5) * 1.4;
    const rainPenalty = Math.min(p.totalPrecipMm / 25, 10);
    return {month: p.month, score: tempPenalty + rainPenalty};
  });

  scored.sort((a, b) => a.score - b.score);
  const topMonths = new Set(scored.slice(0, 3).map((s) => s.month));

  return points.map((p) => {
    const inComfortBand = p.avgMeanC >= 15.5 && p.avgMeanC <= 27.5 && p.totalPrecipMm <= 120;
    return {
      ...p,
      isBestMonth: inComfortBand || topMonths.has(p.month),
    };
  });
}

export async function fetchCountryMonthlyClimate(
  lat: number,
  lon: number,
  signal?: AbortSignal,
): Promise<MonthlyClimatePoint[]> {
  const url =
    `https://archive-api.open-meteo.com/v1/archive?latitude=${encodeURIComponent(lat.toFixed(3))}` +
    `&longitude=${encodeURIComponent(lon.toFixed(3))}` +
    `&start_date=2025-01-01&end_date=2025-12-31` +
    `&daily=temperature_2m_max,temperature_2m_min,precipitation_sum&timezone=auto`;

  const res = await fetch(url, {signal, mode: 'cors'});
  if (!res.ok) {
    throw new Error(`Open-Meteo climate archive failed (${res.status})`);
  }
  const parsed = ArchiveDailySchema.safeParse(await res.json());
  if (!parsed.success) return [];
  return aggregateMonthlyClimate(parsed.data.daily);
}
