import {z} from 'zod';
import {fetchPublicJson} from '@/services/api/http-client';
import type {
  CountryMealsResult,
  CountryProfile,
  MealDetail,
  MealIngredient,
  MealSummary,
} from '@/types/atlas';

const AreasListSchema = z.object({
  meals: z
    .array(
      z.object({
        strArea: z.string(),
      }),
    )
    .nullish(),
});

const FilterAreaSchema = z.object({
  meals: z
    .array(
      z.object({
        idMeal: z.string(),
        strMeal: z.string(),
        strMealThumb: z.string().nullish(),
      }),
    )
    .nullish(),
});

const LookupMealSchema = z.object({
  meals: z.array(z.record(z.string(), z.unknown())).nullish(),
});

const BASE_URL = 'https://www.themealdb.com/api/json/v1/1';

/**
 * Exact ISO-2 -> TheMealDB area mapping (plus regional culinary fallbacks when a country
 * does not have a dedicated area entry in TheMealDB).
 */
const COUNTRY_TO_AREA_EXACT: Record<string, string> = {
  US: 'American',
  GB: 'British',
  CA: 'Canadian',
  CN: 'Chinese',
  HR: 'Croatian',
  NL: 'Dutch',
  EG: 'Egyptian',
  PH: 'Filipino',
  FR: 'French',
  GR: 'Greek',
  IN: 'Indian',
  IE: 'Irish',
  IT: 'Italian',
  JM: 'Jamaican',
  JP: 'Japanese',
  KE: 'Kenyan',
  MY: 'Malaysian',
  MX: 'Mexican',
  MA: 'Moroccan',
  PL: 'Polish',
  PT: 'Portuguese',
  RU: 'Russian',
  ES: 'Spanish',
  TH: 'Thai',
  TN: 'Tunisian',
  TR: 'Turkish',
  UA: 'Ukrainian',
  VN: 'Vietnamese',
  SY: 'Syrian',
  LB: 'Lebanese',
  SA: 'Saudi Arabian',
  JO: 'Jordanian',
  DZ: 'Algerian',
  AU: 'Australian',
  NO: 'Norwegian',
  AR: 'Argentinian',
  VE: 'Venezuelan',
  UY: 'Uruguayan',
};

const COUNTRY_TO_AREA_FALLBACK: Record<string, string> = {
  // Levant & Middle East
  SY: 'Egyptian',
  LB: 'Egyptian',
  JO: 'Egyptian',
  PS: 'Egyptian',
  IQ: 'Turkish',
  SA: 'Egyptian',
  AE: 'Egyptian',
  QA: 'Egyptian',
  KW: 'Egyptian',
  BH: 'Egyptian',
  OM: 'Egyptian',
  YE: 'Egyptian',
  IR: 'Turkish',
  CY: 'Greek',
  // North & Sub-Saharan Africa
  LY: 'Tunisian',
  DZ: 'Moroccan',
  MR: 'Moroccan',
  SD: 'Egyptian',
  SO: 'Kenyan',
  ET: 'Kenyan',
  TZ: 'Kenyan',
  UG: 'Kenyan',
  NG: 'Kenyan',
  GH: 'Kenyan',
  SN: 'Moroccan',
  // Europe
  DE: 'Polish',
  AT: 'Polish',
  CH: 'French',
  BE: 'French',
  LU: 'French',
  SE: 'Dutch',
  DK: 'Dutch',
  FI: 'Russian',
  CZ: 'Polish',
  SK: 'Polish',
  HU: 'Croatian',
  RO: 'Turkish',
  BG: 'Turkish',
  RS: 'Croatian',
  BA: 'Croatian',
  SI: 'Croatian',
  ME: 'Croatian',
  MK: 'Greek',
  AL: 'Greek',
  BY: 'Ukrainian',
  // Asia & Oceania
  KR: 'Japanese',
  TW: 'Chinese',
  HK: 'Chinese',
  SG: 'Malaysian',
  ID: 'Malaysian',
  PK: 'Indian',
  BD: 'Indian',
  LK: 'Indian',
  NP: 'Indian',
  KZ: 'Russian',
  UZ: 'Turkish',
  AZ: 'Turkish',
  GE: 'Turkish',
  AM: 'Turkish',
  AU: 'British',
  NZ: 'British',
  // Americas
  BR: 'Portuguese',
  AR: 'Spanish',
  CO: 'Mexican',
  PE: 'Mexican',
  CL: 'Spanish',
  CU: 'Jamaican',
  DO: 'Jamaican',
  HT: 'Jamaican',
};

let cachedAreas: string[] | null = null;

export async function fetchAvailableMealAreas(signal?: AbortSignal): Promise<string[]> {
  if (cachedAreas && cachedAreas.length > 0) return cachedAreas;
  const data = await fetchPublicJson({
    sourceId: 'themealdb',
    url: `${BASE_URL}/list.php?a=list`,
    schema: AreasListSchema,
    timeoutMs: 10_000,
    signal,
  });
  const areas = (data.meals ?? [])
    .map((m) => m.strArea.trim())
    .filter((a) => a.length > 0 && a.toLowerCase() !== 'unknown');
  if (areas.length > 0) cachedAreas = areas;
  return areas;
}

export function resolveMealAreaForCountry(
  country: Pick<CountryProfile, 'cca2' | 'demonym' | 'region' | 'subregion'>,
  availableAreas: string[],
): {area: string; isFallback: boolean} {
  const areaMap = new Map(availableAreas.map((a) => [a.toLowerCase(), a]));
  const iso2 = country.cca2.toUpperCase();

  // 1. Direct ISO-2 exact mapping
  const exactMapped = COUNTRY_TO_AREA_EXACT[iso2];
  if (exactMapped && areaMap.has(exactMapped.toLowerCase())) {
    return {area: areaMap.get(exactMapped.toLowerCase())!, isFallback: false};
  }

  // 2. Match country demonym against dynamic TheMealDB area list
  const demonymLower = country.demonym?.trim().toLowerCase();
  if (demonymLower && areaMap.has(demonymLower)) {
    return {area: areaMap.get(demonymLower)!, isFallback: false};
  }

  // 3. Curated culinary neighbor fallback
  const fallbackMapped = COUNTRY_TO_AREA_FALLBACK[iso2];
  if (fallbackMapped && areaMap.has(fallbackMapped.toLowerCase())) {
    return {area: areaMap.get(fallbackMapped.toLowerCase())!, isFallback: true};
  }

  // 4. Broad region fallback
  const sub = `${country.subregion} ${country.region}`.toLowerCase();
  const pick = (candidate: string) => areaMap.get(candidate.toLowerCase());
  const regionalCandidate = sub.includes('north') && sub.includes('africa')
    ? pick('Moroccan')
    : sub.includes('africa')
      ? pick('Kenyan')
      : sub.includes('middle') || sub.includes('western asia')
        ? pick('Turkish')
        : sub.includes('south-eastern asia') || sub.includes('southeast asia')
          ? pick('Thai')
          : sub.includes('southern asia')
            ? pick('Indian')
            : sub.includes('east') && sub.includes('asia')
              ? pick('Chinese')
              : sub.includes('caribbean')
                ? pick('Jamaican')
                : sub.includes('america')
                  ? pick('Mexican')
                  : sub.includes('europe')
                    ? pick('Italian')
                    : pick('British');

  return {
    area: regionalCandidate ?? availableAreas[0] ?? 'Italian',
    isFallback: true,
  };
}

export function parseMealDetailRecord(record: Record<string, unknown>): MealDetail | null {
  const id = typeof record.idMeal === 'string' ? record.idMeal.trim() : '';
  const name = typeof record.strMeal === 'string' ? record.strMeal.trim() : '';
  if (!id || !name) return null;

  const ingredients: MealIngredient[] = [];
  for (let i = 1; i <= 20; i++) {
    const rawIng = record[`strIngredient${i}`];
    const rawMeasure = record[`strMeasure${i}`];
    const ing = typeof rawIng === 'string' ? rawIng.trim() : '';
    if (!ing) continue;
    const measure = typeof rawMeasure === 'string' ? rawMeasure.trim() : '';
    ingredients.push({name: ing, measure});
  }

  const rawTags = typeof record.strTags === 'string' ? record.strTags : '';
  const tags = rawTags
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean);

  const yt = typeof record.strYoutube === 'string' ? record.strYoutube.trim() : '';
  const src = typeof record.strSource === 'string' ? record.strSource.trim() : '';

  return {
    id,
    name,
    category: typeof record.strCategory === 'string' ? record.strCategory.trim() : '',
    area: typeof record.strArea === 'string' ? record.strArea.trim() : '',
    instructions: typeof record.strInstructions === 'string' ? record.strInstructions.trim() : '',
    thumbnail: typeof record.strMealThumb === 'string' ? record.strMealThumb.trim() : '',
    youtubeUrl: yt && /^https?:\/\//i.test(yt) ? yt : null,
    sourceUrl: src && /^https?:\/\//i.test(src) ? src : null,
    tags,
    ingredients,
  };
}

export async function fetchCountryMeals(
  country: CountryProfile,
  signal?: AbortSignal,
): Promise<CountryMealsResult> {
  const areas = await fetchAvailableMealAreas(signal);
  const {area, isFallback} = resolveMealAreaForCountry(country, areas);

  const data = await fetchPublicJson({
    sourceId: 'themealdb',
    url: `${BASE_URL}/filter.php?a=${encodeURIComponent(area)}`,
    schema: FilterAreaSchema,
    timeoutMs: 12_000,
    signal,
  });

  const meals: MealSummary[] = (data.meals ?? [])
    .filter((m) => m.idMeal && m.strMeal)
    .map((m) => ({
      id: m.idMeal,
      name: m.strMeal.trim(),
      thumbnail: m.strMealThumb?.trim() ?? '',
      area,
    }));

  return {
    areaUsed: area,
    isFallback,
    meals,
  };
}

export async function fetchMealDetail(
  mealId: string,
  signal?: AbortSignal,
): Promise<MealDetail | null> {
  const trimmed = mealId.trim();
  if (!trimmed) return null;
  const data = await fetchPublicJson({
    sourceId: 'themealdb',
    url: `${BASE_URL}/lookup.php?i=${encodeURIComponent(trimmed)}`,
    schema: LookupMealSchema,
    timeoutMs: 12_000,
    signal,
  });
  const first = data.meals?.[0];
  if (!first) return null;
  return parseMealDetailRecord(first);
}
