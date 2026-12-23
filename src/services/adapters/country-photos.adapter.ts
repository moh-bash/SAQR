import {z} from 'zod';
import {fetchPublicJson} from '@/services/api/http-client';

export interface CountryPhoto {
  id: number;
  title: string;
  thumbUrl: string;
  fullUrl: string;
  width: number;
  height: number;
  pageUrl: string;
  attribution: string;
}

const CommonsResponseSchema = z.object({
  query: z
    .object({
      pages: z
        .record(
          z.string(),
          z.object({
            pageid: z.number(),
            title: z.string(),
            imageinfo: z
              .array(
                z.object({
                  url: z.string().optional(),
                  thumburl: z.string().optional(),
                  width: z.number().optional(),
                  height: z.number().optional(),
                  descriptionurl: z.string().optional(),
                  mime: z.string().optional(),
                }),
              )
              .optional(),
          }),
        )
        .optional(),
    })
    .optional(),
});

const EXCLUDE_TITLE_RE =
  /(flag|map|coat[_ ]of[_ ]arms|locator|blank|emblem|seal|logo|icon|symbol|diagram|chart|stamp|coin|passport|visa|diagram|outline|location|border|administrative|provinces)/i;

function cleanPhotoTitle(raw: string): string {
  return raw
    .replace(/^File:/i, '')
    .replace(/\.[a-z0-9]{2,5}$/i, '')
    .replace(/[_-]+/g, ' ')
    .trim();
}

/**
 * Fetches curated landscape photos for a country/capital directly from Wikimedia Commons
 * (free, CC-licensed, CORS origin=*, zero API key).
 */
export async function fetchCountryPhotos(
  countryNameEn: string,
  capitalEn?: string,
  signal?: AbortSignal,
): Promise<CountryPhoto[]> {
  const queryText = capitalEn
    ? `${capitalEn} ${countryNameEn} landscape skyline`
    : `${countryNameEn} landscape architecture`;

  const url =
    'https://commons.wikimedia.org/w/api.php?' +
    new URLSearchParams({
      action: 'query',
      format: 'json',
      origin: '*',
      generator: 'search',
      gsrnamespace: '6',
      gsrlimit: '20',
      gsrsearch: `${queryText} filetype:bitmap`,
      prop: 'imageinfo',
      iiprop: 'url|size|mime',
      iiurlwidth: '960',
    }).toString();

  const data = await fetchPublicJson({
    sourceId: 'wikidata',
    url,
    schema: CommonsResponseSchema,
    timeoutMs: 10_000,
    signal,
  });

  const pages = Object.values(data.query?.pages ?? {});
  const results: CountryPhoto[] = [];

  for (const page of pages) {
    if (EXCLUDE_TITLE_RE.test(page.title)) continue;
    const info = page.imageinfo?.[0];
    if (!info || !info.thumburl) continue;
    if (info.mime && !/^image\/(jpeg|webp|png)$/i.test(info.mime)) continue;
    const w = info.width ?? 0;
    const h = info.height ?? 0;
    // Prefer landscape/square photography, skip tiny thumbnails and tall portraits
    if (w < 600 || h < 360) continue;
    if (w / Math.max(1, h) < 0.95) continue;

    results.push({
      id: page.pageid,
      title: cleanPhotoTitle(page.title),
      thumbUrl: info.thumburl,
      fullUrl: info.url ?? info.thumburl,
      width: w,
      height: h,
      pageUrl: info.descriptionurl ?? `https://commons.wikimedia.org/wiki/${encodeURIComponent(page.title)}`,
      attribution: 'Wikimedia Commons',
    });
  }

  return results.slice(0, 10);
}
