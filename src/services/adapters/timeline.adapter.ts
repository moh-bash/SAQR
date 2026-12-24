import {z} from 'zod';
import type {CountryTimelineEvent} from '@/types/atlas';

const SparqlBindingValue = z.object({value: z.string()});

const TimelineResponseSchema = z.object({
  results: z.object({
    bindings: z.array(
      z.object({
        event: SparqlBindingValue,
        eventLabel: SparqlBindingValue.optional(),
        date: SparqlBindingValue,
        typeLabel: SparqlBindingValue.optional(),
        article: SparqlBindingValue.optional(),
      }),
    ),
  }),
});

export async function fetchCountryHistoricalTimeline(
  iso2: string,
  language: 'en' | 'ar',
  signal?: AbortSignal,
): Promise<CountryTimelineEvent[]> {
  const code = iso2.trim().toUpperCase();
  if (!code || code.length !== 2) return [];
  const wikiLang = language === 'ar' ? 'ar' : 'en';

  const sparql = `
SELECT DISTINCT ?event ?eventLabel ?date ?typeLabel ?article WHERE {
  ?country wdt:P297 "${code}".
  VALUES ?type { wd:Q192909 wd:Q178561 wd:Q131569 wd:Q10931 wd:Q198 wd:Q1656682 }
  ?event wdt:P31 ?type;
         wdt:P17 ?country;
         wdt:P585 ?date.
  OPTIONAL {
    ?article schema:about ?event;
             schema:isPartOf <https://${wikiLang}.wikipedia.org/>.
  }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "${wikiLang},en". }
}
ORDER BY DESC(?date)
LIMIT 16
`.trim();

  const url = `https://query.wikidata.org/sparql?format=json&query=${encodeURIComponent(sparql)}`;
  const res = await fetch(url, {
    signal,
    mode: 'cors',
    headers: {Accept: 'application/sparql-results+json'},
  });
  if (!res.ok) return [];

  const parsed = TimelineResponseSchema.safeParse(await res.json());
  if (!parsed.success) return [];

  const seen = new Set<string>();
  const events: CountryTimelineEvent[] = [];

  for (const row of parsed.data.results.bindings) {
    const id = row.event.value;
    if (seen.has(id)) continue;
    const title = row.eventLabel?.value?.trim() ?? '';
    if (!title || /^Q\d+$/.test(title)) continue;
    seen.add(id);

    const rawDate = row.date.value.slice(0, 10);
    const yearMatch = row.date.value.match(/^-?\d{1,4}/);
    const year = yearMatch ? yearMatch[0].replace(/^0+/, '') || '0' : rawDate.slice(0, 4);

    events.push({
      id,
      title,
      date: rawDate,
      year,
      category: row.typeLabel?.value?.trim() || null,
      articleUrl: row.article?.value?.trim() || null,
    });
  }

  return events;
}
