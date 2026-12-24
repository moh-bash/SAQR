import {z} from 'zod';
import type {DemographicSnapshot} from '@/types/atlas';

const WbRowSchema = z.object({
  indicator: z.object({id: z.string()}),
  date: z.string(),
  value: z.number().nullable(),
});

const WbTupleSchema = z.tuple([z.unknown(), z.array(WbRowSchema).nullable()]);

const INDICATORS = [
  'SP.POP.GROW',
  'SP.POP.0014.TO.ZS',
  'SP.POP.1564.TO.ZS',
  'SP.POP.65UP.TO.ZS',
  'SP.URB.TOTL.IN.ZS',
  'SP.DYN.TFRT.IN',
  'SP.DYN.LE00.IN',
] as const;

export function parseDemographicsRows(rows: Array<z.infer<typeof WbRowSchema>>): DemographicSnapshot {
  const latest = new Map<string, {value: number; year: string}>();
  let newestYear: string | null = null;

  for (const row of rows) {
    if (typeof row.value !== 'number' || !Number.isFinite(row.value)) continue;
    const prev = latest.get(row.indicator.id);
    if (!prev || Number(row.date) >= Number(prev.year)) {
      latest.set(row.indicator.id, {value: row.value, year: row.date});
      if (!newestYear || Number(row.date) > Number(newestYear)) {
        newestYear = row.date;
      }
    }
  }

  return {
    popGrowthPct: latest.get('SP.POP.GROW')?.value ?? null,
    youthPct: latest.get('SP.POP.0014.TO.ZS')?.value ?? null,
    workingAgePct: latest.get('SP.POP.1564.TO.ZS')?.value ?? null,
    seniorPct: latest.get('SP.POP.65UP.TO.ZS')?.value ?? null,
    urbanPct: latest.get('SP.URB.TOTL.IN.ZS')?.value ?? null,
    fertilityRate: latest.get('SP.DYN.TFRT.IN')?.value ?? null,
    lifeExpectancyYrs: latest.get('SP.DYN.LE00.IN')?.value ?? null,
    year: newestYear,
  };
}

export async function fetchCountryDemographics(
  iso2: string,
  signal?: AbortSignal,
): Promise<DemographicSnapshot> {
  const code = iso2.trim().toUpperCase();
  if (!code) {
    return parseDemographicsRows([]);
  }
  const url = `https://api.worldbank.org/v2/country/${encodeURIComponent(code)}/indicator/${INDICATORS.join(';')}?source=2&format=json&mrv=1`;
  const res = await fetch(url, {signal, mode: 'cors'});
  if (!res.ok) {
    throw new Error(`World Bank demographics request failed (${res.status})`);
  }
  const parsed = WbTupleSchema.safeParse(await res.json());
  const rows = parsed.success ? (parsed.data[1] ?? []) : [];
  return parseDemographicsRows(rows);
}
