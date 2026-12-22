import {z} from 'zod';
import {fetchPublicJson} from '@/services/api/http-client';
import type {CountryWikidataProfile} from '@/types/atlas';
import type {LanguageMode} from '@/types/preferences';

const BindingValueSchema = z.object({
  type: z.string(),
  value: z.string(),
  'xml:lang': z.string().optional(),
});

const WikidataSparqlSchema = z.object({
  results: z.object({
    bindings: z.array(z.record(z.string(), BindingValueSchema)),
  }),
});

const WikipediaSummarySchema = z.object({
  extract: z.string().optional(),
  content_urls: z
    .object({
      desktop: z
        .object({
          page: z.string().optional(),
        })
        .optional(),
    })
    .optional(),
});

function pickValue(
  row: Record<string, z.infer<typeof BindingValueSchema>> | undefined,
  key: string,
): string | null {
  const val = row?.[key]?.value?.trim();
  if (!val || /^Q\d+$/.test(val)) return null;
  return val;
}

function buildCountryQuery(iso2: string, lang: LanguageMode, sovereignOnly: boolean): string {
  const langOrder = lang === 'ar' ? 'ar,en' : 'en,ar';
  const safeCode = iso2.toUpperCase().replace(/[^A-Z]/g, '');
  const sovereignClause = sovereignOnly ? '?country wdt:P31 wd:Q3624078.' : '';

  return `
    SELECT
      ?countryLabel
      ?headOfStateLabel
      ?headOfGovLabel
      ?drivingSideLabel
      ?governmentLabel
      ?anthemLabel
      ?mottoLabel
      ?inception
      ?officialWebsite
      ?capitalLabel
      ?continentLabel
      ?population
      ?area
      ?coatOfArms
    WHERE {
      ?country wdt:P297 "${safeCode}".
      ${sovereignClause}
      OPTIONAL { ?country wdt:P35 ?headOfState. }
      OPTIONAL { ?country wdt:P6 ?headOfGov. }
      OPTIONAL { ?country wdt:P1622 ?drivingSide. }
      OPTIONAL { ?country wdt:P122 ?government. }
      OPTIONAL { ?country wdt:P85 ?anthem. }
      OPTIONAL { ?country wdt:P1451 ?motto. }
      OPTIONAL { ?country wdt:P571 ?inception. }
      OPTIONAL { ?country wdt:P856 ?officialWebsite. }
      OPTIONAL { ?country wdt:P36 ?capital. }
      OPTIONAL { ?country wdt:P30 ?continent. }
      OPTIONAL { ?country wdt:P1082 ?population. }
      OPTIONAL { ?country wdt:P2046 ?area. }
      OPTIONAL { ?country wdt:P94 ?coatOfArms. }
      SERVICE wikibase:label { bd:serviceParam wikibase:language "${langOrder}". }
    }
    ORDER BY DESC(?population)
    LIMIT 1
  `.trim();
}

async function fetchWikidataRow(
  iso2: string,
  lang: LanguageMode,
  sovereignOnly: boolean,
  signal?: AbortSignal,
) {
  const query = buildCountryQuery(iso2, lang, sovereignOnly);
  const url = `https://query.wikidata.org/sparql?format=json&query=${encodeURIComponent(query)}`;
  const data = await fetchPublicJson({
    sourceId: 'wikidata',
    url,
    schema: WikidataSparqlSchema,
    timeoutMs: 10_000,
    signal,
  });
  return data.results.bindings[0];
}

async function fetchWikipediaSummary(
  title: string,
  lang: LanguageMode,
  signal?: AbortSignal,
): Promise<{extract: string | null; url: string | null}> {
  if (!title.trim()) return {extract: null, url: null};
  const wikiHost = lang === 'ar' ? 'ar.wikipedia.org' : 'en.wikipedia.org';
  try {
    const data = await fetchPublicJson({
      sourceId: 'wikipedia',
      url: `https://${wikiHost}/api/rest_v1/page/summary/${encodeURIComponent(title)}`,
      schema: WikipediaSummarySchema,
      timeoutMs: 8_000,
      signal,
    });
    return {
      extract: data.extract ?? null,
      url: data.content_urls?.desktop?.page ?? null,
    };
  } catch {
    return {extract: null, url: null};
  }
}

/**
 * Fetches rich open-source civic, political, and cultural country data
 * directly from Wikidata SPARQL and Wikipedia REST Summary API (both CORS-open).
 */
export async function fetchCountryWikidataProfile(
  iso2: string,
  localizedName: string,
  fallbackEnglishName: string,
  lang: LanguageMode,
  signal?: AbortSignal,
): Promise<CountryWikidataProfile> {
  const [wikidataResult, wikiSummaryResult] = await Promise.allSettled([
    (async () => {
      const primary = await fetchWikidataRow(iso2, lang, true, signal);
      if (primary) return primary;
      return fetchWikidataRow(iso2, lang, false, signal);
    })(),
    (async () => {
      const primary = await fetchWikipediaSummary(localizedName, lang, signal);
      if (primary.extract) return primary;
      if (lang === 'ar' && fallbackEnglishName !== localizedName) {
        return fetchWikipediaSummary(fallbackEnglishName, 'en', signal);
      }
      return primary;
    })(),
  ]);

  const row = wikidataResult.status === 'fulfilled' ? wikidataResult.value : undefined;
  const wiki =
    wikiSummaryResult.status === 'fulfilled'
      ? wikiSummaryResult.value
      : {extract: null, url: null};

  const popRaw = pickValue(row, 'population');
  const areaRaw = pickValue(row, 'area');
  const inceptionRaw = pickValue(row, 'inception');

  return {
    headOfState: pickValue(row, 'headOfStateLabel'),
    headOfGovernment: pickValue(row, 'headOfGovLabel'),
    drivingSide: pickValue(row, 'drivingSideLabel'),
    governmentForm: pickValue(row, 'governmentLabel'),
    nationalAnthem: pickValue(row, 'anthemLabel'),
    motto: pickValue(row, 'mottoLabel'),
    inceptionDate: inceptionRaw ? inceptionRaw.slice(0, 10) : null,
    officialWebsite: pickValue(row, 'officialWebsite'),
    capitalLocalized: pickValue(row, 'capitalLabel'),
    continentLocalized: pickValue(row, 'continentLabel'),
    wikidataPopulation: popRaw && Number.isFinite(Number(popRaw)) ? Number(popRaw) : null,
    wikidataArea: areaRaw && Number.isFinite(Number(areaRaw)) ? Number(areaRaw) : null,
    coatOfArmsUrl: pickValue(row, 'coatOfArms'),
    wikipediaSummary: wiki.extract,
    wikipediaUrl: wiki.url,
  };
}
