import {z} from 'zod';
import type {CountryBookItem} from '@/types/atlas';

export type BookTopicFilter = 'all' | 'history' | 'travel' | 'literature';

const OpenLibraryDocSchema = z.object({
  key: z.string(),
  title: z.string(),
  author_name: z.array(z.string()).nullish(),
  first_publish_year: z.number().nullish(),
  cover_i: z.number().nullish(),
});

const OpenLibraryResponseSchema = z.object({
  docs: z.array(OpenLibraryDocSchema).nullish(),
});

export function normalizeOpenLibraryDocs(
  docs: Array<z.infer<typeof OpenLibraryDocSchema>>,
): CountryBookItem[] {
  const seen = new Set<string>();
  const out: CountryBookItem[] = [];

  for (const doc of docs) {
    const key = doc.key?.trim();
    const title = doc.title?.trim();
    if (!key || !title) continue;
    const dedupe = title.toLowerCase();
    if (seen.has(dedupe) || seen.has(key)) continue;
    seen.add(dedupe);
    seen.add(key);

    const coverUrl =
      typeof doc.cover_i === 'number' && doc.cover_i > 0
        ? `https://covers.openlibrary.org/b/id/${doc.cover_i}-M.jpg`
        : null;

    out.push({
      id: key,
      title,
      author: doc.author_name?.[0]?.trim() || null,
      firstPublishYear:
        typeof doc.first_publish_year === 'number' && doc.first_publish_year > 0
          ? doc.first_publish_year
          : null,
      coverUrl,
      url: `https://openlibrary.org${key.startsWith('/') ? key : `/${key}`}`,
    });
  }

  // Prioritize books that have cover images
  out.sort((a, b) => Number(Boolean(b.coverUrl)) - Number(Boolean(a.coverUrl)));
  return out.slice(0, 12);
}

export async function fetchCountryBooks(
  countryNameCommon: string,
  topic: BookTopicFilter = 'all',
  signal?: AbortSignal,
): Promise<CountryBookItem[]> {
  const base = countryNameCommon.trim();
  if (!base) return [];

  const topicSuffix =
    topic === 'history'
      ? ' history'
      : topic === 'travel'
        ? ' travel guide'
        : topic === 'literature'
          ? ' literature fiction'
          : '';

  const url =
    `https://openlibrary.org/search.json?q=${encodeURIComponent(`${base}${topicSuffix}`)}` +
    `&fields=key,title,author_name,first_publish_year,cover_i&limit=16`;

  const res = await fetch(url, {signal, mode: 'cors'});
  if (!res.ok) {
    throw new Error(`Open Library request failed (${res.status})`);
  }

  const parsed = OpenLibraryResponseSchema.safeParse(await res.json());
  if (!parsed.success) return [];
  return normalizeOpenLibraryDocs(parsed.data.docs ?? []);
}
