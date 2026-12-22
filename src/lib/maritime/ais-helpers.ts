/**
 * Real ITU-R maritime helpers for decoding MMSI country (MID), AIS ship type codes,
 * navigational status codes, and AIS ETA timestamps. Zero fabricated data.
 */

const MMSI_MID_TO_COUNTRY: Record<string, {en: string; ar: string; iso2: string}> = {
  '205': {en: 'Belgium', ar: 'بلجيكا', iso2: 'BE'},
  '209': {en: 'Cyprus', ar: 'قبرص', iso2: 'CY'},
  '210': {en: 'Cyprus', ar: 'قبرص', iso2: 'CY'},
  '211': {en: 'Germany', ar: 'ألمانيا', iso2: 'DE'},
  '212': {en: 'Cyprus', ar: 'قبرص', iso2: 'CY'},
  '215': {en: 'Malta', ar: 'مالطا', iso2: 'MT'},
  '218': {en: 'Germany', ar: 'ألمانيا', iso2: 'DE'},
  '219': {en: 'Denmark', ar: 'الدنمارك', iso2: 'DK'},
  '220': {en: 'Denmark', ar: 'الدنمارك', iso2: 'DK'},
  '224': {en: 'Spain', ar: 'إسبانيا', iso2: 'ES'},
  '225': {en: 'Spain', ar: 'إسبانيا', iso2: 'ES'},
  '226': {en: 'France', ar: 'فرنسا', iso2: 'FR'},
  '227': {en: 'France', ar: 'فرنسا', iso2: 'FR'},
  '228': {en: 'France', ar: 'فرنسا', iso2: 'FR'},
  '229': {en: 'Malta', ar: 'مالطا', iso2: 'MT'},
  '230': {en: 'Finland', ar: 'فنلندا', iso2: 'FI'},
  '231': {en: 'Faroe Islands', ar: 'جزر فارو', iso2: 'FO'},
  '232': {en: 'United Kingdom', ar: 'المملكة المتحدة', iso2: 'GB'},
  '233': {en: 'United Kingdom', ar: 'المملكة المتحدة', iso2: 'GB'},
  '234': {en: 'United Kingdom', ar: 'المملكة المتحدة', iso2: 'GB'},
  '235': {en: 'United Kingdom', ar: 'المملكة المتحدة', iso2: 'GB'},
  '236': {en: 'Gibraltar', ar: 'جبل طارق', iso2: 'GI'},
  '237': {en: 'Greece', ar: 'اليونان', iso2: 'GR'},
  '238': {en: 'Croatia', ar: 'كرواتيا', iso2: 'HR'},
  '239': {en: 'Greece', ar: 'اليونان', iso2: 'GR'},
  '240': {en: 'Greece', ar: 'اليونان', iso2: 'GR'},
  '241': {en: 'Greece', ar: 'اليونان', iso2: 'GR'},
  '242': {en: 'Morocco', ar: 'المغرب', iso2: 'MA'},
  '244': {en: 'Netherlands', ar: 'هولندا', iso2: 'NL'},
  '245': {en: 'Netherlands', ar: 'هولندا', iso2: 'NL'},
  '246': {en: 'Netherlands', ar: 'هولندا', iso2: 'NL'},
  '247': {en: 'Italy', ar: 'إيطاليا', iso2: 'IT'},
  '248': {en: 'Malta', ar: 'مالطا', iso2: 'MT'},
  '249': {en: 'Malta', ar: 'مالطا', iso2: 'MT'},
  '250': {en: 'Ireland', ar: 'أيرلندا', iso2: 'IE'},
  '255': {en: 'Portugal', ar: 'البرتغال', iso2: 'PT'},
  '256': {en: 'Malta', ar: 'مالطا', iso2: 'MT'},
  '257': {en: 'Norway', ar: 'النرويج', iso2: 'NO'},
  '258': {en: 'Norway', ar: 'النرويج', iso2: 'NO'},
  '259': {en: 'Norway', ar: 'النرويج', iso2: 'NO'},
  '261': {en: 'Poland', ar: 'بولندا', iso2: 'PL'},
  '263': {en: 'Portugal', ar: 'البرتغال', iso2: 'PT'},
  '265': {en: 'Sweden', ar: 'السويد', iso2: 'SE'},
  '266': {en: 'Sweden', ar: 'السويد', iso2: 'SE'},
  '271': {en: 'Turkey', ar: 'تركيا', iso2: 'TR'},
  '273': {en: 'Russia', ar: 'روسيا', iso2: 'RU'},
  '275': {en: 'Latvia', ar: 'لاتفيا', iso2: 'LV'},
  '276': {en: 'Estonia', ar: 'إستونيا', iso2: 'EE'},
  '277': {en: 'Lithuania', ar: 'ليتوانيا', iso2: 'LT'},
  '304': {en: 'Antigua & Barbuda', ar: 'أنتيغوا وباربودا', iso2: 'AG'},
  '305': {en: 'Antigua & Barbuda', ar: 'أنتيغوا وباربودا', iso2: 'AG'},
  '308': {en: 'Bahamas', ar: 'باهاماس', iso2: 'BS'},
  '309': {en: 'Bahamas', ar: 'باهاماس', iso2: 'BS'},
  '311': {en: 'Bahamas', ar: 'باهاماس', iso2: 'BS'},
  '314': {en: 'Barbados', ar: 'باربادوس', iso2: 'BB'},
  '316': {en: 'Canada', ar: 'كندا', iso2: 'CA'},
  '319': {en: 'Cayman Islands', ar: 'جزر كايمان', iso2: 'KY'},
  '338': {en: 'United States', ar: 'الولايات المتحدة', iso2: 'US'},
  '351': {en: 'Panama', ar: 'بنما', iso2: 'PA'},
  '352': {en: 'Panama', ar: 'بنما', iso2: 'PA'},
  '353': {en: 'Panama', ar: 'بنما', iso2: 'PA'},
  '354': {en: 'Panama', ar: 'بنما', iso2: 'PA'},
  '355': {en: 'Panama', ar: 'بنما', iso2: 'PA'},
  '356': {en: 'Panama', ar: 'بنما', iso2: 'PA'},
  '357': {en: 'Panama', ar: 'بنما', iso2: 'PA'},
  '366': {en: 'United States', ar: 'الولايات المتحدة', iso2: 'US'},
  '367': {en: 'United States', ar: 'الولايات المتحدة', iso2: 'US'},
  '368': {en: 'United States', ar: 'الولايات المتحدة', iso2: 'US'},
  '369': {en: 'United States', ar: 'الولايات المتحدة', iso2: 'US'},
  '370': {en: 'Panama', ar: 'بنما', iso2: 'PA'},
  '371': {en: 'Panama', ar: 'بنما', iso2: 'PA'},
  '372': {en: 'Panama', ar: 'بنما', iso2: 'PA'},
  '373': {en: 'Panama', ar: 'بنما', iso2: 'PA'},
  '374': {en: 'Panama', ar: 'بنما', iso2: 'PA'},
  '375': {en: 'St. Vincent & Grenadines', ar: 'سانت فنسنت', iso2: 'VC'},
  '376': {en: 'St. Vincent & Grenadines', ar: 'سانت فنسنت', iso2: 'VC'},
  '377': {en: 'St. Vincent & Grenadines', ar: 'سانت فنسنت', iso2: 'VC'},
  '403': {en: 'Saudi Arabia', ar: 'السعودية', iso2: 'SA'},
  '408': {en: 'Bahrain', ar: 'البحرين', iso2: 'BH'},
  '412': {en: 'China', ar: 'الصين', iso2: 'CN'},
  '413': {en: 'China', ar: 'الصين', iso2: 'CN'},
  '414': {en: 'China', ar: 'الصين', iso2: 'CN'},
  '419': {en: 'India', ar: 'الهند', iso2: 'IN'},
  '422': {en: 'Iran', ar: 'إيران', iso2: 'IR'},
  '425': {en: 'Iraq', ar: 'العراق', iso2: 'IQ'},
  '428': {en: 'Israel', ar: 'إسرائيل', iso2: 'IL'},
  '431': {en: 'Japan', ar: 'اليابان', iso2: 'JP'},
  '432': {en: 'Japan', ar: 'اليابان', iso2: 'JP'},
  '438': {en: 'Jordan', ar: 'الأردن', iso2: 'JO'},
  '440': {en: 'South Korea', ar: 'كوريا الجنوبية', iso2: 'KR'},
  '447': {en: 'Kuwait', ar: 'الكويت', iso2: 'KW'},
  '450': {en: 'Lebanon', ar: 'لبنان', iso2: 'LB'},
  '461': {en: 'Oman', ar: 'عُمان', iso2: 'OM'},
  '466': {en: 'Qatar', ar: 'قطر', iso2: 'QA'},
  '468': {en: 'Syria', ar: 'سوريا', iso2: 'SY'},
  '470': {en: 'United Arab Emirates', ar: 'الإمارات', iso2: 'AE'},
  '471': {en: 'United Arab Emirates', ar: 'الإمارات', iso2: 'AE'},
  '477': {en: 'Hong Kong', ar: 'هونغ كونغ', iso2: 'HK'},
  '503': {en: 'Australia', ar: 'أستراليا', iso2: 'AU'},
  '533': {en: 'Malaysia', ar: 'ماليزيا', iso2: 'MY'},
  '538': {en: 'Marshall Islands', ar: 'جزر مارشال', iso2: 'MH'},
  '563': {en: 'Singapore', ar: 'سنغافورة', iso2: 'SG'},
  '564': {en: 'Singapore', ar: 'سنغافورة', iso2: 'SG'},
  '565': {en: 'Singapore', ar: 'سنغافورة', iso2: 'SG'},
  '566': {en: 'Singapore', ar: 'سنغافورة', iso2: 'SG'},
  '605': {en: 'Algeria', ar: 'الجزائر', iso2: 'DZ'},
  '622': {en: 'Egypt', ar: 'مصر', iso2: 'EG'},
  '636': {en: 'Liberia', ar: 'ليبيريا', iso2: 'LR'},
  '637': {en: 'Liberia', ar: 'ليبيريا', iso2: 'LR'},
  '642': {en: 'Libya', ar: 'ليبيا', iso2: 'LY'},
  '672': {en: 'Tunisia', ar: 'تونس', iso2: 'TN'},
};

export function getCountryFromMmsi(
  mmsi: string,
): {en: string; ar: string; iso2: string} | null {
  if (!mmsi || mmsi.length < 3) return null;
  const mid = mmsi.slice(0, 3);
  return MMSI_MID_TO_COUNTRY[mid] ?? null;
}

export function decodeAisShipType(code: number | null | undefined, lang: 'ar' | 'en'): string | null {
  if (typeof code !== 'number' || !Number.isFinite(code) || code <= 0) return null;
  const isAr = lang === 'ar';
  if (code === 30) return isAr ? 'سفينة صيد' : 'Fishing vessel';
  if (code === 31 || code === 32) return isAr ? 'سفينة قطر' : 'Towing vessel';
  if (code === 33) return isAr ? 'كراكة بحرية' : 'Dredger';
  if (code === 35) return isAr ? 'سفينة عسكرية' : 'Military ops';
  if (code === 36) return isAr ? 'قارب شراعي' : 'Sailing vessel';
  if (code === 37) return isAr ? 'يخت / قارب ترفيهي' : 'Pleasure craft';
  if (code >= 40 && code <= 49) return isAr ? 'زورق فائق السرعة' : 'High-speed craft';
  if (code === 50) return isAr ? 'قارب إرشاد' : 'Pilot vessel';
  if (code === 51) return isAr ? 'بحث وإنقاذ' : 'Search & rescue';
  if (code === 52) return isAr ? 'قاطرة بحرية' : 'Tug';
  if (code === 53) return isAr ? 'خدمة موانئ' : 'Port tender';
  if (code === 55) return isAr ? 'خفر سواحل / أمن' : 'Law enforcement';
  if (code >= 60 && code <= 69) return isAr ? 'سفينة ركاب' : 'Passenger ship';
  if (code >= 70 && code <= 79) return isAr ? 'سفينة شحن' : 'Cargo ship';
  if (code >= 80 && code <= 89) return isAr ? 'ناقلة نفط / مواد' : 'Tanker';
  return isAr ? `سفينة (${code})` : `Vessel (${code})`;
}

export function decodeAisNavStatus(status: number | null | undefined, lang: 'ar' | 'en'): string | null {
  if (typeof status !== 'number' || !Number.isFinite(status)) return null;
  const isAr = lang === 'ar';
  const map: Record<number, {en: string; ar: string}> = {
    0: {en: 'Under way using engine', ar: 'مبحرة بالمحرك'},
    1: {en: 'At anchor', ar: 'راسية بالمخطاف'},
    2: {en: 'Not under command', ar: 'خارج السيطرة'},
    3: {en: 'Restricted manoeuvrability', ar: 'قدرة مناورة محدودة'},
    4: {en: 'Constrained by draught', ar: 'مقيدة بالغاطس'},
    5: {en: 'Moored', ar: 'مربوطة بالرصيف'},
    6: {en: 'Aground', ar: 'جانحة'},
    7: {en: 'Engaged in fishing', ar: 'في حالة صيد'},
    8: {en: 'Under way sailing', ar: 'مبحرة بالشراع'},
  };
  const found = map[status];
  return found ? (isAr ? found.ar : found.en) : null;
}

/**
 * Decodes Digitraffic packed 20-bit AIS ETA integer (MMMM DDDDD HHHHH mmmmmm).
 */
export function decodeDigitrafficEta(etaPacked: number | null | undefined): string | null {
  if (typeof etaPacked !== 'number' || etaPacked <= 0) return null;
  const minute = etaPacked & 0x3f;
  const hour = (etaPacked >> 6) & 0x1f;
  const day = (etaPacked >> 11) & 0x1f;
  const month = (etaPacked >> 16) & 0x0f;
  if (month < 1 || month > 12 || day < 1 || day > 31 || hour > 23 || minute > 59) return null;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(month)}-${pad(day)} ${pad(hour)}:${pad(minute)} UTC`;
}

/**
 * Projects a vessel or aircraft forward smoothly along its real heading & ground speed
 * between live telemetry updates (capped to avoid drifting away from reality).
 */
export function projectPosition(
  lat: number,
  lon: number,
  speedKnots: number | null,
  headingDeg: number | null,
  elapsedSeconds: number,
  maxSeconds = 45,
): [number, number] {
  if (
    !speedKnots ||
    speedKnots < 0.5 ||
    headingDeg === null ||
    !Number.isFinite(headingDeg) ||
    elapsedSeconds <= 0
  ) {
    return [lon, lat];
  }
  const dt = Math.min(elapsedSeconds, maxSeconds);
  const speedMetersPerSec = speedKnots * 0.514444;
  const distanceMeters = speedMetersPerSec * dt;
  const earthRadius = 6_371_000;
  const rad = (deg: number) => (deg * Math.PI) / 180;
  const deg = (r: number) => (r * 180) / Math.PI;

  const phi1 = rad(lat);
  const lambda1 = rad(lon);
  const theta = rad(headingDeg);
  const delta = distanceMeters / earthRadius;

  const sinPhi2 = Math.sin(phi1) * Math.cos(delta) + Math.cos(phi1) * Math.sin(delta) * Math.cos(theta);
  const phi2 = Math.asin(Math.max(-1, Math.min(1, sinPhi2)));
  const lambda2 =
    lambda1 +
    Math.atan2(
      Math.sin(theta) * Math.sin(delta) * Math.cos(phi1),
      Math.cos(delta) - Math.sin(phi1) * Math.sin(phi2),
    );

  return [deg(lambda2), deg(phi2)];
}
