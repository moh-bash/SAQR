import {z} from 'zod';
import type {HealthEducationMetric} from '@/types/atlas';

const WbEntrySchema = z.object({
  indicator: z.object({id: z.string()}),
  date: z.string(),
  value: z.number().nullable(),
});

const WbTupleSchema = z.tuple([z.unknown(), z.array(WbEntrySchema).nullable()]);

const INDICATOR_META: ReadonlyArray<{
  code: string;
  id: HealthEducationMetric['id'];
  unit: HealthEducationMetric['unit'];
}> = [
  {code: 'SE.ADT.LITR.ZS', id: 'literacy', unit: 'percent'},
  {code: 'SE.SEC.ENRR', id: 'schoolEnrollment', unit: 'percent'},
  {code: 'SH.MED.PHYS.ZS', id: 'physicians', unit: 'per1000'},
  {code: 'SH.MED.BEDS.ZS', id: 'hospitalBeds', unit: 'per1000'},
  {code: 'SH.XPD.CHEX.GD.ZS', id: 'healthExpenditure', unit: 'percent'},
];

export async function fetchCountryHealthEducation(
  iso2: string,
  signal?: AbortSignal,
): Promise<HealthEducationMetric[]> {
  const code = iso2.trim().toUpperCase();
  if (!code) return [];
  const joined = INDICATOR_META.map((m) => m.code).join(';');
  const url = `https://api.worldbank.org/v2/country/${encodeURIComponent(code)}/indicator/${joined}?source=2&format=json&mrv=1`;

  const res = await fetch(url, {signal, mode: 'cors'});
  if (!res.ok) {
    throw new Error(`World Bank education/health request failed (${res.status})`);
  }

  const parsed = WbTupleSchema.safeParse(await res.json());
  const rows = parsed.success ? (parsed.data[1] ?? []) : [];
  const latestMap = new Map<string, {value: number; year: string}>();

  for (const row of rows) {
    if (typeof row.value !== 'number' || !Number.isFinite(row.value)) continue;
    const prev = latestMap.get(row.indicator.id);
    if (!prev || Number(row.date) >= Number(prev.year)) {
      latestMap.set(row.indicator.id, {value: row.value, year: row.date});
    }
  }

  return INDICATOR_META.map((meta) => {
    const found = latestMap.get(meta.code);
    return {
      id: meta.id,
      value: found ? found.value : null,
      year: found ? found.year : null,
      unit: meta.unit,
    };
  });
}
