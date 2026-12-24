import {z} from 'zod';
import {fetchPublicJson} from '@/services/api/http-client';
import type {CountryNewsItem} from '@/types/atlas';
import type {LanguageMode} from '@/types/preferences';

const Rss2JsonItemSchema = z.object({
  title: z.string(),
  pubDate: z.string().nullish(),
  link: z.string(),
  guid: z.string().nullish(),
  author: z.string().nullish(),
  thumbnail: z.string().nullish(),
  description: z.string().nullish(),
  content: z.string().nullish(),
  enclosure: z
    .union([
      z.object({link: z.string().nullish(), thumbnail: z.string().nullish()}),
      z.array(z.unknown()),
    ])
    .nullish(),
});

const Rss2JsonResponseSchema = z.object({
  status: z.string(),
  items: z.array(Rss2JsonItemSchema).nullish(),
});

const GdeltArticleSchema = z.object({
  url: z.string(),
  title: z.string(),
  seendate: z.string().nullish(),
  socialimage: z.string().nullish(),
  domain: z.string().nullish(),
  sourcecountry: z.string().nullish(),
});

const GdeltDocResponseSchema = z.object({
  articles: z.array(GdeltArticleSchema).nullish(),
});

/**
 * Parses GDELT seendate format ("YYYYMMDDTHHMMSSZ") into an ISO-8601 timestamp string.
 */
export function parseGdeltSeenDate(raw?: string | null): string {
  if (!raw) return '';
  const cleaned = raw.trim();
  const match = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z?$/i.exec(cleaned);
  if (match) {
    const [, y, mo, d, h, mi, s] = match;
    const iso = `${y}-${mo}-${d}T${h}:${mi}:${s}Z`;
    const parsed = Date.parse(iso);
    if (!Number.isNaN(parsed)) return iso;
  }
  const fallback = Date.parse(cleaned);
  return Number.isNaN(fallback) ? '' : new Date(fallback).toISOString();
}

/**
 * Parses rss2json pubDate ("YYYY-MM-DD HH:mm:ss") or RFC-822 into an ISO-8601 timestamp string.
 */
export function parseRssPubDate(raw?: string | null): string {
  if (!raw) return '';
  const cleaned = raw.trim();
  if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(cleaned)) {
    const iso = `${cleaned.replace(' ', 'T')}Z`;
    if (!Number.isNaN(Date.parse(iso))) return iso;
  }
  const parsed = Date.parse(cleaned);
  return Number.isNaN(parsed) ? '' : new Date(parsed).toISOString();
}

/**
 * Converts HTML entities or stray tags to clean plain text.
 */
export function stripHtmlToText(input: string): string {
  return input
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function stableHashId(value: string): number {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function sanitizeImageUrl(raw?: string | null): string | null {
  if (!raw) return null;
  let trimmed = raw.trim().replace(/&amp;/g, '&');
  if (trimmed.startsWith('http://www.bing.com/th?')) {
    trimmed = trimmed.replace(/^http:\/\//i, 'https://');
  }
  if (!trimmed.startsWith('https://')) return null;
  if (trimmed.includes('bing.com/th?') && !trimmed.includes('&w=')) {
    trimmed = `${trimmed}&w=320&h=200&c=14`;
  }
  return trimmed;
}

/**
 * Unwraps Bing News apiclick redirect links to extract the real publisher URL and clean hostname.
 */
export function unwrapBingNewsUrl(rawUrl: string): {url: string; domain: string | null} {
  const cleaned = rawUrl.trim().replace(/&amp;/g, '&');
  try {
    const parsed = new URL(cleaned);
    const target = parsed.searchParams.get('url');
    if (target && /^https?:\/\//i.test(target)) {
      const targetUrl = new URL(target);
      return {
        url: target,
        domain: targetUrl.hostname.replace(/^www\./i, '').toLowerCase(),
      };
    }
    return {
      url: cleaned,
      domain: parsed.hostname.replace(/^www\./i, '').toLowerCase(),
    };
  } catch {
    return {url: cleaned, domain: null};
  }
}

function extractEnclosureImage(
  enclosure: z.infer<typeof Rss2JsonItemSchema>['enclosure'],
): string | null {
  if (!enclosure || Array.isArray(enclosure)) return null;
  return sanitizeImageUrl(enclosure.thumbnail || enclosure.link);
}

/**
 * Cleans article description snippets (drops Google News anchor-only boilerplate that duplicates title).
 */
function extractCleanSnippet(
  rawDesc: string | null | undefined,
  rawContent: string | null | undefined,
  title: string,
): string {
  const candidate = stripHtmlToText(rawDesc || rawContent || '');
  if (!candidate || candidate.length < 18) return '';
  const normTitle = title.toLowerCase().trim();
  const normCand = candidate.toLowerCase().trim();
  if (normCand === normTitle || (normCand.startsWith(normTitle) && normCand.length - normTitle.length < 30)) {
    return '';
  }
  return candidate.length > 220 ? `${candidate.slice(0, 217).trim()}…` : candidate;
}

/**
 * Splits Google News RSS headlines like "Headline text - Publisher Name"
 * into a clean title and source name.
 */
export function splitGoogleNewsTitle(rawTitle: string): {title: string; source: string | null} {
  const cleaned = stripHtmlToText(rawTitle);
  const sepIdx = cleaned.lastIndexOf(' - ');
  if (sepIdx > 12 && sepIdx < cleaned.length - 3) {
    return {
      title: cleaned.slice(0, sepIdx).trim(),
      source: cleaned.slice(sepIdx + 3).trim(),
    };
  }
  return {title: cleaned, source: null};
}

/**
 * Parses raw Bing News RSS XML into CountryNewsItem[] preserving <News:Image> thumbnails and <News:Source>.
 */
export function parseBingNewsXml(xml: string, lang: 'ar' | 'en'): CountryNewsItem[] {
  const seen = new Set<string>();
  const out: CountryNewsItem[] = [];
  const itemMatches = xml.matchAll(/<item>([\s\S]*?)<\/item>/gi);

  const readTag = (block: string, tag: string): string => {
    const re = new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</${tag}>`, 'i');
    return re.exec(block)?.[1] ?? '';
  };

  for (const match of itemMatches) {
    const block = match[1];
    const title = stripHtmlToText(readTag(block, 'title'));
    const rawLink = stripHtmlToText(readTag(block, 'link'));
    if (!title || !rawLink) continue;

    const {url, domain} = unwrapBingNewsUrl(rawLink);
    if (!/^https?:\/\//i.test(url)) continue;

    const dedupeKey = title.toLowerCase();
    if (seen.has(dedupeKey) || seen.has(url)) continue;
    seen.add(dedupeKey);
    seen.add(url);

    const snippet = extractCleanSnippet(readTag(block, 'description'), null, title);
    const pubDate = stripHtmlToText(readTag(block, 'pubDate'));
    const sourceTag = stripHtmlToText(readTag(block, 'News:Source'));
    const rawImg = readTag(block, 'News:Image');

    out.push({
      pageid: stableHashId(url),
      title,
      snippet,
      timestamp: parseRssPubDate(pubDate),
      url,
      sourceName: sourceTag || domain || (lang === 'ar' ? 'أخبار Bing' : 'Bing News'),
      domain,
      imageUrl: sanitizeImageUrl(rawImg),
    });
  }
  return out;
}

export function normalizeGdeltArticles(
  articles: Array<z.infer<typeof GdeltArticleSchema>>,
  lang: 'ar' | 'en',
): CountryNewsItem[] {
  const seenUrls = new Set<string>();
  const out: CountryNewsItem[] = [];
  for (const item of articles) {
    const url = item.url?.trim();
    const title = stripHtmlToText(item.title ?? '');
    if (!url || !title || !/^https?:\/\//i.test(url)) continue;
    if (seenUrls.has(url)) continue;
    seenUrls.add(url);

    const domain = item.domain?.trim() || null;
    const sourceLabel =
      domain && domain.length > 0
        ? domain.replace(/^www\./i, '')
        : lang === 'ar'
          ? 'GDELT أخبار'
          : 'GDELT News';

    out.push({
      pageid: stableHashId(url),
      title,
      snippet: item.sourcecountry ? item.sourcecountry : '',
      timestamp: parseGdeltSeenDate(item.seendate),
      url,
      sourceName: sourceLabel,
      domain,
      imageUrl: sanitizeImageUrl(item.socialimage),
    });
  }
  return out;
}

export function normalizeRssNewsItems(
  items: Array<z.infer<typeof Rss2JsonItemSchema>>,
  lang: 'ar' | 'en',
): CountryNewsItem[] {
  const seen = new Set<string>();
  const out: CountryNewsItem[] = [];
  for (const item of items) {
    const rawUrl = item.link?.trim();
    if (!rawUrl || !/^https?:\/\//i.test(rawUrl)) continue;
    const isBing = rawUrl.includes('bing.com/news/apiclick');
    const unwrapped = isBing ? unwrapBingNewsUrl(rawUrl) : {url: rawUrl, domain: null};
    const {title, source} = isBing
      ? {title: stripHtmlToText(item.title ?? ''), source: null}
      : splitGoogleNewsTitle(item.title ?? '');
    if (!title) continue;

    const dedupeKey = title.toLowerCase();
    if (seen.has(dedupeKey) || seen.has(unwrapped.url)) continue;
    seen.add(dedupeKey);
    seen.add(unwrapped.url);

    const snippet = extractCleanSnippet(item.description, item.content, title);
    const imageUrl =
      sanitizeImageUrl(item.thumbnail) ?? extractEnclosureImage(item.enclosure);
    const domain = unwrapped.domain || source;

    out.push({
      pageid: stableHashId(item.guid || unwrapped.url),
      title,
      snippet,
      timestamp: parseRssPubDate(item.pubDate),
      url: unwrapped.url,
      sourceName:
        source ||
        unwrapped.domain ||
        (lang === 'ar' ? 'أخبار العالم' : 'World News'),
      domain,
      imageUrl,
    });
  }
  return out;
}

function buildBingNewsRssRawUrl(term: string, lang: 'ar' | 'en'): string {
  const encoded = encodeURIComponent(term.trim());
  return lang === 'ar'
    ? `https://www.bing.com/news/search?q=${encoded}&format=rss&setlang=ar`
    : `https://www.bing.com/news/search?q=${encoded}&format=rss`;
}

function buildGoogleNewsRssUrl(term: string, lang: 'ar' | 'en'): string {
  const encoded = encodeURIComponent(term.trim());
  const rssUrl =
    lang === 'ar'
      ? `https://news.google.com/rss/search?q=${encoded}&hl=ar&gl=EG&ceid=EG:ar`
      : `https://news.google.com/rss/search?q=${encoded}&hl=en-US&gl=US&ceid=US:en`;
  return `https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(rssUrl)}`;
}

async function fetchBingNewsViaRss2Json(
  term: string,
  lang: 'ar' | 'en',
  signal?: AbortSignal,
): Promise<CountryNewsItem[]> {
  const rssUrl = buildBingNewsRssRawUrl(term, lang);
  const data = await fetchPublicJson({
    sourceId: 'google-news-rss',
    url: `https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(rssUrl)}`,
    schema: Rss2JsonResponseSchema,
    timeoutMs: 10_000,
    signal,
  });
  if (data.status !== 'ok') return [];
  return normalizeRssNewsItems(data.items ?? [], lang).slice(0, 12);
}

/**
 * Best-effort short-timeout XML fetch via allorigins to recover <News:Image> thumbnails for Bing News.
 * Never throws or blocks if the public relay is slow/rate-limited.
 */
async function tryFetchBingXmlThumbnails(
  term: string,
  lang: 'ar' | 'en',
  signal?: AbortSignal,
): Promise<CountryNewsItem[]> {
  const rssUrl = buildBingNewsRssRawUrl(term, lang);
  const timeoutCtrl = new AbortController();
  const timer = setTimeout(() => timeoutCtrl.abort(), 3500);
  const onAbort = () => timeoutCtrl.abort();
  signal?.addEventListener('abort', onAbort, {once: true});
  try {
    const res = await fetch(
      `https://api.allorigins.win/raw?url=${encodeURIComponent(rssUrl)}`,
      {signal: timeoutCtrl.signal, mode: 'cors'},
    );
    if (!res.ok) return [];
    const xml = await res.text();
    if (!xml.includes('<item>')) return [];
    return parseBingNewsXml(xml, lang).slice(0, 12);
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', onAbort);
  }
}

async function fetchBingNewsWithRichMedia(
  term: string,
  lang: 'ar' | 'en',
  signal?: AbortSignal,
): Promise<CountryNewsItem[]> {
  const trimmed = term.trim();
  if (!trimmed) return [];

  // Run fast reliable rss2json (descriptions + clean URLs) and opportunistic XML relay (thumbnails) concurrently
  const [rss2jsonRes, xmlRes] = await Promise.allSettled([
    fetchBingNewsViaRss2Json(trimmed, lang, signal),
    tryFetchBingXmlThumbnails(trimmed, lang, signal),
  ]);

  const xmlItems = xmlRes.status === 'fulfilled' ? xmlRes.value : [];
  const jsonItems = rss2jsonRes.status === 'fulfilled' ? rss2jsonRes.value : [];

  if (xmlItems.length > 0) {
    // XML already includes real descriptions, publisher names, clean URLs, AND <News:Image> thumbnails!
    return xmlItems;
  }
  return jsonItems;
}

async function fetchGoogleNewsRss(
  term: string,
  lang: 'ar' | 'en',
  signal?: AbortSignal,
): Promise<CountryNewsItem[]> {
  const trimmed = term.trim();
  if (!trimmed) return [];
  const data = await fetchPublicJson({
    sourceId: 'google-news-rss',
    url: buildGoogleNewsRssUrl(trimmed, lang),
    schema: Rss2JsonResponseSchema,
    timeoutMs: 12_000,
    signal,
  });
  if (data.status !== 'ok') {
    return [];
  }
  return normalizeRssNewsItems(data.items ?? [], lang).slice(0, 12);
}

async function fetchGdeltSingleFallback(
  term: string,
  lang: 'ar' | 'en',
  signal?: AbortSignal,
): Promise<CountryNewsItem[]> {
  const cleaned = term.replace(/["'()]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!cleaned) return [];
  const query = encodeURIComponent(cleaned.includes(' ') ? `"${cleaned}"` : cleaned);
  const url = `https://api.gdeltproject.org/api/v2/doc/doc?query=${query}&mode=artlist&format=json&maxrecords=10&timespan=7d&sort=DateDesc`;
  const data = await fetchPublicJson({
    sourceId: 'gdelt-doc',
    url,
    schema: GdeltDocResponseSchema,
    timeoutMs: 10_000,
    signal,
  });
  return normalizeGdeltArticles(data.articles ?? [], lang).slice(0, 10);
}

export async function fetchCountryNews(
  searchTerm: string,
  fallbackEnglishName: string,
  language: LanguageMode,
  signal?: AbortSignal,
): Promise<CountryNewsItem[]> {
  const primaryLang: 'ar' | 'en' = language === 'ar' ? 'ar' : 'en';
  const primaryTerm = language === 'ar' ? searchTerm || fallbackEnglishName : fallbackEnglishName;

  // 1. Primary: Bing News RSS (real descriptions + direct publisher URLs + best-effort <News:Image> thumbnails)
  try {
    const bingItems = await fetchBingNewsWithRichMedia(primaryTerm, primaryLang, signal);
    if (bingItems.length > 0) return bingItems;
  } catch {
    // Fall through to Google News RSS
  }

  // 2. If Arabic returned empty, try English Bing News RSS
  if (primaryLang === 'ar' && fallbackEnglishName.trim()) {
    try {
      const enBingItems = await fetchBingNewsWithRichMedia(fallbackEnglishName, 'en', signal);
      if (enBingItems.length > 0) return enBingItems;
    } catch {
      // Fall through to Google News RSS
    }
  }

  // 3. Fallback: Google News RSS via rss2json
  try {
    const gnItems = await fetchGoogleNewsRss(primaryTerm, primaryLang, signal);
    if (gnItems.length > 0) return gnItems;
  } catch {
    // Fall through to GDELT single backup
  }

  // 4. Final fallback: single GDELT DOC 2.0 request (includes socialimage when available)
  return fetchGdeltSingleFallback(fallbackEnglishName || primaryTerm, primaryLang, signal);
}
