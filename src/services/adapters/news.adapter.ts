import {z} from 'zod';
import {fetchPublicJson} from '@/services/api/http-client';
import type {CountryNewsItem} from '@/types/atlas';
import type {LanguageMode} from '@/types/preferences';

const WikinewsResponseSchema = z.object({
  query: z
    .object({
      search: z.array(
        z.object({
          pageid: z.number(),
          title: z.string(),
          snippet: z.string().nullish(),
          timestamp: z.string().nullish(),
        }),
      ),
    })
    .nullish(),
});

/**
 * Converts MediaWiki HTML search snippets to clean plain text without rendering HTML.
 */
export function stripHtmlToText(input: string): string {
  return input
    .replace(/<[^>]+>/g, '')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export async function fetchCountryNews(
  searchTerm: string,
  fallbackEnglishName: string,
  language: LanguageMode,
  signal?: AbortSignal,
): Promise<CountryNewsItem[]> {
  const query = async (lang: 'ar' | 'en', term: string): Promise<CountryNewsItem[]> => {
    const trimmed = term.trim();
    if (!trimmed) return [];
    const encoded = encodeURIComponent(trimmed);
    const data = await fetchPublicJson({
      sourceId: 'wikinews',
      url: `https://${lang}.wikinews.org/w/api.php?action=query&list=search&srsearch=${encoded}&srprop=snippet|timestamp&srlimit=10&format=json&origin=*`,
      schema: WikinewsResponseSchema,
      timeoutMs: 10_000,
      signal,
    });

    const items = data.query?.search ?? [];
    return items.map((item) => ({
      pageid: item.pageid,
      title: item.title,
      snippet: stripHtmlToText(item.snippet ?? ''),
      timestamp: item.timestamp ?? '',
      url: `https://${lang}.wikinews.org/wiki/${encodeURIComponent(item.title.replace(/ /g, '_'))}`,
      sourceName: lang === 'ar' ? 'ويكي الأخبار' : 'Wikinews',
    }));
  };

  if (language === 'ar') {
    const arItems = await query('ar', searchTerm).catch(() => []);
    if (arItems.length >= 3) return arItems;
    // Supplement with English Wikinews when Arabic coverage is sparse
    const enItems = await query('en', fallbackEnglishName).catch(() => []);
    return [...arItems, ...enItems].slice(0, 10);
  }

  return query('en', fallbackEnglishName);
}
