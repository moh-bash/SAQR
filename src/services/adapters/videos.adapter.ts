import {z} from 'zod';
import type {CountryVideoItem} from '@/types/atlas';

export interface YouTubeSearchLink {
  id: 'tour' | 'documentary' | 'live' | 'food' | 'history';
  labelEn: string;
  labelAr: string;
  url: string;
}

const ArchiveDocSchema = z.object({
  identifier: z.string(),
  title: z.union([z.string(), z.array(z.string())]).nullish(),
  description: z.union([z.string(), z.array(z.string())]).nullish(),
  year: z.union([z.number(), z.string()]).nullish(),
  downloads: z.number().nullish(),
});

const ArchiveResponseSchema = z.object({
  response: z
    .object({
      docs: z.array(ArchiveDocSchema).nullish(),
    })
    .nullish(),
});

const CommonsVideoPageSchema = z.object({
  pageid: z.number().optional(),
  title: z.string(),
  imageinfo: z
    .array(
      z.object({
        url: z.string().nullish(),
        thumburl: z.string().nullish(),
        mime: z.string().nullish(),
        descriptionurl: z.string().nullish(),
        extmetadata: z
          .object({
            LicenseShortName: z.object({value: z.string().nullish()}).nullish(),
            ImageDescription: z.object({value: z.string().nullish()}).nullish(),
            DateTimeOriginal: z.object({value: z.string().nullish()}).nullish(),
          })
          .nullish(),
      }),
    )
    .nullish(),
});

const CommonsResponseSchema = z.object({
  error: z.object({code: z.string().nullish(), info: z.string().nullish()}).nullish(),
  query: z
    .object({
      pages: z.record(z.string(), CommonsVideoPageSchema).nullish(),
    })
    .nullish(),
});

function stripHtmlTags(raw: string): string {
  return raw.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
}

function firstString(val: string | string[] | null | undefined): string {
  if (!val) return '';
  return Array.isArray(val) ? (val[0] ?? '') : val;
}

export function normalizeArchiveDocs(rawDocs: Array<z.infer<typeof ArchiveDocSchema>>): CountryVideoItem[] {
  const seen = new Set<string>();
  const items: CountryVideoItem[] = [];
  for (const doc of rawDocs) {
    const id = doc.identifier?.trim();
    if (!id || seen.has(id)) continue;
    seen.add(id);
    const title = firstString(doc.title).trim() || id;
    const desc = stripHtmlTags(firstString(doc.description)).slice(0, 220);
    items.push({
      id: `archive:${id}`,
      title,
      description: desc,
      source: 'archive',
      thumbnailUrl: `https://archive.org/services/img/${encodeURIComponent(id)}`,
      playUrl: `https://archive.org/embed/${encodeURIComponent(id)}`,
      embedUrl: `https://archive.org/embed/${encodeURIComponent(id)}`,
      pageUrl: `https://archive.org/details/${encodeURIComponent(id)}`,
      mime: 'text/html',
      year: doc.year ? String(doc.year).slice(0, 4) : null,
      license: 'Internet Archive',
      downloads: typeof doc.downloads === 'number' ? doc.downloads : null,
    });
  }
  return items;
}

export function normalizeCommonsVideoPages(
  pages: Record<string, z.infer<typeof CommonsVideoPageSchema>>,
): CountryVideoItem[] {
  const items: CountryVideoItem[] = [];
  for (const page of Object.values(pages)) {
    const info = page.imageinfo?.[0];
    if (!info?.url) continue;
    const mime = (info.mime ?? '').toLowerCase();
    if (
      !mime.startsWith('video/') &&
      mime !== 'application/ogg' &&
      !/\.(mp4|webm|ogv|ogg)$/i.test(info.url)
    ) {
      continue;
    }
    const cleanTitle = page.title
      .replace(/^File:/i, '')
      .replace(/\.(webm|mp4|ogv|ogg)$/i, '')
      .replace(/_/g, ' ')
      .trim();
    const desc = stripHtmlTags(info.extmetadata?.ImageDescription?.value ?? '').slice(0, 220);
    const yearRaw = stripHtmlTags(info.extmetadata?.DateTimeOriginal?.value ?? '');
    const yearMatch = yearRaw.match(/\b(19|20)\d{2}\b/);
    const license = stripHtmlTags(info.extmetadata?.LicenseShortName?.value ?? '') || 'Wikimedia CC';

    items.push({
      id: `wikimedia:${page.pageid ?? cleanTitle}`,
      title: cleanTitle,
      description: desc,
      source: 'wikimedia',
      thumbnailUrl: info.thumburl ?? null,
      playUrl: info.url,
      embedUrl: null,
      pageUrl: info.descriptionurl ?? `https://commons.wikimedia.org/wiki/${encodeURIComponent(page.title)}`,
      mime: mime || 'video/webm',
      year: yearMatch ? yearMatch[0] : null,
      license,
      downloads: null,
    });
  }
  return items.slice(0, 10);
}

async function fetchInternetArchiveVideos(
  countryNameCommon: string,
  signal?: AbortSignal,
): Promise<CountryVideoItem[]> {
  const q = `title:("${countryNameCommon.replace(/"/g, '')}") AND mediatype:(movies)`;
  const url =
    `https://archive.org/advancedsearch.php?q=${encodeURIComponent(q)}` +
    `&fl[]=identifier&fl[]=title&fl[]=description&fl[]=year&fl[]=downloads` +
    `&sort[]=downloads+desc&rows=10&page=1&output=json`;
  const res = await fetch(url, {signal, mode: 'cors'});
  if (!res.ok) return [];
  const parsed = ArchiveResponseSchema.safeParse(await res.json());
  if (!parsed.success) return [];
  return normalizeArchiveDocs(parsed.data.response?.docs ?? []);
}

async function fetchWikimediaCommonsVideos(
  countryNameCommon: string,
  signal?: AbortSignal,
): Promise<CountryVideoItem[]> {
  const slug = countryNameCommon.trim().replace(/\s+/g, '_');
  const categoryCandidates = [
    `Category:Videos_of_${slug}`,
    `Category:Videos_from_${slug}`,
  ];

  // 1. Prefer categorymembers (avoids CirrusSearch throttling)
  for (const cat of categoryCandidates) {
    try {
      const catUrl =
        `https://commons.wikimedia.org/w/api.php?action=query&generator=categorymembers` +
        `&gcmtitle=${encodeURIComponent(cat)}&gcmtype=file&gcmlimit=12` +
        `&prop=imageinfo&iiprop=url|mime|extmetadata&iiurlwidth=480&format=json&origin=*`;
      const res = await fetch(catUrl, {signal, mode: 'cors'});
      if (!res.ok) continue;
      const parsed = CommonsResponseSchema.safeParse(await res.json());
      if (!parsed.success || parsed.data.error) continue;
      const items = normalizeCommonsVideoPages(parsed.data.query?.pages ?? {});
      if (items.length > 0) return items;
    } catch {
      // Try next category or fallback
    }
  }

  // 2. Fallback to CirrusSearch filetype:video
  try {
    const searchUrl =
      `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6` +
      `&gsrsearch=${encodeURIComponent(`${countryNameCommon} filetype:video`)}&gsrlimit=10` +
      `&prop=imageinfo&iiprop=url|mime|extmetadata&iiurlwidth=480&format=json&origin=*`;
    const res = await fetch(searchUrl, {signal, mode: 'cors'});
    if (!res.ok) return [];
    const parsed = CommonsResponseSchema.safeParse(await res.json());
    if (!parsed.success || parsed.data.error) return [];
    return normalizeCommonsVideoPages(parsed.data.query?.pages ?? {});
  } catch {
    return [];
  }
}

export async function fetchCountryVideos(
  countryNameCommon: string,
  signal?: AbortSignal,
): Promise<CountryVideoItem[]> {
  const [archiveRes, commonsRes] = await Promise.allSettled([
    fetchInternetArchiveVideos(countryNameCommon, signal),
    fetchWikimediaCommonsVideos(countryNameCommon, signal),
  ]);

  const archiveItems = archiveRes.status === 'fulfilled' ? archiveRes.value : [];
  const commonsItems = commonsRes.status === 'fulfilled' ? commonsRes.value : [];
  return [...commonsItems, ...archiveItems];
}

export function buildYouTubeSearchLinks(
  placeName: string,
  language: 'en' | 'ar',
): YouTubeSearchLink[] {
  const q = placeName.trim();
  const encode = (query: string) =>
    `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;

  if (language === 'ar') {
    return [
      {id: 'tour', labelAr: 'جولة سياحية 4K', labelEn: '4K Tour', url: encode(`جولة في ${q} 4K`)},
      {id: 'documentary', labelAr: 'فيلم وثائقي', labelEn: 'Documentary', url: encode(`وثائقي عن ${q}`)},
      {id: 'live', labelAr: 'بث مباشر', labelEn: 'Live Cam', url: encode(`${q} live cam بث مباشر`)},
      {id: 'food', labelAr: 'طعام الشارع', labelEn: 'Street Food', url: encode(`أكلات وطعام الشارع في ${q}`)},
      {id: 'history', labelAr: 'تاريخ وحضارة', labelEn: 'History', url: encode(`تاريخ ${q} وثائقي`)},
    ];
  }

  return [
    {id: 'tour', labelAr: 'جولة سياحية 4K', labelEn: '4K Travel Tour', url: encode(`${q} travel tour 4K`)},
    {id: 'documentary', labelAr: 'فيلم وثائقي', labelEn: 'Documentary', url: encode(`${q} documentary`)},
    {id: 'live', labelAr: 'بث مباشر', labelEn: 'Live Cam', url: encode(`${q} live cam`)},
    {id: 'food', labelAr: 'طعام الشارع', labelEn: 'Street Food', url: encode(`${q} street food`)},
    {id: 'history', labelAr: 'تاريخ وحضارة', labelEn: 'History', url: encode(`${q} history documentary`)},
  ];
}
