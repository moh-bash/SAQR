import {z} from 'zod';
import type {CountryProfile} from '@/types/atlas';
import type {LanguageMode} from '@/types/preferences';

export type MilitaryDataStatus = 'official' | 'estimated' | 'unavailable';

export interface MilitaryMetricPoint {
  year: string;
  value: number;
}

export interface MilitaryMetricSeries {
  id: string;
  value: number | null;
  year: string | null;
  history: MilitaryMetricPoint[];
  unit: 'count' | 'usd' | 'percent' | 'tiv';
  status: MilitaryDataStatus;
  sourceId: 'world-bank-sipri' | 'world-bank-iiss';
  sourceName: string;
  sourceUrl: string;
  lastUpdated: string | null;
}

export interface MilitaryEquipmentItem {
  key:
    | 'reservePersonnel'
    | 'paramilitaryPersonnel'
    | 'tanks'
    | 'armoredVehicles'
    | 'artillery'
    | 'rocketSystems'
    | 'fighters'
    | 'transportAircraft'
    | 'helicopters'
    | 'otherAircraft'
    | 'warships'
    | 'submarines'
    | 'aircraftCarriers'
    | 'majorVessels';
  category: 'manpower' | 'land' | 'air' | 'naval';
  labelAr: string;
  labelEn: string;
  value: number | null;
  year: string | null;
  status: MilitaryDataStatus;
  sourceName: string;
  sourceUrl: string;
}

export interface ArmedForcesWikidataInfo {
  name: string | null;
  inception: string | null;
  officialWebsite: string | null;
  headquarters: string | null;
  sourceUrl: string;
}

export interface MilitarySourceEntry {
  id: string;
  name: string;
  status: 'connected' | 'reference-only' | 'unavailable';
  lastUpdated: string | null;
  url: string;
  noteAr: string;
  noteEn: string;
}

export interface CountryMilitaryProfile {
  iso2: string;
  fetchedAt: number;
  worldBankLastUpdated: string | null;
  manpower: {
    active: MilitaryMetricSeries;
    laborForceShare: MilitaryMetricSeries;
    reserve: MilitaryEquipmentItem;
    paramilitary: MilitaryEquipmentItem;
  };
  landForces: MilitaryEquipmentItem[];
  airForces: MilitaryEquipmentItem[];
  navalForces: MilitaryEquipmentItem[];
  defenseSpending: {
    annualUsd: MilitaryMetricSeries;
    pctGdp: MilitaryMetricSeries;
    pctGovExp: MilitaryMetricSeries;
  };
  armsTrade: {
    importsTiv: MilitaryMetricSeries;
    exportsTiv: MilitaryMetricSeries;
  };
  armedForcesInfo: ArmedForcesWikidataInfo | null;
  sources: MilitarySourceEntry[];
}

/* -------------------------------------------------------------------------- */
/* World Bank Indicators (republishing SIPRI & IISS official open datasets)   */
/* -------------------------------------------------------------------------- */

const WB_MILITARY_INDICATORS = [
  'MS.MIL.TOTL.P1',
  'MS.MIL.TOTL.TF.ZS',
  'MS.MIL.XPND.CD',
  'MS.MIL.XPND.GD.ZS',
  'MS.MIL.XPND.ZS',
  'MS.MIL.MPRT.KD',
  'MS.MIL.XPRT.KD',
] as const;

type WbMilitaryIndicatorId = (typeof WB_MILITARY_INDICATORS)[number];

const WbMetaSchema = z
  .object({
    lastupdated: z.string().optional(),
  })
  .passthrough();

const WbRowSchema = z.object({
  indicator: z.object({id: z.string()}),
  date: z.string(),
  value: z.number().nullable(),
});

const WbResponseSchema = z.tuple([
  WbMetaSchema.nullable().optional(),
  z.array(WbRowSchema).nullable(),
]);

const WikidataSparqlSchema = z.object({
  results: z.object({
    bindings: z.array(
      z.record(
        z.string(),
        z.object({
          type: z.string(),
          value: z.string(),
        }),
      ),
    ),
  }),
});

/* -------------------------------------------------------------------------- */
/* Reference Links & URL Helpers (zero unauthorized scraping)                 */
/* -------------------------------------------------------------------------- */

const GLOBAL_FIREPOWER_SLUGS: Record<string, string> = {
  'United States': 'united-states-of-america',
  'United Kingdom': 'united-kingdom',
  'South Korea': 'south-korea',
  'North Korea': 'north-korea',
  'Saudi Arabia': 'saudi-arabia',
  'United Arab Emirates': 'united-arab-emirates',
  'South Africa': 'south-africa',
  'Czechia': 'czech-republic',
  'DR Congo': 'democratic-republic-of-the-congo',
  'Ivory Coast': 'ivory-coast',
  'Syria': 'syria',
  'Iran': 'iran',
  'Iraq': 'iraq',
  'Turkey': 'turkey',
  'Russia': 'russia',
  'China': 'china',
  'Egypt': 'egypt',
  'Jordan': 'jordan',
  'Lebanon': 'lebanon',
  'Morocco': 'morocco',
  'Algeria': 'algeria',
  'Tunisia': 'tunisia',
  'Libya': 'libya',
  'Qatar': 'qatar',
  'Kuwait': 'kuwait',
  'Oman': 'oman',
  'Bahrain': 'bahrain',
  'Yemen': 'yemen',
  'Pakistan': 'pakistan',
  'India': 'india',
  'Germany': 'germany',
  'France': 'france',
  'Italy': 'italy',
  'Spain': 'spain',
  'Japan': 'japan',
  'Brazil': 'brazil',
  'Israel': 'israel',
  'Ukraine': 'ukraine',
  'Poland': 'poland',
  'Australia': 'australia',
  'Canada': 'canada',
};

export function buildGlobalFirepowerCountryUrl(countryNameCommon: string): string {
  const mapped = GLOBAL_FIREPOWER_SLUGS[countryNameCommon.trim()];
  if (mapped) {
    return `https://www.globalfirepower.com/country-military-strength-detail.php?country_id=${encodeURIComponent(mapped)}`;
  }
  return 'https://www.globalfirepower.com/countries-listing.php';
}

export function isSafeHttpUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

/* -------------------------------------------------------------------------- */
/* Parsing & Series Construction                                              */
/* -------------------------------------------------------------------------- */

function buildEmptySeries(
  id: WbMilitaryIndicatorId,
  unit: MilitaryMetricSeries['unit'],
  status: MilitaryDataStatus,
  sourceId: MilitaryMetricSeries['sourceId'],
  sourceName: string,
  sourceUrl: string,
  lastUpdated: string | null,
): MilitaryMetricSeries {
  return {
    id,
    value: null,
    year: null,
    history: [],
    unit,
    status: status === 'unavailable' ? 'unavailable' : status,
    sourceId,
    sourceName,
    sourceUrl,
    lastUpdated,
  };
}

function parseWbSeries(
  rows: Array<z.infer<typeof WbRowSchema>>,
  indicatorId: WbMilitaryIndicatorId,
  unit: MilitaryMetricSeries['unit'],
  baseStatus: Exclude<MilitaryDataStatus, 'unavailable'>,
  sourceId: MilitaryMetricSeries['sourceId'],
  sourceName: string,
  sourceUrl: string,
  lastUpdated: string | null,
): MilitaryMetricSeries {
  const byYear = new Map<string, number>();
  for (const row of rows) {
    if (row.indicator.id !== indicatorId) continue;
    if (typeof row.value !== 'number' || !Number.isFinite(row.value)) continue;
    byYear.set(row.date, row.value);
  }
  const history: MilitaryMetricPoint[] = Array.from(byYear.entries())
    .map(([year, value]) => ({year, value}))
    .sort((a, b) => Number(a.year) - Number(b.year));

  const latest = history[history.length - 1] ?? null;
  if (!latest) {
    return {
      ...buildEmptySeries(idFallback(indicatorId), unit, 'unavailable', sourceId, sourceName, sourceUrl, lastUpdated),
      status: 'unavailable',
    };
  }
  return {
    id: indicatorId,
    value: latest.value,
    year: latest.year,
    history,
    unit,
    status: baseStatus,
    sourceId,
    sourceName,
    sourceUrl,
    lastUpdated,
  };
}

function idFallback(id: WbMilitaryIndicatorId): WbMilitaryIndicatorId {
  return id;
}

export function buildUnavailableEquipmentLists(
  gfpUrl: string,
  iissUrl = 'https://www.iiss.org/publications/the-military-balance/',
): {
  reserve: MilitaryEquipmentItem;
  paramilitary: MilitaryEquipmentItem;
  landForces: MilitaryEquipmentItem[];
  airForces: MilitaryEquipmentItem[];
  navalForces: MilitaryEquipmentItem[];
} {
  const make = (
    key: MilitaryEquipmentItem['key'],
    category: MilitaryEquipmentItem['category'],
    labelAr: string,
    labelEn: string,
    sourceName: string,
    sourceUrl: string,
  ): MilitaryEquipmentItem => ({
    key,
    category,
    labelAr,
    labelEn,
    value: null,
    year: null,
    status: 'unavailable',
    sourceName,
    sourceUrl,
  });

  return {
    reserve: make('reservePersonnel', 'manpower', 'قوات الاحتياط', 'Reserve Personnel', 'IISS / Global Firepower', iissUrl),
    paramilitary: make('paramilitaryPersonnel', 'manpower', 'القوات شبه العسكرية', 'Paramilitary Forces', 'IISS / Global Firepower', iissUrl),
    landForces: [
      make('tanks', 'land', 'الدبابات القتالية', 'Battle Tanks', 'Global Firepower / IISS', gfpUrl),
      make('armoredVehicles', 'land', 'المركبات المدرعة', 'Armored Vehicles', 'Global Firepower / IISS', gfpUrl),
      make('artillery', 'land', 'المدفعية الميدانية وذاتية الحركة', 'Artillery Systems', 'Global Firepower / IISS', gfpUrl),
      make('rocketSystems', 'land', 'أنظمة الإطلاق الصاروخي', 'Rocket Projectors (MLRS)', 'Global Firepower / IISS', gfpUrl),
    ],
    airForces: [
      make('fighters', 'air', 'الطائرات المقاتلة والهجومية', 'Fighter & Attack Aircraft', 'Global Firepower / IISS', gfpUrl),
      make('transportAircraft', 'air', 'طائرات النقل العسكري', 'Transport Aircraft', 'Global Firepower / IISS', gfpUrl),
      make('helicopters', 'air', 'المروحيات العسكرية', 'Military Helicopters', 'Global Firepower / IISS', gfpUrl),
      make('otherAircraft', 'air', 'طائرات التدريب والمهام الخاصة', 'Trainers & Special Mission', 'Global Firepower / IISS', gfpUrl),
    ],
    navalForces: [
      make('warships', 'naval', 'السفن الحربية (المدمرات والفرقاطات)', 'Warships (Destroyers & Frigates)', 'Global Firepower / IISS', gfpUrl),
      make('submarines', 'naval', 'الغواصات', 'Submarines', 'Global Firepower / IISS', gfpUrl),
      make('aircraftCarriers', 'naval', 'حاملات الطائرات', 'Aircraft Carriers', 'Global Firepower / IISS', gfpUrl),
      make('majorVessels', 'naval', 'القطع البحرية الرئيسية وزوارق الدورية', 'Major Vessels & Patrol Craft', 'Global Firepower / IISS', gfpUrl),
    ],
  };
}

export function parseMilitaryWorldBankResponse(
  raw: unknown,
  country: Pick<CountryProfile, 'cca2' | 'nameCommon'>,
  armedForcesInfo: ArmedForcesWikidataInfo | null = null,
  nowMs = Date.now(),
): CountryMilitaryProfile {
  const iso2 = country.cca2.trim().toUpperCase();
  const parsed = WbResponseSchema.safeParse(raw);
  const meta = parsed.success ? (parsed.data[0] ?? null) : null;
  const rows = parsed.success ? (parsed.data[1] ?? []) : [];
  const lastUpdated =
    meta && typeof meta.lastupdated === 'string' && meta.lastupdated.trim()
      ? meta.lastupdated.trim()
      : null;

  const wbCountryUrl = `https://data.worldbank.org/country/${encodeURIComponent(iso2)}`;
  const sipriMilexUrl = 'https://www.sipri.org/databases/milex';
  const sipriArmsUrl = 'https://www.sipri.org/databases/armstransfers';
  const iissUrl = 'https://www.iiss.org/publications/the-military-balance/';
  const gfpUrl = buildGlobalFirepowerCountryUrl(country.nameCommon);

  const equipment = buildUnavailableEquipmentLists(gfpUrl, iissUrl);

  const active = parseWbSeries(
    rows,
    'MS.MIL.TOTL.P1',
    'count',
    'estimated',
    'world-bank-iiss',
    'IISS (via World Bank)',
    wbCountryUrl,
    lastUpdated,
  );
  const laborForceShare = parseWbSeries(
    rows,
    'MS.MIL.TOTL.TF.ZS',
    'percent',
    'estimated',
    'world-bank-iiss',
    'IISS (via World Bank)',
    wbCountryUrl,
    lastUpdated,
  );
  const annualUsd = parseWbSeries(
    rows,
    'MS.MIL.XPND.CD',
    'usd',
    'official',
    'world-bank-sipri',
    'SIPRI (via World Bank)',
    sipriMilexUrl,
    lastUpdated,
  );
  const pctGdp = parseWbSeries(
    rows,
    'MS.MIL.XPND.GD.ZS',
    'percent',
    'official',
    'world-bank-sipri',
    'SIPRI (via World Bank)',
    sipriMilexUrl,
    lastUpdated,
  );
  const pctGovExp = parseWbSeries(
    rows,
    'MS.MIL.XPND.ZS',
    'percent',
    'official',
    'world-bank-sipri',
    'SIPRI (via World Bank)',
    sipriMilexUrl,
    lastUpdated,
  );
  const importsTiv = parseWbSeries(
    rows,
    'MS.MIL.MPRT.KD',
    'tiv',
    'estimated',
    'world-bank-sipri',
    'SIPRI Arms Transfers (via WB)',
    sipriArmsUrl,
    lastUpdated,
  );
  const exportsTiv = parseWbSeries(
    rows,
    'MS.MIL.XPRT.KD',
    'tiv',
    'estimated',
    'world-bank-sipri',
    'SIPRI Arms Transfers (via WB)',
    sipriArmsUrl,
    lastUpdated,
  );

  const wbHasData = [active, annualUsd, pctGdp, importsTiv, exportsTiv].some(
    (s) => s.value !== null,
  );

  const sources: MilitarySourceEntry[] = [
    {
      id: 'world-bank-api',
      name: 'World Bank Open Data API',
      status: wbHasData ? 'connected' : 'unavailable',
      lastUpdated,
      url: wbCountryUrl,
      noteAr: 'واجهة API مفتوحة (JSON) تنشر مؤشرات الإنفاق العسكري والقوات العاملة وتجارة الأسلحة.',
      noteEn: 'Open CORS JSON API publishing military spending, armed forces & arms trade series.',
    },
    {
      id: 'sipri-databases',
      name: 'SIPRI Databases (Milex & Arms Transfers)',
      status: annualUsd.value !== null || importsTiv.value !== null ? 'connected' : 'reference-only',
      lastUpdated,
      url: 'https://www.sipri.org/databases',
      noteAr: 'تُجلب مؤشرات الإنفاق وواردات/صادرات الأسلحة (TIV) عبر World Bank API، مع رابط قواعد SIPRI المباشرة.',
      noteEn: 'Spending & TIV arms transfer series sourced via World Bank API; direct link to SIPRI databases.',
    },
    {
      id: 'iiss-military-balance',
      name: 'IISS – The Military Balance',
      status: active.value !== null ? 'connected' : 'reference-only',
      lastUpdated,
      url: iissUrl,
      noteAr: 'تُعرض أعداد القوات العاملة عبر World Bank API؛ تفاصيل المعدات والاحتياط تتطلب الرجوع للإصدار الرسمي.',
      noteEn: 'Active personnel fetched via World Bank API; equipment & reserve totals require official publication.',
    },
    {
      id: 'global-firepower',
      name: 'Global Firepower (GFP)',
      status: 'reference-only',
      lastUpdated: null,
      url: gfpUrl,
      noteAr: 'لا يوفر واجهة API عامة مفتوحة للمتصفح — يتم توفير رابط مرجعي مباشر دون أي كشط آلي.',
      noteEn: 'No free public browser API — direct reference link provided without automated scraping.',
    },
    {
      id: 'wikidata-forces',
      name: 'Wikidata (Armed Forces Profile)',
      status: armedForcesInfo ? 'connected' : 'unavailable',
      lastUpdated: null,
      url: armedForcesInfo?.sourceUrl ?? 'https://www.wikidata.org/',
      noteAr: 'الاسم الرسمي للقوات المسلحة وسنة التأسيس والمقر والموقع الرسمي عند توفرها.',
      noteEn: 'Official armed forces name, founding year, headquarters & website when indexed.',
    },
  ];

  return {
    iso2,
    fetchedAt: nowMs,
    worldBankLastUpdated: lastUpdated,
    manpower: {
      active,
      laborForceShare,
      reserve: equipment.reserve,
      paramilitary: equipment.paramilitary,
    },
    landForces: equipment.landForces,
    airForces: equipment.airForces,
    navalForces: equipment.navalForces,
    defenseSpending: {
      annualUsd,
      pctGdp,
      pctGovExp,
    },
    armsTrade: {
      importsTiv,
      exportsTiv,
    },
    armedForcesInfo,
    sources,
  };
}

/* -------------------------------------------------------------------------- */
/* 24-Hour Browser Cache (reduces API load & honors provider rate limits)     */
/* -------------------------------------------------------------------------- */

const CACHE_PREFIX = 'saqr:military:v1:';
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;

export function readMilitaryCache(
  key: string,
  nowMs = Date.now(),
): CountryMilitaryProfile | null {
  try {
    const raw = localStorage.getItem(CACHE_PREFIX + key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CountryMilitaryProfile;
    if (!parsed || typeof parsed.fetchedAt !== 'number') return null;
    if (nowMs - parsed.fetchedAt > CACHE_TTL_MS) {
      localStorage.removeItem(CACHE_PREFIX + key);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function writeMilitaryCache(
  key: string,
  profile: CountryMilitaryProfile,
): void {
  try {
    localStorage.setItem(CACHE_PREFIX + key, JSON.stringify(profile));
  } catch {
    // Ignore storage quota or private-browsing failures
  }
}

/* -------------------------------------------------------------------------- */
/* Live Fetchers (100% CORS-open, browser-only, zero backend)                 */
/* -------------------------------------------------------------------------- */

async function fetchArmedForcesFromWikidata(
  iso2: string,
  language: LanguageMode,
  signal?: AbortSignal,
): Promise<ArmedForcesWikidataInfo | null> {
  const safeIso = iso2.toUpperCase().replace(/[^A-Z]/g, '');
  if (!safeIso) return null;
  const langOrder = language === 'ar' ? 'ar,en' : 'en,ar';
  const query = `
    SELECT ?force ?forceLabel ?inception ?website ?hqLabel WHERE {
      ?country wdt:P297 "${safeIso}" ; wdt:P31 wd:Q3624078 .
      ?force wdt:P31 wd:Q772547 ; wdt:P17 ?country .
      OPTIONAL { ?force wdt:P571 ?inception. }
      OPTIONAL { ?force wdt:P856 ?website. }
      OPTIONAL { ?force wdt:P159 ?hq. }
      SERVICE wikibase:label { bd:serviceParam wikibase:language "${langOrder}". }
    }
    LIMIT 1
  `.trim();

  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 8000);
  if (signal) {
    signal.addEventListener('abort', () => controller.abort(), {once: true});
  }

  try {
    const res = await fetch(
      `https://query.wikidata.org/sparql?format=json&query=${encodeURIComponent(query)}`,
      {signal: controller.signal, mode: 'cors'},
    );
    if (!res.ok) return null;
    const parsed = WikidataSparqlSchema.safeParse(await res.json());
    if (!parsed.success) return null;
    const row = parsed.data.results.bindings[0];
    if (!row) return null;

    const forceUri = row.force?.value ?? '';
    const name = row.forceLabel?.value?.trim() || null;
    if (!name || /^Q\d+$/.test(name)) return null;

    const inceptionRaw = row.inception?.value?.trim() ?? '';
    const inception = /^\d{4}/.test(inceptionRaw) ? inceptionRaw.slice(0, 4) : null;
    const websiteRaw = row.website?.value?.trim() ?? null;
    const officialWebsite = isSafeHttpUrl(websiteRaw) ? websiteRaw : null;
    const hqRaw = row.hqLabel?.value?.trim() ?? null;
    const headquarters = hqRaw && !/^Q\d+$/.test(hqRaw) ? hqRaw : null;

    return {
      name,
      inception,
      officialWebsite,
      headquarters,
      sourceUrl: isSafeHttpUrl(forceUri) ? forceUri : 'https://www.wikidata.org/',
    };
  } catch {
    return null;
  } finally {
    window.clearTimeout(timeout);
  }
}

export async function fetchCountryMilitaryProfile(
  country: Pick<CountryProfile, 'cca2' | 'nameCommon'>,
  language: LanguageMode,
  signal?: AbortSignal,
): Promise<CountryMilitaryProfile> {
  const iso2 = country.cca2.trim().toUpperCase();
  const cacheKey = `${iso2}:${language}`;
  const cached = readMilitaryCache(cacheKey);
  if (cached) return cached;

  const wbUrl =
    `https://api.worldbank.org/v2/country/${encodeURIComponent(iso2)}` +
    `/indicator/${WB_MILITARY_INDICATORS.join(';')}?source=2&format=json&mrv=15&per_page=150`;

  const [wbResult, wdResult] = await Promise.allSettled([
    fetch(wbUrl, {signal, mode: 'cors'}).then(async (res) => {
      if (!res.ok) throw new Error(`World Bank military API error (${res.status})`);
      return res.json() as Promise<unknown>;
    }),
    fetchArmedForcesFromWikidata(iso2, language, signal),
  ]);

  const wbRaw = wbResult.status === 'fulfilled' ? wbResult.value : [null, []];
  const wdInfo = wdResult.status === 'fulfilled' ? wdResult.value : null;

  const profile = parseMilitaryWorldBankResponse(wbRaw, country, wdInfo);
  // Only cache when World Bank responded successfully so transient failures retry later
  if (wbResult.status === 'fulfilled') {
    writeMilitaryCache(cacheKey, profile);
  }
  return profile;
}
