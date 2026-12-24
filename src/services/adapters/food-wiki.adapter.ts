import {z} from 'zod';
import type {CountryProfile} from '@/types/atlas';

export interface WikiDishItem {
  id: string;
  title: string;
  description: string;
  thumbnailUrl: string | null;
  articleUrl: string;
  lang: 'ar' | 'en';
}

const WikiCuisinePageSchema = z.object({
  pageid: z.number(),
  title: z.string(),
  extract: z.string().nullish(),
  thumbnail: z.object({source: z.string()}).nullish(),
});

const WikiCuisineResponseSchema = z.object({
  query: z
    .object({
      pages: z.record(z.string(), WikiCuisinePageSchema).nullish(),
    })
    .nullish(),
});

const ARABIC_CUISINE_CATEGORIES: Record<string, string> = {
  SY: 'تصنيف:مطبخ_سوري',
  LB: 'تصنيف:مطبخ_لبناني',
  JO: 'تصنيف:مطبخ_أردني',
  PS: 'تصنيف:مطبخ_فلسطيني',
  IQ: 'تصنيف:مطبخ_عراقي',
  EG: 'تصنيف:مطبخ_مصري',
  SA: 'تصنيف:مطبخ_سعودي',
  AE: 'تصنيف:مطبخ_إماراتي',
  KW: 'تصنيف:مطبخ_كويتي',
  QA: 'تصنيف:مطبخ_قطري',
  BH: 'تصنيف:مطبخ_بحريني',
  OM: 'تصنيف:مطبخ_عماني',
  YE: 'تصنيف:مطبخ_يمني',
  MA: 'تصنيف:مطبخ_مغربي',
  DZ: 'تصنيف:مطبخ_جزائري',
  TN: 'تصنيف:مطبخ_تونسي',
  LY: 'تصنيف:مطبخ_ليبي',
  SD: 'تصنيف:مطبخ_سوداني',
  MR: 'تصنيف:مطبخ_موريتاني',
  TR: 'تصنيف:مطبخ_تركي',
  IR: 'تصنيف:مطبخ_إيراني',
  FR: 'تصنيف:مطبخ_فرنسي',
  IT: 'تصنيف:مطبخ_إيطالي',
  ES: 'تصنيف:مطبخ_إسباني',
  DE: 'تصنيف:مطبخ_ألماني',
  GB: 'تصنيف:مطبخ_بريطاني',
  GR: 'تصنيف:مطبخ_يوناني',
  IN: 'تصنيف:مطبخ_هندي',
  JP: 'تصنيف:مطبخ_ياباني',
  CN: 'تصنيف:مطبخ_صيني',
  KR: 'تصنيف:مطبخ_كوري',
  TH: 'تصنيف:مطبخ_تايلندي',
  MX: 'تصنيف:مطبخ_مكسيكي',
  US: 'تصنيف:مطبخ_أمريكي',
  BR: 'تصنيف:مطبخ_برازيلي',
  RU: 'تصنيف:مطبخ_روسي',
  PK: 'تصنيف:مطبخ_باكستاني',
};

const ENGLISH_CUISINE_CATEGORIES: Record<string, string> = {
  SY: 'Category:Syrian_cuisine',
  LB: 'Category:Lebanese_cuisine',
  JO: 'Category:Jordanian_cuisine',
  PS: 'Category:Palestinian_cuisine',
  IQ: 'Category:Iraqi_cuisine',
  EG: 'Category:Egyptian_cuisine',
  SA: 'Category:Saudi_Arabian_cuisine',
  AE: 'Category:Emirati_cuisine',
  KW: 'Category:Kuwaiti_cuisine',
  QA: 'Category:Qatari_cuisine',
  BH: 'Category:Bahraini_cuisine',
  OM: 'Category:Omani_cuisine',
  YE: 'Category:Yemeni_cuisine',
  MA: 'Category:Moroccan_cuisine',
  DZ: 'Category:Algerian_cuisine',
  TN: 'Category:Tunisian_cuisine',
  LY: 'Category:Libyan_cuisine',
  SD: 'Category:Sudanese_cuisine',
};

function isOverviewOrMetaTitle(title: string): boolean {
  const lower = title.toLowerCase();
  return (
    lower.startsWith('list of') ||
    lower.startsWith('history of') ||
    lower.startsWith('category:') ||
    lower.startsWith('تصنيف:') ||
    lower.startsWith('قائمة ') ||
    lower.startsWith('تاريخ ') ||
    lower.includes('cuisine of') ||
    lower.endsWith(' cuisine') ||
    lower.startsWith('مطبخ ') ||
    lower.startsWith('المطبخ ')
  );
}

export function normalizeWikiCuisinePages(
  pages: Record<string, z.infer<typeof WikiCuisinePageSchema>>,
  lang: 'ar' | 'en',
): WikiDishItem[] {
  const seen = new Set<string>();
  const items: WikiDishItem[] = [];

  for (const page of Object.values(pages)) {
    const title = page.title.trim();
    if (!title || isOverviewOrMetaTitle(title)) continue;
    const key = title.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);

    const desc = (page.extract ?? '').replace(/\s+/g, ' ').trim();
    const articleUrl = `https://${lang}.wikipedia.org/wiki/${encodeURIComponent(title.replace(/ /g, '_'))}`;

    items.push({
      id: `${lang}:${page.pageid}`,
      title,
      description: desc.length > 210 ? `${desc.slice(0, 207).trim()}…` : desc,
      thumbnailUrl: page.thumbnail?.source ?? null,
      articleUrl,
      lang,
    });
  }

  // Sort so dishes WITH photos appear first!
  items.sort((a, b) => Number(Boolean(b.thumbnailUrl)) - Number(Boolean(a.thumbnailUrl)));
  return items.slice(0, 14);
}

async function queryWikiCategory(
  lang: 'ar' | 'en',
  categoryTitle: string,
  signal?: AbortSignal,
): Promise<WikiDishItem[]> {
  const url =
    `https://${lang}.wikipedia.org/w/api.php?action=query&generator=categorymembers` +
    `&gcmtitle=${encodeURIComponent(categoryTitle)}&gcmtype=page&gcmlimit=24` +
    `&prop=pageimages|extracts&piprop=thumbnail&pithumbsize=480` +
    `&exintro=1&explaintext=1&exsentences=2&format=json&origin=*`;
  const res = await fetch(url, {signal, mode: 'cors'});
  if (!res.ok) return [];
  const parsed = WikiCuisineResponseSchema.safeParse(await res.json());
  if (!parsed.success) return [];
  return normalizeWikiCuisinePages(parsed.data.query?.pages ?? {}, lang);
}

async function queryWikiSearchFallback(
  lang: 'ar' | 'en',
  queryText: string,
  signal?: AbortSignal,
): Promise<WikiDishItem[]> {
  const url =
    `https://${lang}.wikipedia.org/w/api.php?action=query&generator=search` +
    `&gsrsearch=${encodeURIComponent(queryText)}&gsrnamespace=0&gsrlimit=12` +
    `&prop=pageimages|extracts&piprop=thumbnail&pithumbsize=480` +
    `&exintro=1&explaintext=1&exsentences=2&format=json&origin=*`;
  const res = await fetch(url, {signal, mode: 'cors'});
  if (!res.ok) return [];
  const parsed = WikiCuisineResponseSchema.safeParse(await res.json());
  if (!parsed.success) return [];
  return normalizeWikiCuisinePages(parsed.data.query?.pages ?? {}, lang);
}

export async function fetchCountryWikiDishes(
  country: Pick<CountryProfile, 'cca2' | 'demonym' | 'nameCommon' | 'nameArabic'>,
  language: 'en' | 'ar',
  signal?: AbortSignal,
): Promise<WikiDishItem[]> {
  const iso2 = country.cca2.toUpperCase();

  // 1. Arabic Wikipedia category first when UI is Arabic
  if (language === 'ar') {
    const arCat = ARABIC_CUISINE_CATEGORIES[iso2];
    if (arCat) {
      try {
        const items = await queryWikiCategory('ar', arCat, signal);
        if (items.length >= 3) return items;
      } catch {
        // Fallback below
      }
    }
  }

  // 2. English Wikipedia category (exact map or demonym-derived)
  const enCat =
    ENGLISH_CUISINE_CATEGORIES[iso2] ??
    (country.demonym?.trim()
      ? `Category:${country.demonym.trim().replace(/\s+/g, '_')}_cuisine`
      : null);
  if (enCat) {
    try {
      const items = await queryWikiCategory('en', enCat, signal);
      if (items.length >= 3) return items;
    } catch {
      // Fallback below
    }
  }

  // 3. Search fallback in active language
  const searchLang: 'ar' | 'en' = language === 'ar' ? 'ar' : 'en';
  const queryText =
    searchLang === 'ar'
      ? `أطباق ${country.nameArabic}`
      : `${country.nameCommon} traditional dish`;
  try {
    const found = await queryWikiSearchFallback(searchLang, queryText, signal);
    if (found.length > 0) return found;
  } catch {
    // Ignore
  }

  return [];
}
