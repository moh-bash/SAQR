import {formatCompactNumber, formatNumber} from '@/lib/utils/format';
import type {CountryProfile, CountryWeather, WorldBankMetric} from '@/types/atlas';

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
  prayerSnippet?: Array<{label: string; time: string}>;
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
  // Prepend UTF-8 BOM so Microsoft Excel renders Arabic cleanly
  const blob = new Blob([`\uFEFF${csvBody}`], {type: 'text/csv;charset=utf-8;'});
  triggerBlobDownload(blob, `saqr-${country.cca2.toLowerCase()}-summary.csv`);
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
    theme = 'dark',
  } = payload;
  const isRtl = language === 'ar';
  const dark = theme === 'dark';

  const W = 1200;
  const H = 675;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Background gradient
  const bg = ctx.createLinearGradient(0, 0, W, H);
  if (dark) {
    bg.addColorStop(0, '#0b0f17');
    bg.addColorStop(1, '#141c2b');
  } else {
    bg.addColorStop(0, '#f4f7fb');
    bg.addColorStop(1, '#e8eef7');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle accent glow
  const glow = ctx.createRadialGradient(isRtl ? W - 180 : 180, 120, 10, isRtl ? W - 180 : 180, 120, 420);
  glow.addColorStop(0, dark ? 'rgba(59,130,246,0.20)' : 'rgba(37,99,235,0.12)');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  const fg = dark ? '#f1f5f9' : '#0f172a';
  const muted = dark ? '#94a3b8' : '#475569';
  const cardBg = dark ? 'rgba(255,255,255,0.045)' : 'rgba(255,255,255,0.85)';
  const cardBorder = dark ? 'rgba(255,255,255,0.10)' : 'rgba(15,23,42,0.10)';

  ctx.direction = isRtl ? 'rtl' : 'ltr';
  ctx.textAlign = isRtl ? 'right' : 'left';
  const xStart = isRtl ? W - 64 : 64;

  // Outer card frame
  roundRect(ctx, 32, 32, W - 64, H - 64, 24);
  ctx.strokeStyle = cardBorder;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Flag
  const flagImg = country.flagPng ? await loadCorsImage(country.flagPng) : null;
  const flagW = 144;
  const flagH = 96;
  const flagX = isRtl ? W - 64 - flagW : 64;
  if (flagImg) {
    ctx.save();
    roundRect(ctx, flagX, 64, flagW, flagH, 12);
    ctx.clip();
    ctx.drawImage(flagImg, flagX, 64, flagW, flagH);
    ctx.restore();
    roundRect(ctx, flagX, 64, flagW, flagH, 12);
    ctx.strokeStyle = cardBorder;
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  // Country Name & Subtitle
  const titleX = isRtl ? W - 64 - flagW - 28 : 64 + flagW + 28;
  ctx.fillStyle = fg;
  ctx.font = 'bold 46px "IBM Plex Sans Arabic", "Plus Jakarta Sans", sans-serif';
  ctx.fillText(isRtl ? country.nameArabic : country.nameCommon, titleX, 112);

  ctx.fillStyle = muted;
  ctx.font = '500 22px "IBM Plex Sans Arabic", "Public Sans", sans-serif';
  const subParts = [
    country.nameCommon,
    capitalLabel !== '—' ? capitalLabel : '',
    localClock ?? '',
    `${country.cca2}/${country.cca3}`,
  ].filter(Boolean);
  ctx.fillText(subParts.join(' · '), titleX, 150);

  // KPI Grid (4 tiles)
  const gdpMetric = indicators.find((m) => m.labelKey === 'gdp');
  const growthMetric = indicators.find((m) => m.labelKey === 'gdpGrowth');
  const kpis = [
    {
      label: isRtl ? 'عدد السكان' : 'Population',
      value: population ? formatCompactNumber(population) : '—',
    },
    {
      label: isRtl ? 'المساحة' : 'Area',
      value: areaKm2 ? `${formatNumber(Math.round(areaKm2))} km²` : '—',
    },
    {
      label: isRtl ? 'الناتج المحلي' : 'GDP',
      value: gdpMetric?.value ? `$${formatCompactNumber(gdpMetric.value)}` : '—',
    },
    {
      label: isRtl ? 'الطقس / AQI' : 'Weather / AQI',
      value: weather
        ? `${weather.temperatureC.toFixed(1)}°C${weather.usAqi ? ` · ${Math.round(weather.usAqi)}` : ''}`
        : '—',
    },
  ];

  const tileGap = 20;
  const totalW = W - 128;
  const tileW = (totalW - tileGap * 3) / 4;
  kpis.forEach((k, i) => {
    const idx = isRtl ? 3 - i : i;
    const tx = 64 + idx * (tileW + tileGap);
    roundRect(ctx, tx, 200, tileW, 116, 16);
    ctx.fillStyle = cardBg;
    ctx.fill();
    ctx.strokeStyle = cardBorder;
    ctx.lineWidth = 1;
    ctx.stroke();

    const textX = isRtl ? tx + tileW - 22 : tx + 22;
    ctx.fillStyle = muted;
    ctx.font = '500 18px "IBM Plex Sans Arabic", "Public Sans", sans-serif';
    ctx.fillText(k.label, textX, 240);

    ctx.fillStyle = fg;
    ctx.font = 'bold 30px "IBM Plex Mono", monospace';
    ctx.fillText(k.value, textX, 288);
  });

  // Mini GDP Growth Sparkline Panel (left/right half)
  const panelY = 344;
  const panelH = 212;
  const leftW = Math.round(totalW * 0.56);
  const rightW = totalW - leftW - 24;

  const summaryPanelX = isRtl ? 64 + rightW + 24 : 64;
  const chartPanelX = isRtl ? 64 : 64 + leftW + 24;

  // Summary box
  roundRect(ctx, summaryPanelX, panelY, leftW, panelH, 16);
  ctx.fillStyle = cardBg;
  ctx.fill();
  ctx.strokeStyle = cardBorder;
  ctx.stroke();

  const sx = isRtl ? summaryPanelX + leftW - 24 : summaryPanelX + 24;
  ctx.fillStyle = fg;
  ctx.font = '600 20px "IBM Plex Sans Arabic", "Public Sans", sans-serif';
  ctx.fillText(isRtl ? 'نبذة ومعلومات أساسية' : 'Overview & Key Facts', sx, panelY + 38);

  ctx.fillStyle = muted;
  ctx.font = '400 17px "IBM Plex Sans Arabic", "Public Sans", sans-serif';
  const currencyStr = country.currencies.map((c) => `${c.code} (${c.symbol})`).join(', ') || '—';
  const langStr = country.languages.slice(0, 3).join(', ') || '—';
  const infoLines = [
    `${isRtl ? 'العملة' : 'Currency'}: ${currencyStr}`,
    `${isRtl ? 'اللغات' : 'Languages'}: ${langStr}`,
    `${isRtl ? 'الإقليم' : 'Region'}: ${country.region}${country.subregion ? ` · ${country.subregion}` : ''}`,
    summaryText ? summaryText.slice(0, 92) + (summaryText.length > 92 ? '…' : '') : '',
  ].filter(Boolean);

  infoLines.forEach((line, idx) => {
    ctx.fillText(line, sx, panelY + 76 + idx * 32, leftW - 48);
  });

  // Growth sparkline box
  roundRect(ctx, chartPanelX, panelY, rightW, panelH, 16);
  ctx.fillStyle = cardBg;
  ctx.fill();
  ctx.strokeStyle = cardBorder;
  ctx.stroke();

  const cx = isRtl ? chartPanelX + rightW - 24 : chartPanelX + 24;
  ctx.fillStyle = fg;
  ctx.font = '600 20px "IBM Plex Sans Arabic", "Public Sans", sans-serif';
  ctx.fillText(isRtl ? 'نمو الناتج المحلي (%)' : 'GDP Growth Trend (%)', cx, panelY + 38);

  const hist = growthMetric?.history ?? [];
  if (hist.length >= 2) {
    const vals = hist.map((p) => p.value);
    const min = Math.min(...vals);
    const max = Math.max(...vals);
    const range = Math.max(1, max - min);
    const px = chartPanelX + 24;
    const py = panelY + 62;
    const pw = rightW - 48;
    const ph = 112;

    ctx.beginPath();
    hist.forEach((pt, idx) => {
      const gx = px + (idx / (hist.length - 1)) * pw;
      const gy = py + ph - ((pt.value - min) / range) * ph;
      if (idx === 0) ctx.moveTo(gx, gy);
      else ctx.lineTo(gx, gy);
    });
    ctx.strokeStyle = '#10b981';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = muted;
    ctx.font = '500 14px "IBM Plex Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillText(hist[0].year, px, panelY + panelH - 16);
    ctx.textAlign = 'right';
    ctx.fillText(`${hist[hist.length - 1].year} (${hist[hist.length - 1].value.toFixed(1)}%)`, px + pw, panelY + panelH - 16);
    ctx.textAlign = isRtl ? 'right' : 'left';
  } else {
    ctx.fillStyle = muted;
    ctx.font = '400 16px "IBM Plex Sans Arabic", "Public Sans", sans-serif';
    ctx.fillText(isRtl ? 'لا تتوفر بيانات تاريخية كافية' : 'Insufficient history', cx, panelY + 115);
  }

  // Footer
  ctx.fillStyle = muted;
  ctx.font = '500 16px "IBM Plex Sans Arabic", "Public Sans", sans-serif';
  ctx.fillText(
    isRtl
      ? `SAQR صقر — مرصد البيانات العالمية المفتوحة · ${new Date().toLocaleDateString('ar-EG')}`
      : `SAQR صقر — Open Global Observatory · ${new Date().toLocaleDateString('en-US')}`,
    xStart,
    H - 58,
  );

  canvas.toBlob((blob) => {
    if (blob) triggerBlobDownload(blob, `saqr-${country.cca2.toLowerCase()}-card.png`);
  }, 'image/png');
}

export function exportCountryPdf(payload: CountryExportPayload): void {
  const {country, language, capitalLabel, population, areaKm2, weather, indicators, summaryText} =
    payload;
  const isRtl = language === 'ar';
  const dir = isRtl ? 'rtl' : 'ltr';
  const safe = (s: string | number | null | undefined) =>
    String(s ?? '—').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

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
  body { font-family: "IBM Plex Sans Arabic", system-ui, sans-serif; color: #0f172a; margin: 28px; line-height: 1.5; }
  .head { display: flex; align-items: center; gap: 18px; border-bottom: 2px solid #e2e8f0; padding-bottom: 16px; margin-bottom: 20px; }
  .head img { width: 96px; height: 64px; object-fit: cover; border-radius: 6px; border: 1px solid #cbd5e1; }
  h1 { margin: 0; font-size: 26px; }
  .sub { margin: 4px 0 0; color: #475569; font-size: 13px; }
  .grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 20px; }
  .kpi { border: 1px solid #cbd5e1; border-radius: 8px; padding: 12px; }
  .kpi label { display: block; font-size: 11px; color: #64748b; }
  .kpi strong { font-size: 18px; }
  table { width: 100%; border-collapse: collapse; margin-top: 10px; font-size: 13px; }
  th, td { border-bottom: 1px solid #e2e8f0; padding: 8px 6px; text-align: ${isRtl ? 'right' : 'left'}; }
  .foot { margin-top: 28px; border-top: 1px solid #e2e8f0; padding-top: 10px; font-size: 11px; color: #64748b; }
</style>
</head>
<body>
  <div class="head">
    ${country.flagPng ? `<img src="${safe(country.flagPng)}" alt="" />` : ''}
    <div>
      <h1>${safe(isRtl ? country.nameArabic : country.nameCommon)}</h1>
      <p class="sub">${safe(country.nameOfficial)} · ${safe(capitalLabel)} · ${safe(country.cca2)} / ${safe(country.cca3)}</p>
    </div>
  </div>
  <div class="grid">
    <div class="kpi"><label>${isRtl ? 'السكان' : 'Population'}</label><strong dir="ltr">${safe(population ? formatCompactNumber(population) : '—')}</strong></div>
    <div class="kpi"><label>${isRtl ? 'المساحة' : 'Area'}</label><strong dir="ltr">${safe(areaKm2 ? `${formatNumber(Math.round(areaKm2))} km²` : '—')}</strong></div>
    <div class="kpi"><label>${isRtl ? 'الحرارة' : 'Temp'}</label><strong dir="ltr">${safe(weather ? `${weather.temperatureC.toFixed(1)}°C` : '—')}</strong></div>
    <div class="kpi"><label>${isRtl ? 'جودة الهواء AQI' : 'US AQI'}</label><strong dir="ltr">${safe(weather?.usAqi ? Math.round(weather.usAqi) : '—')}</strong></div>
  </div>
  ${summaryText ? `<p>${safe(summaryText)}</p>` : ''}
  <h2>${isRtl ? 'المؤشرات الاقتصادية والاجتماعية' : 'Economic & Development Indicators'}</h2>
  <table>
    <thead><tr><th>${isRtl ? 'المؤشر' : 'Indicator'}</th><th>${isRtl ? 'القيمة' : 'Value'}</th><th>${isRtl ? 'السنة' : 'Year'}</th></tr></thead>
    <tbody>${indicatorRows}</tbody>
  </table>
  <div class="foot">SAQR صقر — ${new Date().toISOString().slice(0, 10)} · REST Countries, World Bank, Open-Meteo, Wikidata</div>
</body>
</html>`;

  // Print via hidden iframe (avoids window.open popup blocking inside sandboxed iframe)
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
