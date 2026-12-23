import {z} from 'zod';
import {fetchPublicJson} from '@/services/api/http-client';
import type {ExchangeRatesResult, PublicHoliday} from '@/types/atlas';

const NagerHolidaySchema = z.array(
  z.object({
    date: z.string(),
    localName: z.string(),
    name: z.string(),
    global: z.boolean().nullish(),
    types: z.array(z.string()).nullish(),
  }),
);

const FrankfurterSchema = z.object({
  base: z.string(),
  date: z.string(),
  rates: z.record(z.string(), z.number()),
});

const OpenErApiSchema = z.object({
  result: z.string(),
  base_code: z.string(),
  time_last_update_utc: z.string().nullish(),
  rates: z.record(z.string(), z.number()),
});

export async function fetchPublicHolidays(
  iso2: string,
  year: number = new Date().getFullYear(),
  signal?: AbortSignal,
): Promise<PublicHoliday[]> {
  const code = encodeURIComponent(iso2.toUpperCase());
  const rows = await fetchPublicJson({
    sourceId: 'nager-date',
    url: `https://date.nager.at/api/v3/PublicHolidays/${year}/${code}`,
    schema: NagerHolidaySchema,
    timeoutMs: 10_000,
    signal,
  });

  return rows
    .map((h) => ({
      date: h.date,
      localName: h.localName,
      name: h.name,
      global: h.global ?? true,
      types: h.types ?? [],
    }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

export async function fetchExchangeRatesForCurrency(
  currencyCode: string,
  signal?: AbortSignal,
): Promise<ExchangeRatesResult | null> {
  const code = currencyCode.trim().toUpperCase();
  if (!code || code.length !== 3) return null;

  // Prefer Frankfurter (ECB) for major currencies
  try {
    const ff = await fetchPublicJson({
      sourceId: 'frankfurter-fx',
      url: `https://api.frankfurter.dev/v1/latest?base=${encodeURIComponent(code)}`,
      schema: FrankfurterSchema,
      timeoutMs: 8_000,
      signal,
    });
    return {
      base: ff.base,
      date: ff.date,
      provider: 'frankfurter',
      rates: ff.rates,
    };
  } catch {
    // Fallback to Open ER-API for extended currencies (SYP, EGP, SAR, AED, IQD, JOD, etc.)
    try {
      const er = await fetchPublicJson({
        sourceId: 'frankfurter-fx',
        url: `https://open.er-api.com/v6/latest/${encodeURIComponent(code)}`,
        schema: OpenErApiSchema,
        timeoutMs: 10_000,
        signal,
      });
      if (er.result !== 'success') return null;
      return {
        base: er.base_code,
        date: er.time_last_update_utc
          ? new Date(er.time_last_update_utc).toISOString().slice(0, 10)
          : new Date().toISOString().slice(0, 10),
        provider: 'open-er-api',
        rates: er.rates,
      };
    } catch {
      return null;
    }
  }
}
