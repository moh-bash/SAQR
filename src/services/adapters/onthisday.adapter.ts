import {z} from 'zod';
import {fetchPublicJson} from '@/services/api/http-client';
import type {OnThisDayEvent} from '@/types/atlas';
import type {LanguageMode} from '@/types/preferences';

const OnThisDaySchema = z.object({
  events: z
    .array(
      z.object({
        year: z.number(),
        text: z.string(),
        pages: z
          .array(
            z.object({
              title: z.string().nullish(),
              displaytitle: z.string().nullish(),
              content_urls: z
                .object({
                  desktop: z.object({page: z.string().nullish()}).nullish(),
                })
                .nullish(),
              thumbnail: z.object({source: z.string().nullish()}).nullish(),
            }),
          )
          .nullish(),
      }),
    )
    .nullish(),
});

/**
 * Fetches Wikipedia "On This Day" historical events via Wikimedia Feed API.
 * Prioritizes events matching the selected country's name, capital, or demonym;
 * falls back cleanly to today's top historical events.
 */
export async function fetchOnThisDayEvents(
  countryNameEn: string,
  countryNameAr: string,
  capital: string | undefined,
  language: LanguageMode,
  signal?: AbortSignal,
): Promise<OnThisDayEvent[]> {
  const now = new Date();
  const mm = String(now.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(now.getUTCDate()).padStart(2, '0');

  const hosts = language === 'ar' ? ['ar', 'en'] : ['en', 'ar'];
  let rawEvents: NonNullable<z.infer<typeof OnThisDaySchema>['events']> = [];

  for (const lang of hosts) {
    try {
      const data = await fetchPublicJson({
        sourceId: 'wikipedia',
        url: `https://api.wikimedia.org/feed/v1/wikipedia/${lang}/onthisday/events/${mm}/${dd}`,
        schema: OnThisDaySchema,
        timeoutMs: 10_000,
        signal,
      });
      if (data.events && data.events.length > 0) {
        rawEvents = data.events;
        break;
      }
    } catch {
      // Try secondary language host
    }
  }

  const needles = [countryNameEn, countryNameAr, capital]
    .filter((s): s is string => Boolean(s && s.trim().length >= 3))
    .map((s) => s.trim().toLowerCase());

  const mapped: OnThisDayEvent[] = rawEvents.map((ev) => {
    const firstPage = ev.pages?.[0];
    const haystack = `${ev.text} ${firstPage?.title ?? ''}`.toLowerCase();
    const matchedCountry = needles.some((needle) => haystack.includes(needle));
    return {
      year: ev.year,
      text: ev.text,
      title: firstPage?.title ? firstPage.title.replace(/_/g, ' ') : null,
      url: firstPage?.content_urls?.desktop?.page ?? null,
      thumbnail: firstPage?.thumbnail?.source ?? null,
      matchedCountry,
    };
  });

  const matching = mapped.filter((e) => e.matchedCountry).sort((a, b) => b.year - a.year);
  if (matching.length >= 3) return matching.slice(0, 12);

  // Merge country matches first, then recent notable world events
  const others = mapped
    .filter((e) => !e.matchedCountry)
    .sort((a, b) => b.year - a.year)
    .slice(0, Math.max(0, 12 - matching.length));

  return [...matching, ...others];
}
