import {z} from 'zod';
import {fetchPublicJson} from '@/services/api/http-client';
import type {WorldBankMetric} from '@/types/atlas';

const WorldBankEntrySchema = z.object({
  date: z.string(),
  value: z.number().nullable(),
});

const WorldBankResponseSchema = z.tuple([
  z.unknown(),
  z.array(WorldBankEntrySchema).nullable(),
]);

const INDICATOR_DEFS: Array<{
  id: string;
  labelKey: WorldBankMetric['labelKey'];
  unit: WorldBankMetric['unit'];
}> = [
  {id: 'NY.GDP.MKTP.CD', labelKey: 'gdp', unit: 'usd'},
  {id: 'NY.GDP.PCAP.CD', labelKey: 'gdpPerCapita', unit: 'usd'},
  {id: 'NY.GDP.MKTP.KD.ZG', labelKey: 'gdpGrowth', unit: 'percent'},
  {id: 'FP.CPI.TOTL.ZG', labelKey: 'inflation', unit: 'percent'},
  {id: 'SL.UEM.TOTL.ZS', labelKey: 'unemployment', unit: 'percent'},
  {id: 'NE.EXP.GNFS.ZS', labelKey: 'exportsPctGdp', unit: 'percent'},
  {id: 'SP.DYN.LE00.IN', labelKey: 'lifeExpectancy', unit: 'years'},
  {id: 'IT.NET.USER.ZS', labelKey: 'internetUsers', unit: 'percent'},
  {id: 'SP.URB.TOTL.IN.ZS', labelKey: 'urbanPopulation', unit: 'percent'},
];

async function fetchSingleIndicator(
  iso2: string,
  def: (typeof INDICATOR_DEFS)[number],
  signal?: AbortSignal,
): Promise<WorldBankMetric> {
  try {
    const code = encodeURIComponent(iso2.toUpperCase());
    const response = await fetchPublicJson({
      sourceId: 'world-bank-indicators',
      url: `https://api.worldbank.org/v2/country/${code}/indicator/${def.id}?format=json&mrv=5&per_page=5`,
      schema: WorldBankResponseSchema,
      timeoutMs: 10_000,
      signal,
    });

    const rows = response[1] ?? [];
    const latestValid = rows.find((entry) => entry.value !== null && Number.isFinite(entry.value));

    return {
      id: def.id,
      labelKey: def.labelKey,
      value: latestValid?.value ?? null,
      year: latestValid?.date ?? null,
      unit: def.unit,
    };
  } catch {
    return {
      id: def.id,
      labelKey: def.labelKey,
      value: null,
      year: null,
      unit: def.unit,
    };
  }
}

export async function fetchCountryIndicators(
  iso2: string,
  signal?: AbortSignal,
): Promise<WorldBankMetric[]> {
  return Promise.all(INDICATOR_DEFS.map((def) => fetchSingleIndicator(iso2, def, signal)));
}

export async function fetchCountrySeries(
  iso2: string,
  indicatorId: 'SP.POP.TOTL' | 'NY.GDP.MKTP.CD' | 'NY.GDP.PCAP.CD' | 'SP.DYN.LE00.IN',
  perPage = 25,
  signal?: AbortSignal,
): Promise<Array<{year: string; value: number}>> {
  const code = encodeURIComponent(iso2.toUpperCase());
  const response = await fetchPublicJson({
    sourceId: 'world-bank-indicators',
    url: `https://api.worldbank.org/v2/country/${code}/indicator/${indicatorId}?format=json&per_page=${perPage}`,
    schema: WorldBankResponseSchema,
    timeoutMs: 12_000,
    signal,
  });

  const rows = response[1] ?? [];
  return rows
    .filter((entry): entry is {date: string; value: number} =>
      entry.value !== null && Number.isFinite(entry.value),
    )
    .map((entry) => ({year: entry.date, value: entry.value}))
    .sort((a, b) => Number(a.year) - Number(b.year));
}
