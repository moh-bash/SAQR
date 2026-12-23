import {z} from 'zod';
import {fetchPublicJson} from '@/services/api/http-client';

const BulkWbEntrySchema = z.object({
  country: z.object({id: z.string(), value: z.string()}),
  countryiso3code: z.string().optional(),
  date: z.string(),
  value: z.number().nullable(),
});

const BulkWbResponseSchema = z.tuple([
  z.unknown(),
  z.array(BulkWbEntrySchema).nullable(),
]);

export interface BulkCountryValue {
  iso2: string;
  iso3: string;
  value: number;
  year: string;
}

export type BulkWbIndicatorKey =
  | 'renewable'
  | 'co2'
  | 'gdp'
  | 'gdpPerCapita'
  | 'lifeExpectancy'
  | 'internetUsers';

const INDICATOR_CODES: Record<BulkWbIndicatorKey, {primary: string; fallback?: string}> = {
  renewable: {primary: 'EG.FEC.RNEW.ZS', fallback: 'EG.ELC.RNEW.ZS'},
  co2: {primary: 'EN.GHG.CO2.PC.CE.AR5', fallback: 'EN.ATM.CO2E.PC'},
  gdp: {primary: 'NY.GDP.MKTP.CD'},
  gdpPerCapita: {primary: 'NY.GDP.PCAP.CD'},
  lifeExpectancy: {primary: 'SP.DYN.LE00.IN'},
  internetUsers: {primary: 'IT.NET.USER.ZS'},
};

async function fetchBulkIndicatorRaw(
  indicatorCode: string,
  signal?: AbortSignal,
): Promise<BulkCountryValue[]> {
  const res = await fetchPublicJson({
    sourceId: 'world-bank-indicators',
    url: `https://api.worldbank.org/v2/country/all/indicator/${indicatorCode}?format=json&mrnev=1&per_page=320`,
    schema: BulkWbResponseSchema,
    timeoutMs: 14_000,
    signal,
  });

  const rows = res[1] ?? [];
  const byIso = new Map<string, BulkCountryValue>();

  for (const row of rows) {
    if (row.value === null || !Number.isFinite(row.value)) continue;
    const iso2 = row.country.id.toUpperCase();
    const iso3 = (row.countryiso3code ?? '').toUpperCase();
    // Skip aggregate regions (World Bank uses non-country IDs or blank ISO3)
    if (!/^[A-Z]{2}$/.test(iso2) || !/^[A-Z]{3}$/.test(iso3)) continue;
    const prev = byIso.get(iso2);
    if (!prev || Number(row.date) > Number(prev.year)) {
      byIso.set(iso2, {iso2, iso3, value: row.value, year: row.date});
    }
  }
  return Array.from(byIso.values());
}

export async function fetchGlobalWorldBankRanking(
  key: BulkWbIndicatorKey,
  signal?: AbortSignal,
): Promise<BulkCountryValue[]> {
  const spec = INDICATOR_CODES[key];
  try {
    const primary = await fetchBulkIndicatorRaw(spec.primary, signal);
    if (primary.length > 10) return primary;
  } catch {
    // Fall back if available
  }
  if (spec.fallback) {
    return fetchBulkIndicatorRaw(spec.fallback, signal).catch(() => []);
  }
  return [];
}

const WikidataInceptionSchema = z.object({
  results: z.object({
    bindings: z.array(
      z.object({
        iso2: z.object({value: z.string()}),
        inception: z.object({value: z.string()}),
      }),
    ),
  }),
});

/**
 * Fetches sovereign country inception/founding years from Wikidata SPARQL (open CC0, zero API key).
 */
export async function fetchCountryFoundingYears(
  signal?: AbortSignal,
): Promise<Record<string, number>> {
  const query = `
SELECT ?iso2 (MIN(?date) AS ?inception) WHERE {
  ?country wdt:P31 wd:Q3624078;
           wdt:P297 ?iso2;
           wdt:P571 ?date.
} GROUP BY ?iso2`.trim();

  const url = `https://query.wikidata.org/sparql?format=json&query=${encodeURIComponent(query)}`;
  try {
    const res = await fetchPublicJson({
      sourceId: 'wikidata',
      url,
      schema: WikidataInceptionSchema,
      timeoutMs: 14_000,
      signal,
    });
    const out: Record<string, number> = {};
    for (const row of res.results.bindings) {
      const iso = row.iso2.value.toUpperCase();
      const raw = row.inception.value;
      // Handle BCE (-YYYY) and CE (YYYY) ISO date strings
      const match = raw.match(/^(-?\d{1,5})-/);
      if (!match) continue;
      const year = Number(match[1]);
      if (Number.isFinite(year) && year <= new Date().getFullYear()) {
        out[iso] = year;
      }
    }
    return out;
  } catch {
    return {};
  }
}
