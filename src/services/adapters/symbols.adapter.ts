import {z} from 'zod';
import {getNationalAnimalAndBird} from '@/lib/data/national-symbols';
import type {CountryRiverInfo, CountrySymbolsProfile} from '@/types/atlas';

const SparqlValue = z.object({value: z.string()});

const SymbolsResponseSchema = z.object({
  results: z.object({
    bindings: z.array(
      z.object({
        highestLabel: SparqlValue.optional(),
        highestElev: SparqlValue.optional(),
        lowestLabel: SparqlValue.optional(),
        lowestElev: SparqlValue.optional(),
        coat: SparqlValue.optional(),
        motto: SparqlValue.optional(),
      }),
    ),
  }),
});

const RiversResponseSchema = z.object({
  results: z.object({
    bindings: z.array(
      z.object({
        riverLabel: SparqlValue.optional(),
        len: SparqlValue.optional(),
      }),
    ),
  }),
});

function upgradeCommonsHttps(raw: string | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  return trimmed.replace(/^http:\/\//i, 'https://');
}

function parseFiniteNum(raw: string | undefined): number | null {
  if (!raw) return null;
  const n = Number(raw);
  return Number.isFinite(n) ? n : null;
}

export async function fetchCountrySymbolsAndLandmarks(
  iso2: string,
  language: 'en' | 'ar',
  signal?: AbortSignal,
): Promise<CountrySymbolsProfile> {
  const code = iso2.trim().toUpperCase();
  const wikiLang = language === 'ar' ? 'ar' : 'en';
  const animalBird = getNationalAnimalAndBird(code, language);

  if (!code || code.length !== 2) {
    return {
      coatOfArmsUrl: null,
      highestPeakName: null,
      highestPeakElevM: null,
      lowestPointName: null,
      lowestPointElevM: null,
      rivers: [],
      motto: null,
      nationalAnimal: animalBird.animal,
      nationalBird: animalBird.bird,
    };
  }

  const symbolsSparql = `
SELECT ?highestLabel ?highestElev ?lowestLabel ?lowestElev ?coat ?motto WHERE {
  ?c wdt:P297 "${code}".
  OPTIONAL { ?c wdt:P610 ?highest. OPTIONAL { ?highest wdt:P2044 ?highestElev. } }
  OPTIONAL { ?c wdt:P1589 ?lowest. OPTIONAL { ?lowest wdt:P2044 ?lowestElev. } }
  OPTIONAL { ?c wdt:P94 ?coat. }
  OPTIONAL { ?c wdt:P1451 ?motto. }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "${wikiLang},en". }
} LIMIT 2`.trim();

  const riversSparql = `
SELECT DISTINCT ?riverLabel ?len WHERE {
  ?c wdt:P297 "${code}".
  ?river wdt:P31 wd:Q4022; wdt:P17 ?c; wdt:P2043 ?len.
  SERVICE wikibase:label { bd:serviceParam wikibase:language "${wikiLang},en". }
} ORDER BY DESC(?len) LIMIT 3`.trim();

  const [symRes, rivRes] = await Promise.allSettled([
    fetch(`https://query.wikidata.org/sparql?format=json&query=${encodeURIComponent(symbolsSparql)}`, {
      signal,
      mode: 'cors',
      headers: {Accept: 'application/sparql-results+json'},
    }),
    fetch(`https://query.wikidata.org/sparql?format=json&query=${encodeURIComponent(riversSparql)}`, {
      signal,
      mode: 'cors',
      headers: {Accept: 'application/sparql-results+json'},
    }),
  ]);

  let coatOfArmsUrl: string | null = null;
  let highestPeakName: string | null = null;
  let highestPeakElevM: number | null = null;
  let lowestPointName: string | null = null;
  let lowestPointElevM: number | null = null;
  let motto: string | null = null;

  if (symRes.status === 'fulfilled' && symRes.value.ok) {
    const parsed = SymbolsResponseSchema.safeParse(await symRes.value.json());
    const row = parsed.success ? parsed.data.results.bindings[0] : undefined;
    if (row) {
      coatOfArmsUrl = upgradeCommonsHttps(row.coat?.value);
      const hp = row.highestLabel?.value?.trim();
      highestPeakName = hp && !/^Q\d+$/.test(hp) ? hp : null;
      highestPeakElevM = parseFiniteNum(row.highestElev?.value);
      const lp = row.lowestLabel?.value?.trim();
      lowestPointName = lp && !/^Q\d+$/.test(lp) ? lp : null;
      lowestPointElevM = parseFiniteNum(row.lowestElev?.value);
      motto = row.motto?.value?.trim() || null;
    }
  }

  const rivers: CountryRiverInfo[] = [];
  const seenRivers = new Set<string>();
  if (rivRes.status === 'fulfilled' && rivRes.value.ok) {
    const parsed = RiversResponseSchema.safeParse(await rivRes.value.json());
    for (const row of parsed.success ? parsed.data.results.bindings : []) {
      const name = row.riverLabel?.value?.trim();
      if (!name || /^Q\d+$/.test(name)) continue;
      const key = name.toLowerCase();
      if (seenRivers.has(key)) continue;
      seenRivers.add(key);
      const len = parseFiniteNum(row.len?.value);
      rivers.push({name, lengthKm: len !== null ? Math.round(len) : null});
    }
  }

  return {
    coatOfArmsUrl,
    highestPeakName,
    highestPeakElevM: highestPeakElevM !== null ? Math.round(highestPeakElevM) : null,
    lowestPointName,
    lowestPointElevM: lowestPointElevM !== null ? Math.round(lowestPointElevM) : null,
    rivers: rivers.slice(0, 3),
    motto,
    nationalAnimal: animalBird.animal,
    nationalBird: animalBird.bird,
  };
}
