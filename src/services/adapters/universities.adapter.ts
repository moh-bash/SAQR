import {z} from 'zod';
import type {UniversityItem} from '@/types/atlas';

const RawUniversitySchema = z.object({
  name: z.string(),
  country: z.string(),
  alpha_two_code: z.string(),
  'state-province': z.string().nullish(),
  domains: z.array(z.string()).nullish(),
  web_pages: z.array(z.string()).nullish(),
});

const DATASET_URL =
  'https://raw.githubusercontent.com/Hipo/university-domains-list/master/world_universities_and_domains.json';

let cachedByIso2: Map<string, UniversityItem[]> | null = null;
let inflightPromise: Promise<Map<string, UniversityItem[]>> | null = null;

async function loadAllUniversitiesIndex(signal?: AbortSignal): Promise<Map<string, UniversityItem[]>> {
  if (cachedByIso2) return cachedByIso2;
  if (inflightPromise) return inflightPromise;

  inflightPromise = (async () => {
    const res = await fetch(DATASET_URL, {signal, mode: 'cors'});
    if (!res.ok) {
      throw new Error(`Failed to fetch universities dataset (${res.status})`);
    }
    const raw: unknown = await res.json();
    if (!Array.isArray(raw)) {
      throw new Error('Unexpected universities dataset format');
    }

    const index = new Map<string, UniversityItem[]>();
    for (const entry of raw) {
      const parsed = RawUniversitySchema.safeParse(entry);
      if (!parsed.success) continue;
      const d = parsed.data;
      const iso2 = d.alpha_two_code.trim().toUpperCase();
      if (!iso2) continue;

      const rawWeb = d.web_pages?.[0]?.trim() ?? '';
      const website =
        rawWeb && /^https?:\/\//i.test(rawWeb)
          ? rawWeb.replace(/^http:\/\//i, 'https://')
          : rawWeb
            ? `https://${rawWeb}`
            : null;

      const item: UniversityItem = {
        name: d.name.trim(),
        country: d.country.trim(),
        alphaTwoCode: iso2,
        stateProvince: d['state-province']?.trim() || null,
        domain: d.domains?.[0]?.trim() || null,
        website,
      };

      const bucket = index.get(iso2);
      if (bucket) bucket.push(item);
      else index.set(iso2, [item]);
    }

    for (const list of index.values()) {
      list.sort((a, b) => a.name.localeCompare(b.name));
    }

    cachedByIso2 = index;
    return index;
  })();

  try {
    return await inflightPromise;
  } finally {
    inflightPromise = null;
  }
}

export async function fetchCountryUniversities(
  iso2: string,
  signal?: AbortSignal,
): Promise<UniversityItem[]> {
  const code = iso2.trim().toUpperCase();
  if (!code) return [];
  const index = await loadAllUniversitiesIndex(signal);
  return index.get(code) ?? [];
}
