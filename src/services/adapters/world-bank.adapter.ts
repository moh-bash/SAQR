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
      url: `https://api.worldbank.org/v2/country/${code}/indicator/${def.id}?format=json&mrv=10&per_page=10`,
      schema: WorldBankResponseSchema,
      timeoutMs: 10_000,
      signal,
    });

    const rows = response[1] ?? [];
    const history = rows
      .filter(
        (entry): entry is {date: string; value: number} =>
          entry.value !== null && Number.isFinite(entry.value),
      )
      .map((entry) => ({year: entry.date, value: entry.value}))
      .sort((a, b) => Number(a.year) - Number(b.year));
    const latestValid = history[history.length - 1] ?? null;

    return {
      id: def.id,
      labelKey: def.labelKey,
      value: latestValid?.value ?? null,
      year: latestValid?.year ?? null,
      unit: def.unit,
      history,
    };
  } catch {
    return {
      id: def.id,
      labelKey: def.labelKey,
      value: null,
      year: null,
      unit: def.unit,
      history: [],
    };
  }
}

export async function fetchCountryIndicators(
  iso2: string,
  signal?: AbortSignal,
): Promise<WorldBankMetric[]> {
  return Promise.all(INDICATOR_DEFS.map((def) => fetchSingleIndicator(iso2, def, signal)));
}

export type CompareIndicatorId =
  | 'SP.POP.TOTL'
  | 'NY.GDP.MKTP.CD'
  | 'NY.GDP.PCAP.CD'
  | 'SP.DYN.LE00.IN'
  | 'EG.FEC.RNEW.ZS'
  | 'EN.GHG.CO2.PC.CE.AR5';

async function fetchIndicatorRows(
  code: string,
  indicatorId: string,
  perPage: number,
  signal?: AbortSignal,
): Promise<Array<{year: string; value: number}>> {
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

export async function fetchCountrySeries(
  iso2: string,
  indicatorId: CompareIndicatorId,
  perPage = 25,
  signal?: AbortSignal,
): Promise<Array<{year: string; value: number}>> {
  const code = encodeURIComponent(iso2.toUpperCase());
  try {
    const primary = await fetchIndicatorRows(code, indicatorId, perPage, signal);
    if (primary.length > 0) return primary;
  } catch {
    // Fall through to legacy indicator fallback if applicable
  }
  if (indicatorId === 'EN.GHG.CO2.PC.CE.AR5') {
    return fetchIndicatorRows(code, 'EN.ATM.CO2E.PC', perPage, signal).catch(() => []);
  }
  if (indicatorId === 'EG.FEC.RNEW.ZS') {
    return fetchIndicatorRows(code, 'EG.ELC.RNEW.ZS', perPage, signal).catch(() => []);
  }
  return [];
}
