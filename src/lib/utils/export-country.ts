import {buildGibsTileUrl, GIBS_LAYER_SPECS} from '@/services/adapters/gibs.adapter';
import {getWorldCountriesGeoJson} from '@/services/adapters/world-geography';
import {formatCompactNumber, formatNumber} from '@/lib/utils/format';
import type {CountryProfile, CountryWeather, GibsLayerMode, WorldBankMetric} from '@/types/atlas';

export interface CountryExportPayload {
  country: CountryProfile;
  language: 'en' | 'ar';
  capitalLabel: string;
  population: number | null;
  areaKm2: number | null;
  weather?: CountryWeather | null;
  indicators: WorldBankMetric[];
  summaryText?: string | null;
  localClock?: string | null;
  headOfState?: string | null;
  governmentForm?: string | null;
  drivingSide?: string | null;
  inceptionDate?: string | null;
  theme?: 'dark' | 'light';
}

export interface PrayerCardExportPayload {
  cityName: string;
  countryName: string;
  flagPng?: string;
  language: 'en' | 'ar';
  methodLabel: string;
  timezoneLabel: string;
  dateLabel: string;
  nextPrayerKey: 'fajr' | 'sunrise' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';
  times: Record<'fajr' | 'sunrise' | 'dhuhr' | 'asr' | 'maghrib' | 'isha', string>;
  qiblaDeg: number;
  qiblaCardinal: string;
  distanceToMakkahKm: number;
  theme?: 'dark' | 'light';
}

export interface TimezoneCardExportPayload {
  language: 'en' | 'ar';
  homeLabel: string;
  homeClock: string;
  homeUtcOffset: string;
  targetLabel: string;
  targetClock: string;
  targetUtcOffset: string;
  diffLabel: string;
  syncedPrayers?: Array<{label: string; targetTime: string; homeTime: string}>;
  theme?: 'dark' | 'light';
}

export interface GibsSwipeCardExportPayload {
  language: 'en' | 'ar';
  mode: GibsLayerMode;
  beforeDate: string;
  afterDate: string;
  beforeLabel: string;
  afterLabel: string;
  country: CountryProfile | null;
  centerLat: number;
  centerLon: number;
  zoom: number;
  theme?: 'dark' | 'light';
}

function escapeCsvCell(value: string | number | null | undefined): string {
  const s = value === null || value === undefined ? '' : String(value);
  if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function loadCorsImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.referrerPolicy = 'no-referrer';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function findCountryRings(country: CountryProfile): Array<Array<[number, number]>> {
  const fc = getWorldCountriesGeoJson();
  const targetName = country.nameCommon.toLowerCase();
  const feat = fc.features.find(
    (f) =>
      f.id === country.ccn3 ||
      f.properties.id === country.ccn3 ||
      f.properties.name.toLowerCase() === targetName ||
      (country.cca2 === 'RU' && f.id === '643'),
  );
  if (!feat) return [];

  const rings: Array<Array<[number, number]>> = [];
  if (feat.geometry.type === 'Polygon') {
    const outer = (feat.geometry.coordinates as Array<Array<[number, number]>>)[0];
    if (outer?.length) rings.push(outer);
  } else if (feat.geometry.type === 'MultiPolygon') {
    for (const poly of feat.geometry.coordinates as Array<Array<Array<[number, number]>>>) {
      if (poly[0]?.length) rings.push(poly[0]);
    }
  }
  return rings;
}

function computeRingsBbox(rings: Array<Array<[number, number]>>) {
  let minLon = Infinity;
  let maxLon = -Infinity;
  let minLat = Infinity;
  let maxLat = -Infinity;
  for (const ring of rings) {
    for (const [lon, lat] of ring) {
      if (lon < minLon) minLon = lon;
      if (lon > maxLon) maxLon = lon;
      if (lat < minLat) minLat = lat;
      if (lat > maxLat) maxLat = lat;
    }
  }
  return {minLon, maxLon, minLat, maxLat};
}

function drawCountrySilhouetteCanvas(
  ctx: CanvasRenderingContext2D,
  country: CountryProfile,
  boxX: number,
  boxY: number,
  boxW: number,
  boxH: number,
  dark: boolean,
) {
  const rings = findCountryRings(country);
  if (rings.length === 0) return;
  const {minLon, maxLon, minLat, maxLat} = computeRingsBbox(rings);
  const pad = 20;
  const spanLon = Math.max(0.5, maxLon - minLon);
  const spanLat = Math.max(0.5, maxLat - minLat);
  const midLatRad = (((minLat + maxLat) / 2) * Math.PI) / 180;
  const cosLat = Math.max(0.25, Math.cos(midLatRad));
  const scaledW = spanLon * cosLat;
  const scale = Math.min((boxW - pad * 2) / scaledW, (boxH - pad * 2) / spanLat);

  const drawW = scaledW * scale;
  const drawH = spanLat * scale;
  const offsetX = boxX + (boxW - drawW) / 2;
  const offsetY = boxY + (boxH - drawH) / 2;

  const project = ([lon, lat]: [number, number]): [number, number] => [
    offsetX + (lon - minLon) * cosLat * scale,
    offsetY + (maxLat - lat) * scale,
  ];

  // Subtle graticule grid lines behind silhouette
  ctx.save();
  roundRect(ctx, boxX, boxY, boxW, boxH, 16);
  ctx.clip();
  ctx.strokeStyle = dark ? 'rgba(148,163,184,0.09)' : 'rgba(15,23,42,0.07)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 6; i++) {
    const gx = boxX + (boxW * i) / 6;
    const gy = boxY + (boxH * i) / 6;
    ctx.beginPath();
    ctx.moveTo(gx, boxY);
    ctx.lineTo(gx, boxY + boxH);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(boxX, gy);
    ctx.lineTo(boxX + boxW, gy);
    ctx.stroke();
  }

  // Country polygon fill with subtle gradient & bright glowing border
  const polyGrad = ctx.createLinearGradient(boxX, boxY, boxX + boxW, boxY + boxH);
  polyGrad.addColorStop(0, dark ? 'rgba(56,189,248,0.42)' : 'rgba(14,165,233,0.32)');
  polyGrad.addColorStop(1, dark ? 'rgba(16,185,129,0.28)' : 'rgba(16,185,129,0.20)');

  ctx.fillStyle = polyGrad;
  ctx.strokeStyle = dark ? '#38bdf8' : '#0284c7';
  ctx.lineWidth = 2.2;
  ctx.lineJoin = 'round';
  for (const ring of rings) {
    ctx.beginPath();
    ring.forEach((pt, idx) => {
      const [px, py] = project(pt);
      if (idx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Capital/center beacon dot
  const [cx, cy] = project([country.latlng[1], country.latlng[0]]);
  ctx.beginPath();
  ctx.arc(cx, cy, 10, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(251,191,36,0.28)';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
  ctx.fillStyle = '#fbbf24';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#0f172a';
  ctx.stroke();

  ctx.restore();
}

function buildCountrySilhouetteSvg(country: CountryProfile, w = 280, h = 190): string {
  const rings = findCountryRings(country);
  if (rings.length === 0) return '';
  const {minLon, maxLon, minLat, maxLat} = computeRingsBbox(rings);
  const pad = 14;
  const spanLon = Math.max(0.5, maxLon - minLon);
  const spanLat = Math.max(0.5, maxLat - minLat);
  const cosLat = Math.max(0.25, Math.cos((((minLat + maxLat) / 2) * Math.PI) / 180));
  const scaledW = spanLon * cosLat;
  const scale = Math.min((w - pad * 2) / scaledW, (h - pad * 2) / spanLat);
  const ox = (w - scaledW * scale) / 2;
  const oy = (h - spanLat * scale) / 2;

  const project = ([lon, lat]: [number, number]): [number, number] => [
    ox + (lon - minLon) * cosLat * scale,
    oy + (maxLat - lat) * scale,
  ];

  const paths = rings
    .map((r) => {
      const d = r
        .map((pt, i) => {
          const [x, y] = project(pt);
          return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
        })
        .join(' ');
      return `<path d="${d} Z" fill="rgba(14,165,233,0.18)" stroke="#0284c7" stroke-width="1.8" stroke-linejoin="round" />`;
    })
    .join('');

  const [px, py] = project([country.latlng[1], country.latlng[0]]);
  return `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" xmlns="http://www.w3.org/2000/svg" style="display:block;width:100%;height:auto;border-radius:10px;background:#f8fafc;border:1px solid #cbd5e1;">
    ${paths}
    <circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="7" fill="rgba(245,158,11,0.28)"/>
    <circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="3.5" fill="#f59e0b" stroke="#0f172a" stroke-width="1"/>
  </svg>`;
}

function buildMiniChartSvg(
  title: string,
  history: Array<{year: string; value: number}>,
  color: string,
  suffix: string,
): string {
  if (history.length < 2) return '';
  const W = 280;
  const H = 110;
  const padL = 10;
  const padR = 10;
  const padT = 22;
  const padB = 22;
  const vals = history.map((p) => p.value);
  const min = Math.min(...vals);
  const max = Math.max(...vals);
  const range = Math.max(0.1, max - min);
  const pts = history.map((p, i) => {
    const x = padL + (i / (history.length - 1)) * (W - padL - padR);
    const y = padT + (1 - (p.value - min) / range) * (H - padT - padB);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  const last = history[history.length - 1];
  const first = history[0];
  return `<div style="border:1px solid #e2e8f0;border-radius:10px;padding:10px;background:#ffffff;">
    <div style="display:flex;justify-content:space-between;font-size:11px;color:#334155;font-weight:600;margin-bottom:4px;">
      <span>${title}</span>
      <span dir="ltr" style="color:${color};font-family:monospace;">${last.value.toFixed(1)}${suffix} (${last.year})</span>
    </div>
    <svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block;">
      <polyline fill="none" stroke="${color}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round" points="${pts.join(' ')}"/>
      <text x="${padL}" y="${H - 4}" font-size="10" fill="#64748b" font-family="monospace">${first.year}</text>
      <text x="${W - padR}" y="${H - 4}" font-size="10" fill="#64748b" font-family="monospace" text-anchor="end">${last.year}</text>
    </svg>
  </div>`;
}

export function exportCountryCsv(payload: CountryExportPayload): void {
  const {country, language, capitalLabel, population, areaKm2, weather, indicators} = payload;
  const isRtl = language === 'ar';
  const rows: Array<[string, string | number]> = [
    [isRtl ? 'الدولة' : 'Country', isRtl ? country.nameArabic : country.nameCommon],
    [isRtl ? 'الاسم الرسمي' : 'Official Name', country.nameOfficial],
    [isRtl ? 'الرموز' : 'ISO Codes', `${country.cca2} / ${country.cca3} / ${country.ccn3}`],
    [isRtl ? 'العاصمة' : 'Capital', capitalLabel],
    [isRtl ? 'القارة / المنطقة' : 'Region', `${country.region} ${country.subregion}`.trim()],
    [isRtl ? 'السكان' : 'Population', population ?? ''],
    [isRtl ? 'المساحة (كم²)' : 'Area (km2)', areaKm2 ?? ''],
    [isRtl ? 'العملة' : 'Currency', country.currencies.map((c) => `${c.name} (${c.code})`).join('; ')],
    [isRtl ? 'اللغات' : 'Languages', country.languages.join('; ')],
    [isRtl ? 'النطاق الزمني' : 'Timezone', country.timezones.join('; ')],
    [isRtl ? 'مفتاح الاتصال' : 'Calling Code', country.callingCodes.join('; ')],
    [isRtl ? 'الإحداثيات' : 'Coordinates', `${country.latlng[0]}, ${country.latlng[1]}`],
  ];

  if (weather) {
    rows.push([isRtl ? 'درجة الحرارة (°C)' : 'Temperature (C)', weather.temperatureC]);
    rows.push([isRtl ? 'الرطوبة (%)' : 'Humidity (%)', weather.humidityPct]);
    rows.push([isRtl ? 'الرياح (كم/س)' : 'Wind (km/h)', weather.windSpeedKmh]);
    rows.push([isRtl ? 'مؤشر جودة الهواء' : 'US AQI', weather.usAqi ?? '']);
  }

  for (const m of indicators) {
    rows.push([`${m.labelKey} (${m.year ?? 'latest'})`, m.value ?? '']);
    if (m.history && m.history.length > 0) {
      rows.push([
        `${m.labelKey} history`,
        m.history.map((pt) => `${pt.year}:${pt.value.toFixed(2)}`).join(' | '),
      ]);
    }
  }

  const header = isRtl ? 'البند,القيمة' : 'Field,Value';
  const csvBody = [header, ...rows.map(([k, v]) => `${escapeCsvCell(k)},${escapeCsvCell(v)}`)].join(
    '\r\n',
  );
  const blob = new Blob([`\uFEFF${csvBody}`], {type: 'text/csv;charset=utf-8;'});
  triggerBlobDownload(blob, `saqr-${country.cca2.toLowerCase()}-summary.csv`);
}

function drawCanvasSparklineCard(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  title: string,
  history: Array<{year: string; value: number}>,
  color: string,
  suffix: string,
  isRtl: boolean,
  cardBg: string,
  cardBorder: string,
  fg: string,
  muted: string,
) {
  roundRect(ctx, x, y, w, h, 16);
  ctx.fillStyle = cardBg;
  ctx.fill();
  ctx.strokeStyle = cardBorder;
  ctx.lineWidth = 1;
  ctx.stroke();

  const textX = isRtl ? x + w - 20 : x + 20;
  ctx.fillStyle = fg;
  ctx.font = '600 18px "IBM Plex Sans Arabic", "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = isRtl ? 'right' : 'left';
  ctx.fillText(title, textX, y + 32);

  if (history.length >= 2) {
    const vals = history.map((p) => p.value);
    const min = Math.min(...vals);
    const max = Math.max(...vals);
    const range = Math.max(0.5, max - min);
    const px = x + 20;
    const py = y + 52;
    const pw = w - 40;
    const ph = h - 92;

    // Area fill under curve
    ctx.beginPath();
    history.forEach((pt, idx) => {
      const gx = px + (idx / (history.length - 1)) * pw;
      const gy = py + ph - ((pt.value - min) / range) * ph;
      if (idx === 0) ctx.moveTo(gx, gy);
      else ctx.lineTo(gx, gy);
    });
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.lineTo(px + pw, py + ph);
    ctx.lineTo(px, py + ph);
    ctx.closePath();
    const grad = ctx.createLinearGradient(0, py, 0, py + ph);
    grad.addColorStop(0, `${color}40`);
    grad.addColorStop(1, `${color}00`);
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.fillStyle = muted;
    ctx.font = '500 13px "IBM Plex Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillText(history[0].year, px, y + h - 14);
    ctx.textAlign = 'right';
    ctx.fillStyle = color;
    const last = history[history.length - 1];
    ctx.fillText(`${last.value.toFixed(1)}${suffix} (${last.year})`, px + pw, y + h - 14);
    ctx.textAlign = isRtl ? 'right' : 'left';
  } else {
    ctx.fillStyle = muted;
    ctx.font = '400 15px "IBM Plex Sans Arabic", "Public Sans", sans-serif';
    ctx.fillText(isRtl ? 'لا تتوفر بيانات تاريخية كافية' : 'No history available', textX, y + h / 2 + 12);
  }
}

export async function exportCountryPng(payload: CountryExportPayload): Promise<void> {
  const {
    country,
    language,
    capitalLabel,
    population,
    areaKm2,
    weather,
    indicators,
    summaryText,
    localClock,
    headOfState,
    governmentForm,
    drivingSide,
    theme = 'dark',
  } = payload;
  const isRtl = language === 'ar';
  const dark = theme === 'dark';

  const W = 1400;
  const H = 920;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Background gradient
  const bg = ctx.createLinearGradient(0, 0, W, H);
  if (dark) {
    bg.addColorStop(0, '#090d14');
    bg.addColorStop(0.5, '#0f172a');
    bg.addColorStop(1, '#111827');
  } else {
    bg.addColorStop(0, '#f8fafc');
    bg.addColorStop(1, '#e6eef8');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Accent radial glows
  const glow = ctx.createRadialGradient(isRtl ? W - 220 : 220, 120, 10, isRtl ? W - 220 : 220, 120, 500);
  glow.addColorStop(0, dark ? 'rgba(56,189,248,0.18)' : 'rgba(14,165,233,0.12)');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  const fg = dark ? '#f1f5f9' : '#0f172a';
  const muted = dark ? '#94a3b8' : '#475569';
  const cardBg = dark ? 'rgba(255,255,255,0.045)' : 'rgba(255,255,255,0.92)';
  const cardBorder = dark ? 'rgba(255,255,255,0.10)' : 'rgba(15,23,42,0.10)';

  ctx.direction = isRtl ? 'rtl' : 'ltr';
  ctx.textAlign = isRtl ? 'right' : 'left';

  // Outer card frame
  roundRect(ctx, 28, 28, W - 56, H - 56, 26);
  ctx.strokeStyle = cardBorder;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Header: Flag + Title
  const flagImg = country.flagPng ? await loadCorsImage(country.flagPng) : null;
  const flagW = 156;
  const flagH = 104;
  const flagX = isRtl ? W - 64 - flagW : 64;
  if (flagImg) {
    ctx.save();
    roundRect(ctx, flagX, 60, flagW, flagH, 12);
    ctx.clip();
    ctx.drawImage(flagImg, flagX, 60, flagW, flagH);
    ctx.restore();
    roundRect(ctx, flagX, 60, flagW, flagH, 12);
    ctx.strokeStyle = cardBorder;
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  const titleX = isRtl ? W - 64 - flagW - 28 : 64 + flagW + 28;
  ctx.fillStyle = fg;
  ctx.font = 'bold 48px "IBM Plex Sans Arabic", "Plus Jakarta Sans", sans-serif';
  ctx.fillText(isRtl ? country.nameArabic : country.nameCommon, titleX, 108);

  ctx.fillStyle = muted;
  ctx.font = '500 22px "IBM Plex Sans Arabic", "Public Sans", sans-serif';
  const subParts = [
    isRtl ? country.nameCommon : country.nameOfficial,
    capitalLabel !== '—' ? capitalLabel : '',
    localClock ?? '',
    `${country.cca2} / ${country.cca3}`,
  ].filter(Boolean);
  ctx.fillText(subParts.join(' · '), titleX, 148, 800);

  // Badge on opposite corner
  ctx.textAlign = isRtl ? 'left' : 'right';
  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 18px "IBM Plex Mono", monospace';
  ctx.fillText('SAQR OBSERVATORY', isRtl ? 64 : W - 64, 96);
  ctx.fillStyle = muted;
  ctx.font = '500 15px "IBM Plex Sans Arabic", sans-serif';
  ctx.fillText(isRtl ? 'بطاقة تعريفية شاملة بالدولة' : 'Comprehensive Country Profile Card', isRtl ? 64 : W - 64, 124);
  ctx.textAlign = isRtl ? 'right' : 'left';

  // Middle Row: Country Map Silhouette (right/left) + 6 KPIs + Profile Facts
  const midY = 194;
  const mapW = 360;
  const mapH = 310;
  const mapX = isRtl ? 64 : W - 64 - mapW;
  const infoX = isRtl ? 64 + mapW + 24 : 64;
  const infoW = W - 128 - mapW - 24;

  // Map silhouette card
  roundRect(ctx, mapX, midY, mapW, mapH, 18);
  ctx.fillStyle = cardBg;
  ctx.fill();
  ctx.strokeStyle = cardBorder;
  ctx.stroke();
  drawCountrySilhouetteCanvas(ctx, country, mapX + 6, midY + 6, mapW - 12, mapH - 38, dark);
  ctx.fillStyle = muted;
  ctx.font = '500 13px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(
    `${country.latlng[0].toFixed(2)}° , ${country.latlng[1].toFixed(2)}°`,
    mapX + mapW / 2,
    midY + mapH - 14,
  );
  ctx.textAlign = isRtl ? 'right' : 'left';

  // 6 KPI tiles (3×2 grid)
  const gdpMetric = indicators.find((m) => m.labelKey === 'gdp');
  const gdpCapMetric = indicators.find((m) => m.labelKey === 'gdpPerCapita');
  const lifeMetric = indicators.find((m) => m.labelKey === 'lifeExpectancy');
  const growthMetric = indicators.find((m) => m.labelKey === 'gdpGrowth');
  const inflMetric = indicators.find((m) => m.labelKey === 'inflation');
  const density =
    population && areaKm2 && areaKm2 > 0 ? `${(population / areaKm2).toFixed(1)}/km²` : '—';

  const kpis = [
    {label: isRtl ? 'السكان' : 'Population', value: population ? formatCompactNumber(population) : '—', color: '#38bdf8'},
    {label: isRtl ? 'المساحة' : 'Area', value: areaKm2 ? `${formatNumber(Math.round(areaKm2))} km²` : '—', color: '#10b981'},
    {label: isRtl ? 'الكثافة' : 'Density', value: density, color: '#a78bfa'},
    {label: isRtl ? 'الناتج المحلي' : 'GDP', value: gdpMetric?.value ? `$${formatCompactNumber(gdpMetric.value)}` : '—', color: '#f59e0b'},
    {label: isRtl ? 'نصيب الفرد' : 'GDP / Capita', value: gdpCapMetric?.value ? `$${formatCompactNumber(gdpCapMetric.value)}` : '—', color: '#06b6d4'},
    {label: isRtl ? 'الطقس / AQI' : 'Weather / AQI', value: weather ? `${weather.temperatureC.toFixed(1)}°C${weather.usAqi ? ` · ${Math.round(weather.usAqi)}` : ''}` : '—', color: '#fb7185'},
  ];

  const gap = 14;
  const tileW = (infoW - gap * 2) / 3;
  const tileH = 88;
  kpis.forEach((k, i) => {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const drawCol = isRtl ? 2 - col : col;
    const tx = infoX + drawCol * (tileW + gap);
    const ty = midY + row * (tileH + gap);

    roundRect(ctx, tx, ty, tileW, tileH, 14);
    ctx.fillStyle = cardBg;
    ctx.fill();
    ctx.strokeStyle = cardBorder;
    ctx.stroke();

    const textX = isRtl ? tx + tileW - 18 : tx + 18;
    ctx.fillStyle = muted;
    ctx.font = '500 15px "IBM Plex Sans Arabic", "Public Sans", sans-serif';
    ctx.fillText(k.label, textX, ty + 30);

    ctx.fillStyle = k.color;
    ctx.font = 'bold 26px "IBM Plex Mono", monospace';
    ctx.fillText(k.value, textX, ty + 66, tileW - 36);
  });

  // Compact profile strip beneath KPIs
  const stripY = midY + (tileH + gap) * 2;
  const stripH = mapH - (tileH + gap) * 2;
  roundRect(ctx, infoX, stripY, infoW, stripH, 14);
  ctx.fillStyle = cardBg;
  ctx.fill();
  ctx.strokeStyle = cardBorder;
  ctx.stroke();

  const sx = isRtl ? infoX + infoW - 20 : infoX + 20;
  ctx.fillStyle = muted;
  ctx.font = '500 16px "IBM Plex Sans Arabic", "Public Sans", sans-serif';
  const currencyStr = country.currencies.map((c) => `${c.code} (${c.symbol})`).join(', ') || '—';
  const line1 = `${isRtl ? 'العملة' : 'Currency'}: ${currencyStr}  ·  ${isRtl ? 'اللغات' : 'Languages'}: ${country.languages.slice(0, 3).join(', ') || '—'}  ·  ${isRtl ? 'الاتصال' : 'Call'}: ${country.callingCodes[0] ?? '—'}`;
  const line2 = [
    headOfState ? `${isRtl ? 'الرئيس' : 'Leader'}: ${headOfState}` : '',
    governmentForm ? `${isRtl ? 'الحكم' : 'Gov'}: ${governmentForm}` : '',
    drivingSide ? `${isRtl ? 'القيادة' : 'Drive'}: ${drivingSide}` : '',
    lifeMetric?.value ? `${isRtl ? 'العمر المتوقع' : 'Life Exp'}: ${lifeMetric.value.toFixed(1)}` : '',
  ]
    .filter(Boolean)
    .join('  ·  ');
  ctx.fillText(line1, sx, stripY + 38, infoW - 40);
  if (line2) {
    ctx.fillStyle = fg;
    ctx.fillText(line2, sx, stripY + 74, infoW - 40);
  }

  // Bottom Row: 2 Embedded 10-Year Trend Charts + Summary Box
  const botY = midY + mapH + 22;
  const botH = 264;
  const chartW = Math.round((W - 128 - 40) / 3);

  const c1X = isRtl ? W - 64 - chartW : 64;
  const c2X = isRtl ? W - 64 - chartW * 2 - 20 : 64 + chartW + 20;
  const c3X = isRtl ? 64 : 64 + chartW * 2 + 40;

  drawCanvasSparklineCard(
    ctx,
    c1X,
    botY,
    chartW,
    botH,
    isRtl ? 'نمو الناتج المحلي (آخر 10 سنوات)' : 'GDP Growth (10-Year %)',
    growthMetric?.history ?? [],
    '#10b981',
    '%',
    isRtl,
    cardBg,
    cardBorder,
    fg,
    muted,
  );

  drawCanvasSparklineCard(
    ctx,
    c2X,
    botY,
    chartW,
    botH,
    isRtl ? 'معدل التضخم (آخر 10 سنوات)' : 'Inflation Rate (10-Year %)',
    inflMetric?.history ?? [],
    '#f59e0b',
    '%',
    isRtl,
    cardBg,
    cardBorder,
    fg,
    muted,
  );

  // Brief Summary card
  roundRect(ctx, c3X, botY, chartW, botH, 16);
  ctx.fillStyle = cardBg;
  ctx.fill();
  ctx.strokeStyle = cardBorder;
  ctx.stroke();

  const sumX = isRtl ? c3X + chartW - 20 : c3X + 20;
  ctx.fillStyle = fg;
  ctx.font = '600 18px "IBM Plex Sans Arabic", "Plus Jakarta Sans", sans-serif';
  ctx.fillText(isRtl ? 'نبذة عن الدولة' : 'About the Country', sumX, botY + 34);

  ctx.fillStyle = muted;
  ctx.font = '400 15px "IBM Plex Sans Arabic", "Public Sans", sans-serif';
  const words = (summaryText || (isRtl ? `${country.nameArabic} دولة تقع في ${country.region}` : `${country.nameCommon} is located in ${country.region}.`))
    .slice(0, 260)
    .split(' ');
  let line = '';
  let ly = botY + 68;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > chartW - 40 && line) {
      ctx.fillText(line, sumX, ly);
      line = word;
      ly += 25;
      if (ly > botY + botH - 22) break;
    } else {
      line = test;
    }
  }
  if (line && ly <= botY + botH - 22) ctx.fillText(line, sumX, ly);

  // Footer
  ctx.fillStyle = muted;
  ctx.font = '500 15px "IBM Plex Sans Arabic", "Public Sans", sans-serif';
  ctx.textAlign = isRtl ? 'right' : 'left';
  ctx.fillText(
    isRtl
      ? `SAQR صقر — مرصد البيانات العالمية المفتوحة · ${new Date().toLocaleDateString('ar-EG')} · المصادر: REST Countries · World Bank · Wikidata · Open-Meteo`
      : `SAQR صقر — Open Global Observatory · ${new Date().toLocaleDateString('en-US')} · Sources: REST Countries · World Bank · Wikidata · Open-Meteo`,
    isRtl ? W - 64 : 64,
    H - 54,
  );

  canvas.toBlob((blob) => {
    if (blob) triggerBlobDownload(blob, `saqr-${country.cca2.toLowerCase()}-profile.png`);
  }, 'image/png');
}

export function exportCountryPdf(payload: CountryExportPayload): void {
  const {
    country,
    language,
    capitalLabel,
    population,
    areaKm2,
    weather,
    indicators,
    summaryText,
    headOfState,
    governmentForm,
    drivingSide,
    inceptionDate,
  } = payload;
  const isRtl = language === 'ar';
  const dir = isRtl ? 'rtl' : 'ltr';
  const safe = (s: string | number | null | undefined) =>
    String(s ?? '—').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  const mapSvg = buildCountrySilhouetteSvg(country, 300, 190);
  const growth = indicators.find((m) => m.labelKey === 'gdpGrowth');
  const inflation = indicators.find((m) => m.labelKey === 'inflation');
  const chartsHtml = [
    growth?.history && growth.history.length >= 2
      ? buildMiniChartSvg(isRtl ? 'نمو الناتج المحلي (%)' : 'GDP Growth (%)', growth.history, '#10b981', '%')
      : '',
    inflation?.history && inflation.history.length >= 2
      ? buildMiniChartSvg(isRtl ? 'معدل التضخم (%)' : 'Inflation (%)', inflation.history, '#f59e0b', '%')
      : '',
  ]
    .filter(Boolean)
    .join('');

  const indicatorRows = indicators
    .filter((m) => m.value !== null)
    .map(
      (m) => `<tr><td>${safe(m.labelKey)}</td><td dir="ltr">${safe(
        m.unit === 'usd'
          ? `$${formatCompactNumber(m.value ?? 0)}`
          : m.unit === 'percent'
            ? `${(m.value ?? 0).toFixed(1)}%`
            : `${(m.value ?? 0).toFixed(1)} yrs`,
      )}</td><td dir="ltr">${safe(m.year)}</td></tr>`,
    )
    .join('');

  const html = `<!doctype html>
<html lang="${language}" dir="${dir}">
<head>
<meta charset="utf-8" />
<title>SAQR - ${safe(isRtl ? country.nameArabic : country.nameCommon)}</title>
<style>
  @page { size: A4; margin: 14mm; }
  body { font-family: "IBM Plex Sans Arabic", system-ui, sans-serif; color: #0f172a; margin: 0; line-height: 1.5; background: #fff; }
  .head { display: flex; align-items: center; justify-content: space-between; border-bottom: 2px solid #0284c7; padding-bottom: 14px; margin-bottom: 18px; }
  .brand { display: flex; align-items: center; gap: 14px; }
  .brand img { width: 92px; height: 60px; object-fit: cover; border-radius: 6px; border: 1px solid #cbd5e1; }
  h1 { margin: 0; font-size: 26px; }
  h2 { font-size: 14px; margin: 18px 0 8px; color: #0284c7; border-bottom: 1px solid #e2e8f0; padding-bottom: 4px; }
  .sub { margin: 3px 0 0; color: #475569; font-size: 12px; }
  .hero { display: grid; grid-template-columns: 1.4fr 1fr; gap: 16px; margin-bottom: 16px; align-items: stretch; }
  .kpis { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; }
  .kpi { border: 1px solid #e2e8f0; background: #f8fafc; border-radius: 8px; padding: 10px 12px; }
  .kpi label { display: block; font-size: 10.5px; color: #64748b; }
  .kpi strong { font-size: 16px; font-family: monospace; color: #0f172a; }
  .facts { display: grid; grid-template-columns: repeat(2, 1fr); gap: 6px 18px; font-size: 12px; margin-top: 8px; }
  .facts div { border-bottom: 1px dashed #e2e8f0; padding: 4px 0; display: flex; justify-content: space-between; gap: 8px; }
  .facts span { color: #64748b; }
  .charts { display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px; margin: 12px 0; }
  table { width: 100%; border-collapse: collapse; font-size: 12px; }
  th, td { border-bottom: 1px solid #e2e8f0; padding: 6px; text-align: ${isRtl ? 'right' : 'left'}; }
  th { background: #f8fafc; font-weight: 600; }
  .foot { margin-top: 22px; border-top: 1px solid #cbd5e1; padding-top: 8px; font-size: 10px; color: #64748b; display: flex; justify-content: space-between; }
</style>
</head>
<body>
  <div class="head">
    <div class="brand">
      ${country.flagPng ? `<img src="${safe(country.flagPng)}" alt="" />` : ''}
      <div>
        <h1>${safe(isRtl ? country.nameArabic : country.nameCommon)}</h1>
        <p class="sub">${safe(country.nameOfficial)} · ${safe(capitalLabel)} · ${safe(country.cca2)} / ${safe(country.cca3)}</p>
      </div>
    </div>
    <div style="text-align:${isRtl ? 'left' : 'right'};font-size:11px;color:#64748b;">
      <strong style="color:#0284c7;">SAQR صقر</strong><br/>${new Date().toISOString().slice(0, 10)}
    </div>
  </div>
  <div class="hero">
    <div class="kpis">
      <div class="kpi"><label>${isRtl ? 'عدد السكان' : 'Population'}</label><strong dir="ltr">${safe(population ? formatCompactNumber(population) : '—')}</strong></div>
      <div class="kpi"><label>${isRtl ? 'المساحة' : 'Area'}</label><strong dir="ltr">${safe(areaKm2 ? `${formatNumber(Math.round(areaKm2))} km²` : '—')}</strong></div>
      <div class="kpi"><label>${isRtl ? 'الحرارة' : 'Temp'}</label><strong dir="ltr">${safe(weather ? `${weather.temperatureC.toFixed(1)}°C` : '—')}</strong></div>
      <div class="kpi"><label>${isRtl ? 'جودة الهواء AQI' : 'US AQI'}</label><strong dir="ltr">${safe(weather?.usAqi ? Math.round(weather.usAqi) : '—')}</strong></div>
    </div>
    <div>${mapSvg}</div>
  </div>
  ${summaryText ? `<p style="font-size:12.5px;color:#334155;background:#f8fafc;border-radius:8px;padding:10px 12px;border:1px solid #e2e8f0;">${safe(summaryText)}</p>` : ''}
  <h2>${isRtl ? 'البيانات الأساسية والقيادة' : 'Key Facts & Leadership'}</h2>
  <div class="facts">
    <div><span>${isRtl ? 'القارة' : 'Region'}</span><strong>${safe(`${country.region} ${country.subregion}`.trim())}</strong></div>
    <div><span>${isRtl ? 'العملة' : 'Currency'}</span><strong>${safe(country.currencies.map((c) => c.code).join(', ') || '—')}</strong></div>
    <div><span>${isRtl ? 'اللغات' : 'Languages'}</span><strong>${safe(country.languages.slice(0, 3).join(', ') || '—')}</strong></div>
    <div><span>${isRtl ? 'مفتاح الاتصال' : 'Calling Code'}</span><strong dir="ltr">${safe(country.callingCodes[0] ?? '—')}</strong></div>
    ${headOfState ? `<div><span>${isRtl ? 'الرئيس' : 'Head of State'}</span><strong>${safe(headOfState)}</strong></div>` : ''}
    ${governmentForm ? `<div><span>${isRtl ? 'نظام الحكم' : 'Government'}</span><strong>${safe(governmentForm)}</strong></div>` : ''}
    ${drivingSide ? `<div><span>${isRtl ? 'اتجاه السير' : 'Driving Side'}</span><strong>${safe(drivingSide)}</strong></div>` : ''}
    ${inceptionDate ? `<div><span>${isRtl ? 'التأسيس' : 'Inception'}</span><strong dir="ltr">${safe(inceptionDate)}</strong></div>` : ''}
  </div>
  ${chartsHtml ? `<h2>${isRtl ? 'المخططات التاريخية (10 سنوات)' : '10-Year Economic Charts'}</h2><div class="charts">${chartsHtml}</div>` : ''}
  <h2>${isRtl ? 'المؤشرات الاقتصادية والتنموية' : 'Economic & Development Indicators'}</h2>
  <table>
    <thead><tr><th>${isRtl ? 'المؤشر' : 'Indicator'}</th><th>${isRtl ? 'القيمة' : 'Value'}</th><th>${isRtl ? 'السنة' : 'Year'}</th></tr></thead>
    <tbody>${indicatorRows}</tbody>
  </table>
  <div class="foot">
    <span>SAQR صقر — Open Global Observatory</span>
    <span>REST Countries · World Bank · Wikidata · Open-Meteo · Natural Earth</span>
  </div>
</body>
</html>`;

  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  document.body.appendChild(iframe);

  const doc = iframe.contentDocument || iframe.contentWindow?.document;
  if (doc) {
    doc.open();
    doc.write(html);
    doc.close();
    setTimeout(() => {
      try {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
      } finally {
        setTimeout(() => document.body.removeChild(iframe), 2000);
      }
    }, 350);
  }
}

export async function exportPrayerCardPng(payload: PrayerCardExportPayload): Promise<void> {
  const {
    cityName,
    countryName,
    flagPng,
    language,
    methodLabel,
    timezoneLabel,
    dateLabel,
    nextPrayerKey,
    times,
    qiblaDeg,
    qiblaCardinal,
    distanceToMakkahKm,
    theme = 'dark',
  } = payload;
  const isRtl = language === 'ar';
  const dark = theme === 'dark';

  const W = 960;
  const H = 600;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const bg = ctx.createLinearGradient(0, 0, W, H);
  if (dark) {
    bg.addColorStop(0, '#071411');
    bg.addColorStop(1, '#0f172a');
  } else {
    bg.addColorStop(0, '#ecfdf5');
    bg.addColorStop(1, '#f8fafc');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  const fg = dark ? '#f8fafc' : '#0f172a';
  const muted = dark ? '#94a3b8' : '#475569';
  const accent = '#10b981';
  const gold = '#f59e0b';
  const cardBg = dark ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.92)';
  const cardBorder = dark ? 'rgba(16,185,129,0.28)' : 'rgba(16,185,129,0.35)';

  roundRect(ctx, 24, 24, W - 48, H - 48, 24);
  ctx.strokeStyle = cardBorder;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.direction = isRtl ? 'rtl' : 'ltr';
  ctx.textAlign = isRtl ? 'right' : 'left';

  const flagImg = flagPng ? await loadCorsImage(flagPng) : null;
  if (flagImg) {
    const fx = isRtl ? W - 56 - 78 : 56;
    ctx.save();
    roundRect(ctx, fx, 56, 78, 52, 8);
    ctx.clip();
    ctx.drawImage(flagImg, fx, 56, 78, 52);
    ctx.restore();
  }

  const tx = isRtl ? W - 56 - (flagImg ? 96 : 0) : 56 + (flagImg ? 96 : 0);
  ctx.fillStyle = fg;
  ctx.font = 'bold 34px "IBM Plex Sans Arabic", "Plus Jakarta Sans", sans-serif';
  ctx.fillText(isRtl ? `أوقات الصلاة — ${cityName}` : `Prayer Times — ${cityName}`, tx, 86);
  ctx.fillStyle = muted;
  ctx.font = '500 18px "IBM Plex Sans Arabic", sans-serif';
  ctx.fillText(`${countryName} · ${dateLabel}`, tx, 114);

  const labels = isRtl
    ? {fajr: 'الفجر', sunrise: 'الشروق', dhuhr: 'الظهر', asr: 'العصر', maghrib: 'المغرب', isha: 'العشاء'}
    : {fajr: 'Fajr', sunrise: 'Sunrise', dhuhr: 'Dhuhr', asr: 'Asr', maghrib: 'Maghrib', isha: 'Isha'};

  const keys: Array<keyof typeof labels> = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];
  const gridX = 56;
  const gridW = W - 112 - 220;
  const gridStartX = isRtl ? W - 56 - gridW : gridX;
  const tileW = (gridW - 24) / 3;
  const tileH = 128;

  keys.forEach((key, idx) => {
    const col = idx % 3;
    const row = Math.floor(idx / 3);
    const drawCol = isRtl ? 2 - col : col;
    const x = gridStartX + drawCol * (tileW + 12);
    const y = 166 + row * (tileH + 14);
    const isNext = key === nextPrayerKey;

    roundRect(ctx, x, y, tileW, tileH, 16);
    ctx.fillStyle = isNext ? (dark ? 'rgba(16,185,129,0.22)' : 'rgba(16,185,129,0.16)') : cardBg;
    ctx.fill();
    ctx.strokeStyle = isNext ? accent : cardBorder;
    ctx.lineWidth = isNext ? 2 : 1;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = isNext ? accent : muted;
    ctx.font = '600 18px "IBM Plex Sans Arabic", sans-serif';
    ctx.fillText(labels[key], x + tileW / 2, y + 48);

    ctx.fillStyle = fg;
    ctx.font = 'bold 26px "IBM Plex Mono", monospace';
    ctx.fillText(times[key], x + tileW / 2, y + 92);
  });

  // Qibla Compass dial panel
  const qx = isRtl ? 56 : W - 56 - 200;
  const qy = 166;
  roundRect(ctx, qx, qy, 200, 270, 18);
  ctx.fillStyle = cardBg;
  ctx.fill();
  ctx.strokeStyle = 'rgba(245,158,11,0.35)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  const dialX = qx + 100;
  const dialY = qy + 92;
  ctx.beginPath();
  ctx.arc(dialX, dialY, 54, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(245,158,11,0.45)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.save();
  ctx.translate(dialX, dialY);
  ctx.rotate((qiblaDeg * Math.PI) / 180);
  ctx.beginPath();
  ctx.moveTo(0, -40);
  ctx.lineTo(10, 6);
  ctx.lineTo(0, -2);
  ctx.lineTo(-10, 6);
  ctx.closePath();
  ctx.fillStyle = gold;
  ctx.fill();
  ctx.restore();

  ctx.textAlign = 'center';
  ctx.fillStyle = gold;
  ctx.font = 'bold 17px "IBM Plex Sans Arabic", sans-serif';
  ctx.fillText(isRtl ? 'اتجاه القبلة' : 'Qibla', dialX, qy + 186);
  ctx.fillStyle = fg;
  ctx.font = 'bold 24px "IBM Plex Mono", monospace';
  ctx.fillText(`${qiblaDeg.toFixed(1)}°`, dialX, qy + 218);
  ctx.fillStyle = muted;
  ctx.font = '500 13px "IBM Plex Sans Arabic", sans-serif';
  ctx.fillText(`${qiblaCardinal} · ${distanceToMakkahKm.toLocaleString('en-US')} km`, dialX, qy + 244);

  // Footer
  ctx.textAlign = isRtl ? 'right' : 'left';
  ctx.fillStyle = muted;
  ctx.font = '500 15px "IBM Plex Sans Arabic", sans-serif';
  ctx.fillText(`${methodLabel} · ${timezoneLabel} · SAQR صقر`, isRtl ? W - 56 : 56, H - 56);

  canvas.toBlob((blob) => {
    if (blob) triggerBlobDownload(blob, `saqr-prayer-${cityName.toLowerCase().replace(/\s+/g, '-')}.png`);
  }, 'image/png');
}

export async function exportTimezoneCardPng(payload: TimezoneCardExportPayload): Promise<void> {
  const {
    language,
    homeLabel,
    homeClock,
    homeUtcOffset,
    targetLabel,
    targetClock,
    targetUtcOffset,
    diffLabel,
    syncedPrayers = [],
    theme = 'dark',
  } = payload;
  const isRtl = language === 'ar';
  const dark = theme === 'dark';

  const W = 960;
  const H = syncedPrayers.length > 0 ? 600 : 380;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const bg = ctx.createLinearGradient(0, 0, W, H);
  if (dark) {
    bg.addColorStop(0, '#0b1220');
    bg.addColorStop(1, '#111827');
  } else {
    bg.addColorStop(0, '#eff6ff');
    bg.addColorStop(1, '#f8fafc');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  const fg = dark ? '#f8fafc' : '#0f172a';
  const muted = dark ? '#94a3b8' : '#475569';
  const sky = '#38bdf8';
  const cardBg = dark ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.94)';
  const cardBorder = dark ? 'rgba(56,189,248,0.28)' : 'rgba(14,165,233,0.32)';

  roundRect(ctx, 24, 24, W - 48, H - 48, 24);
  ctx.strokeStyle = cardBorder;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.direction = isRtl ? 'rtl' : 'ltr';
  ctx.textAlign = isRtl ? 'right' : 'left';
  ctx.fillStyle = fg;
  ctx.font = 'bold 28px "IBM Plex Sans Arabic", sans-serif';
  ctx.fillText(isRtl ? 'مقارنة فرق التوقيت' : 'Timezone Comparison', isRtl ? W - 56 : 56, 78);

  ctx.textAlign = isRtl ? 'left' : 'right';
  ctx.fillStyle = sky;
  ctx.font = 'bold 22px "IBM Plex Mono", monospace';
  ctx.fillText(diffLabel, isRtl ? 56 : W - 56, 78);

  const boxW = (W - 112 - 24) / 2;
  const boxes = [
    {x: isRtl ? W - 56 - boxW : 56, label: homeLabel, clock: homeClock, utc: homeUtcOffset, accent: false},
    {x: isRtl ? 56 : 56 + boxW + 24, label: targetLabel, clock: targetClock, utc: targetUtcOffset, accent: true},
  ];
  for (const b of boxes) {
    roundRect(ctx, b.x, 114, boxW, 148, 18);
    ctx.fillStyle = b.accent ? (dark ? 'rgba(56,189,248,0.14)' : 'rgba(14,165,233,0.10)') : cardBg;
    ctx.fill();
    ctx.strokeStyle = b.accent ? sky : cardBorder;
    ctx.lineWidth = b.accent ? 2 : 1;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = b.accent ? sky : muted;
    ctx.font = '600 18px "IBM Plex Sans Arabic", sans-serif';
    ctx.fillText(b.label, b.x + boxW / 2, 154);

    ctx.fillStyle = fg;
    ctx.font = 'bold 42px "IBM Plex Mono", monospace';
    ctx.fillText(b.clock, b.x + boxW / 2, 206);

    ctx.fillStyle = muted;
    ctx.font = '500 15px "IBM Plex Mono", monospace';
    ctx.fillText(b.utc, b.x + boxW / 2, 238);
  }

  if (syncedPrayers.length > 0) {
    roundRect(ctx, 56, 286, W - 112, 234, 16);
    ctx.fillStyle = cardBg;
    ctx.fill();
    ctx.strokeStyle = cardBorder;
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.textAlign = isRtl ? 'right' : 'left';
    ctx.fillStyle = fg;
    ctx.font = '600 18px "IBM Plex Sans Arabic", sans-serif';
    ctx.fillText(isRtl ? 'أوقات الصلاة المتزامنة بالتوقيتين' : 'Synchronized Prayer Times', isRtl ? W - 80 : 80, 322);

    syncedPrayers.forEach((row, i) => {
      const ry = 362 + i * 32;
      ctx.textAlign = isRtl ? 'right' : 'left';
      ctx.fillStyle = fg;
      ctx.font = '600 16px "IBM Plex Sans Arabic", sans-serif';
      ctx.fillText(row.label, isRtl ? W - 84 : 84, ry);

      ctx.textAlign = 'center';
      ctx.fillStyle = sky;
      ctx.font = 'bold 16px "IBM Plex Mono", monospace';
      ctx.fillText(row.targetTime, W / 2, ry);

      ctx.textAlign = isRtl ? 'left' : 'right';
      ctx.fillStyle = muted;
      ctx.font = '500 16px "IBM Plex Mono", monospace';
      ctx.fillText(row.homeTime, isRtl ? 84 : W - 84, ry);
    });
  }

  ctx.textAlign = 'center';
  ctx.fillStyle = muted;
  ctx.font = '500 14px "IBM Plex Sans Arabic", sans-serif';
  ctx.fillText(`SAQR صقر — ${new Date().toLocaleDateString(isRtl ? 'ar-EG' : 'en-US')}`, W / 2, H - 46);

  canvas.toBlob((blob) => {
    if (blob) triggerBlobDownload(blob, 'saqr-timezone-comparison.png');
  }, 'image/png');
}

function lonLatToTileXY(lon: number, lat: number, z: number): {x: number; y: number} {
  const n = Math.pow(2, z);
  const clampedLat = Math.max(-85, Math.min(85, lat));
  const latRad = (clampedLat * Math.PI) / 180;
  return {
    x: ((lon + 180) / 360) * n,
    y: ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n,
  };
}

/**
 * Exports a shareable 1200×720 side-by-side / split-screen NASA GIBS satellite comparison PNG
 * showing Before vs After dates centered on the selected country (or map center) with border overlay.
 */
export async function exportGibsSwipeCardPng(payload: GibsSwipeCardExportPayload): Promise<void> {
  const {
    language,
    mode,
    beforeDate,
    afterDate,
    beforeLabel,
    afterLabel,
    country,
    centerLat,
    centerLon,
    zoom,
    theme = 'dark',
  } = payload;
  const isRtl = language === 'ar';
  const dark = theme === 'dark';
  const spec = GIBS_LAYER_SPECS[mode];

  const W = 1200;
  const H = 720;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.fillStyle = dark ? '#090d14' : '#f1f5f9';
  ctx.fillRect(0, 0, W, H);

  // Pick a crisp zoom level within GIBS maxzoom covering the region well
  const tileZ = Math.max(2, Math.min(spec.maxzoom, Math.round(zoom)));
  const cTile = lonLatToTileXY(centerLon, centerLat, tileZ);
  const n = Math.pow(2, tileZ);

  // Each side panel draws 548×500 pixels centered on cTile
  const panelW = 548;
  const panelH = 490;
  const panelY = 126;
  const leftX = 44;
  const rightX = W - 44 - panelW;

  const drawTilePanel = async (dateIso: string, px: number) => {
    ctx.save();
    roundRect(ctx, px, panelY, panelW, panelH, 16);
    ctx.clip();
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(px, panelY, panelW, panelH);

    const tilePx = 256;
    const minTx = Math.floor(cTile.x - panelW / (2 * tilePx));
    const maxTx = Math.floor(cTile.x + panelW / (2 * tilePx));
    const minTy = Math.floor(cTile.y - panelH / (2 * tilePx));
    const maxTy = Math.floor(cTile.y + panelH / (2 * tilePx));

    const tasks: Array<Promise<void>> = [];
    for (let ty = minTy; ty <= maxTy; ty++) {
      if (ty < 0 || ty >= n) continue;
      for (let tx = minTx; tx <= maxTx; tx++) {
        const wrappedX = ((tx % n) + n) % n;
        const url = buildGibsTileUrl(spec, dateIso)
          .replace('{z}', String(tileZ))
          .replace('{y}', String(ty))
          .replace('{x}', String(wrappedX));
        const dx = px + panelW / 2 + (tx - cTile.x) * tilePx;
        const dy = panelY + panelH / 2 + (ty - cTile.y) * tilePx;
        tasks.push(
          loadCorsImage(url).then((img) => {
            if (img) ctx.drawImage(img, dx, dy, tilePx, tilePx);
          }),
        );
      }
    }
    await Promise.all(tasks);

    // Optional country border highlight over satellite image
    if (country) {
      const rings = findCountryRings(country);
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2.4;
      ctx.shadowColor = 'rgba(0,0,0,0.85)';
      ctx.shadowBlur = 4;
      for (const ring of rings) {
        ctx.beginPath();
        ring.forEach(([lon, lat], idx) => {
          const pt = lonLatToTileXY(lon, lat, tileZ);
          const sx = px + panelW / 2 + (pt.x - cTile.x) * tilePx;
          const sy = panelY + panelH / 2 + (pt.y - cTile.y) * tilePx;
          if (idx === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        });
        ctx.closePath();
        ctx.stroke();
      }
      ctx.shadowBlur = 0;
    }

    ctx.restore();
    roundRect(ctx, px, panelY, panelW, panelH, 16);
    ctx.strokeStyle = dark ? 'rgba(255,255,255,0.16)' : 'rgba(15,23,42,0.16)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  };

  await Promise.all([drawTilePanel(beforeDate, leftX), drawTilePanel(afterDate, rightX)]);

  const fg = dark ? '#f8fafc' : '#0f172a';
  const muted = dark ? '#94a3b8' : '#475569';
  ctx.direction = isRtl ? 'rtl' : 'ltr';
  ctx.textAlign = isRtl ? 'right' : 'left';
  ctx.fillStyle = fg;
  ctx.font = 'bold 34px "IBM Plex Sans Arabic", sans-serif';
  const titleSubject = country
    ? isRtl
      ? country.nameArabic
      : country.nameCommon
    : isRtl
      ? 'مقارنة فضائية'
      : 'Satellite Comparison';
  ctx.fillText(
    `${titleSubject} — ${isRtl ? spec.labelAr : spec.labelEn}`,
    isRtl ? W - 44 : 44,
    68,
  );

  ctx.fillStyle = muted;
  ctx.font = '500 18px "IBM Plex Sans Arabic", sans-serif';
  ctx.fillText(
    isRtl
      ? `مقارنة زمنية عبر صور ناسا المفتوحة (NASA GIBS): ${beforeLabel} ← ${afterLabel}`
      : `Temporal comparison via NASA GIBS open imagery: ${beforeLabel} → ${afterLabel}`,
    isRtl ? W - 44 : 44,
    102,
  );

  // Date pills over each panel
  const drawDateTag = (px: number, tag: string, color: string) => {
    roundRect(ctx, px + 16, panelY + 16, 176, 38, 10);
    ctx.fillStyle = 'rgba(15,23,42,0.82)';
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 17px "IBM Plex Sans Arabic", sans-serif';
    ctx.fillText(tag, px + 104, panelY + 41);
  };
  drawDateTag(leftX, beforeLabel, '#f59e0b');
  drawDateTag(rightX, afterLabel, '#10b981');

  // Footer
  ctx.textAlign = 'center';
  ctx.fillStyle = muted;
  ctx.font = '500 15px "IBM Plex Sans Arabic", sans-serif';
  ctx.fillText(
    'SAQR صقر · NASA Earthdata GIBS (MODIS Terra) · Open Global Observatory',
    W / 2,
    H - 42,
  );

  canvas.toBlob((blob) => {
    if (blob) {
      const slug = country ? country.cca2.toLowerCase() : 'region';
      triggerBlobDownload(blob, `saqr-gibs-compare-${slug}-${beforeDate}-${afterDate}.png`);
    }
  }, 'image/png');
}
