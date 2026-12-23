import {CalculationMethod, Coordinates, PrayerTimes} from 'adhan';
import {z} from 'zod';
import {fetchPublicJson} from '@/services/api/http-client';
import type {CountryCity} from '@/types/atlas';

const PopulatedPlacesSchema = z.object({
  features: z.array(
    z.object({
      properties: z.object({
        name: z.string().nullish(),
        nameascii: z.string().nullish(),
        adm1name: z.string().nullish(),
        adm0_a3: z.string().nullish(),
        iso_a2: z.string().nullish(),
        pop_max: z.number().nullish(),
        adm0cap: z.number().nullish(),
        latitude: z.number().nullish(),
        longitude: z.number().nullish(),
      }),
      geometry: z.object({
        coordinates: z.array(z.number()),
      }),
    }),
  ),
});

/**
 * Curated Arabic labels for Syrian & major regional governorates/cities so Arabic UI
 * renders crisp localized names (e.g., حلب، حمص، دمشق، اللاذقية، حماة، درعا، إدلب...).
 */
const ARABIC_CITY_NAMES: Record<string, string> = {
  // Syria
  damascus: 'دمشق',
  dimashq: 'دمشق',
  aleppo: 'حلب',
  halab: 'حلب',
  homs: 'حمص',
  hims: 'حمص',
  hama: 'حماة',
  hamah: 'حماة',
  latakia: 'اللاذقية',
  'al ladhiqiyah': 'اللاذقية',
  tartus: 'طرطوس',
  idlib: 'إدلب',
  'ar raqqah': 'الرقة',
  raqqah: 'الرقة',
  'dayr az zawr': 'دير الزور',
  'deir ez-zor': 'دير الزور',
  'al hasakah': 'الحسكة',
  'al qamishli': 'القامشلي',
  "dar'a": 'درعا',
  daraa: 'درعا',
  'as suwayda': 'السويداء',
  tadmur: 'تدمر',
  douma: 'دوما',
  manbij: 'منبج',
  izaz: 'أعزاز',
  'abu kamal': 'البوكمال',
  'madinat ath thawrah': 'الطبقة',
  quneitra: 'القنيطرة',
  // Egypt
  cairo: 'القاهرة',
  alexandria: 'الإسكندرية',
  giza: 'الجيزة',
  aswan: 'أسوان',
  luxor: 'الأقصر',
  suez: 'السويس',
  'port said': 'بورسعيد',
  mansura: 'المنصورة',
  tanta: 'طنطا',
  // Saudi Arabia
  riyadh: 'الرياض',
  jeddah: 'جدة',
  mecca: 'مكة المكرمة',
  makkah: 'مكة المكرمة',
  medina: 'المدينة المنورة',
  dammam: 'الدمام',
  tabuk: 'تبوك',
  abha: 'أبها',
  taif: 'الطائف',
  // Jordan / Lebanon / Palestine / Iraq
  amman: 'عمّان',
  irbid: 'إربد',
  zarqa: 'الزرقاء',
  aqaba: 'العقبة',
  beirut: 'بيروت',
  tripoli: 'طرابلس',
  sidon: 'صيدا',
  tyre: 'صور',
  jerusalem: 'القدس',
  gaza: 'غزة',
  ramallah: 'رام الله',
  hebron: 'الخليل',
  nablus: 'نابلس',
  baghdad: 'بغداد',
  basra: 'البصرة',
  mosul: 'الموصل',
  erbil: 'أربيل',
  najaf: 'النجف',
  karbala: 'كربلاء',
  kirkuk: 'كركوك',
  // Gulf / North Africa / Turkey
  dubai: 'دبي',
  'abu dhabi': 'أبوظبي',
  sharjah: 'الشارقة',
  doha: 'الدوحة',
  'kuwait city': 'مدينة الكويت',
  manama: 'المنامة',
  muscat: 'مسقط',
  istanbul: 'إسطنبول',
  ankara: 'أنقرة',
  gaziantep: 'غازي عنتاب',
  casablanca: 'الدار البيضاء',
  rabat: 'الرباط',
  tunis: 'تونس',
  algiers: 'الجزائر',
  khartoum: 'الخرطوم',
  sanaa: 'صنعاء',
  aden: 'عدن',
};

function resolveArabicCityName(name: string, nameAscii?: string | null): string | null {
  const k1 = name.trim().toLowerCase();
  if (ARABIC_CITY_NAMES[k1]) return ARABIC_CITY_NAMES[k1];
  if (nameAscii) {
    const k2 = nameAscii.trim().toLowerCase();
    if (ARABIC_CITY_NAMES[k2]) return ARABIC_CITY_NAMES[k2];
  }
  return null;
}

const CITIES_CACHE_KEY = 'saqr:cities:cache:v1';

function readCitiesCache(): CountryCity[] | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(CITIES_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) && parsed.length > 50 ? (parsed as CountryCity[]) : null;
  } catch {
    return null;
  }
}

function writeCitiesCache(cities: CountryCity[]): void {
  try {
    if (typeof localStorage === 'undefined' || cities.length < 50) return;
    // Keep top ~2,500 major/capital cities cached to stay well under localStorage quota
    const compact = cities
      .filter((c) => c.isCapital || c.population >= 100_000)
      .slice(0, 2500);
    localStorage.setItem(CITIES_CACHE_KEY, JSON.stringify(compact));
  } catch {
    // Ignore storage quota errors
  }
}

let cachedCitiesPromise: Promise<CountryCity[]> | null = null;

export async function fetchAllWorldCities(signal?: AbortSignal): Promise<CountryCity[]> {
  if (cachedCitiesPromise) return cachedCitiesPromise;

  cachedCitiesPromise = fetchPublicJson({
    sourceId: 'adhan-prayer-times',
    url: 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_populated_places_simple.geojson',
    schema: PopulatedPlacesSchema,
    timeoutMs: 20_000,
    signal,
  })
    .then((data) => {
      const cities: CountryCity[] = [];
      for (let i = 0; i < data.features.length; i += 1) {
        const f = data.features[i];
        const p = f.properties;
        const lat = p.latitude ?? f.geometry.coordinates[1];
        const lon = p.longitude ?? f.geometry.coordinates[0];
        if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;
        const nameEn = (p.name ?? p.nameascii ?? '').trim();
        if (!nameEn) continue;
        cities.push({
          id: `${p.iso_a2 ?? 'XX'}-${i}`,
          nameEn,
          nameAr: resolveArabicCityName(nameEn, p.nameascii),
          region: p.adm1name?.trim() || null,
          iso2: (p.iso_a2 ?? '').toUpperCase(),
          adm0A3: (p.adm0_a3 ?? '').toUpperCase(),
          lat,
          lon,
          population: p.pop_max ?? 0,
          isCapital: p.adm0cap === 1,
        });
      }
      writeCitiesCache(cities);
      return cities;
    })
    .catch((err) => {
      cachedCitiesPromise = null;
      const cached = readCitiesCache();
      if (cached) return cached;
      throw err;
    });

  return cachedCitiesPromise;
}

export function getCitiesForCountry(
  allCities: CountryCity[],
  iso2: string,
  cca3?: string,
  fallbackCapital?: {nameEn: string; nameAr?: string | null; lat: number; lon: number},
): CountryCity[] {
  const upper2 = iso2.toUpperCase();
  const upper3 = cca3?.toUpperCase() ?? '';
  const matched = allCities
    .filter((c) => c.iso2 === upper2 || (upper3 && c.adm0A3 === upper3))
    .sort((a, b) => {
      if (a.isCapital !== b.isCapital) return a.isCapital ? -1 : 1;
      return b.population - a.population;
    });

  if (matched.length > 0) return matched;
  if (fallbackCapital) {
    return [
      {
        id: `${upper2}-cap`,
        nameEn: fallbackCapital.nameEn,
        nameAr: fallbackCapital.nameAr ?? resolveArabicCityName(fallbackCapital.nameEn),
        region: null,
        iso2: upper2,
        adm0A3: upper3,
        lat: fallbackCapital.lat,
        lon: fallbackCapital.lon,
        population: 0,
        isCapital: true,
      },
    ];
  }
  return [];
}

export function getPrayerMethodForCountry(iso2: string): {
  labelAr: string;
  labelEn: string;
  build: () => ReturnType<typeof CalculationMethod.MuslimWorldLeague>;
} {
  const code = iso2.toUpperCase();
  if (['SA', 'YE', 'BH', 'OM'].includes(code)) {
    return {
      labelAr: 'أم القرى (مكة المكرمة)',
      labelEn: 'Umm al-Qura (Makkah)',
      build: () => CalculationMethod.UmmAlQura(),
    };
  }
  if (['EG', 'SY', 'LB', 'JO', 'PS', 'SD', 'LY'].includes(code)) {
    return {
      labelAr: 'الهيئة المصرية العامة للمساحة',
      labelEn: 'Egyptian General Authority',
      build: () => CalculationMethod.Egyptian(),
    };
  }
  if (code === 'AE') {
    return {
      labelAr: 'دبي',
      labelEn: 'Dubai',
      build: () => CalculationMethod.Dubai(),
    };
  }
  if (code === 'QA') {
    return {
      labelAr: 'قطر',
      labelEn: 'Qatar',
      build: () => CalculationMethod.Qatar(),
    };
  }
  if (code === 'KW') {
    return {
      labelAr: 'الكويت',
      labelEn: 'Kuwait',
      build: () => CalculationMethod.Kuwait(),
    };
  }
  if (code === 'TR') {
    return {
      labelAr: 'رئاسة الشؤون الدينية (تركيا)',
      labelEn: 'Diyanet (Turkey)',
      build: () => CalculationMethod.Turkey(),
    };
  }
  if (['PK', 'IN', 'BD', 'AF'].includes(code)) {
    return {
      labelAr: 'جامعة العلوم الإسلامية (كراتشي)',
      labelEn: 'Karachi',
      build: () => CalculationMethod.Karachi(),
    };
  }
  if (['US', 'CA'].includes(code)) {
    return {
      labelAr: 'الجمعية الإسلامية لأمريكا الشمالية (ISNA)',
      labelEn: 'ISNA (North America)',
      build: () => CalculationMethod.NorthAmerica(),
    };
  }
  if (code === 'SG') {
    return {
      labelAr: 'سنغافورة (MUIS)',
      labelEn: 'Singapore (MUIS)',
      build: () => CalculationMethod.Singapore(),
    };
  }
  if (code === 'IR') {
    return {
      labelAr: 'معهد الجيوفيزياء (طهران)',
      labelEn: 'Tehran',
      build: () => CalculationMethod.Tehran(),
    };
  }
  return {
    labelAr: 'رابطة العالم الإسلامي',
    labelEn: 'Muslim World League',
    build: () => CalculationMethod.MuslimWorldLeague(),
  };
}

export interface ComputedPrayerTimes {
  fajr: Date;
  sunrise: Date;
  dhuhr: Date;
  asr: Date;
  maghrib: Date;
  isha: Date;
  nextPrayer: 'fajr' | 'sunrise' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';
  nextPrayerTime: Date;
  methodLabelAr: string;
  methodLabelEn: string;
}

export function computeCityPrayerTimes(
  lat: number,
  lon: number,
  iso2: string,
  now: Date = new Date(),
): ComputedPrayerTimes {
  const coords = new Coordinates(lat, lon);
  const methodInfo = getPrayerMethodForCountry(iso2);
  const params = methodInfo.build();
  const pt = new PrayerTimes(coords, now, params);

  const schedule: Array<{
    key: ComputedPrayerTimes['nextPrayer'];
    time: Date;
  }> = [
    {key: 'fajr', time: pt.fajr},
    {key: 'sunrise', time: pt.sunrise},
    {key: 'dhuhr', time: pt.dhuhr},
    {key: 'asr', time: pt.asr},
    {key: 'maghrib', time: pt.maghrib},
    {key: 'isha', time: pt.isha},
  ];

  const upcoming = schedule.find((item) => item.time.getTime() > now.getTime());
  let nextPrayer: ComputedPrayerTimes['nextPrayer'] = 'fajr';
  let nextPrayerTime: Date;

  if (upcoming) {
    nextPrayer = upcoming.key;
    nextPrayerTime = upcoming.time;
  } else {
    const tomorrow = new Date(now.getTime() + 86_400_000);
    const tomorrowPt = new PrayerTimes(coords, tomorrow, params);
    nextPrayer = 'fajr';
    nextPrayerTime = tomorrowPt.fajr;
  }

  return {
    fajr: pt.fajr,
    sunrise: pt.sunrise,
    dhuhr: pt.dhuhr,
    asr: pt.asr,
    maghrib: pt.maghrib,
    isha: pt.isha,
    nextPrayer,
    nextPrayerTime,
    methodLabelAr: methodInfo.labelAr,
    methodLabelEn: methodInfo.labelEn,
  };
}
