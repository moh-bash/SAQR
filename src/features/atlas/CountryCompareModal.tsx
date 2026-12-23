import * as echarts from 'echarts';
import {ArrowLeftRight, Loader2, Plus, Scale, Trash2, X} from 'lucide-react';
import {useEffect, useMemo, useRef, useState} from 'react';
import {useCompareSeriesQuery} from '@/hooks/useAtlasData';
import {useI18n} from '@/hooks/useI18n';
import type {CompareIndicatorId} from '@/services/adapters/world-bank.adapter';
import {useAtlasStore} from '@/store/useAtlasStore';
import {usePreferencesStore} from '@/store/usePreferencesStore';
import type {CountryProfile} from '@/types/atlas';

interface CountryCompareModalProps {
  countries: CountryProfile[];
}

function formatCompact(n: number): string {
  if (Math.abs(n) >= 1e12) return `${(n / 1e12).toFixed(2)}T`;
  if (Math.abs(n) >= 1e9) return `${(n / 1e9).toFixed(2)}B`;
  if (Math.abs(n) >= 1e6) return `${(n / 1e6).toFixed(2)}M`;
  if (Math.abs(n) >= 1e3) return `${(n / 1e3).toFixed(1)}K`;
  return n.toFixed(1);
}

function formatMetricValue(n: number, metric: CompareIndicatorId): string {
  if (metric === 'NY.GDP.MKTP.CD' || metric === 'NY.GDP.PCAP.CD') {
    return `$${formatCompact(n)}`;
  }
  if (metric === 'EG.FEC.RNEW.ZS') {
    return `${n.toFixed(1)}%`;
  }
  if (metric === 'EN.GHG.CO2.PC.CE.AR5') {
    return `${n.toFixed(2)} t`;
  }
  return formatCompact(n);
}

export function CountryCompareModal({countries}: CountryCompareModalProps) {
  const {language, isRtl} = useI18n();
  const theme = usePreferencesStore((s) => s.theme);
  const compareOpen = useAtlasStore((s) => s.compareOpen);
  const compareIsoA = useAtlasStore((s) => s.compareIsoA);
  const compareIsoB = useAtlasStore((s) => s.compareIsoB);
  const compareIsoC = useAtlasStore((s) => s.compareIsoC);
  const closeCompare = useAtlasStore((s) => s.closeCompare);
  const setCompareIsoA = useAtlasStore((s) => s.setCompareIsoA);
  const setCompareIsoB = useAtlasStore((s) => s.setCompareIsoB);
  const setCompareIsoC = useAtlasStore((s) => s.setCompareIsoC);

  const [metric, setMetric] = useState<CompareIndicatorId>('NY.GDP.MKTP.CD');
  const chartContainerRef = useRef<HTMLDivElement | null>(null);
  const chartInstanceRef = useRef<echarts.ECharts | null>(null);

  const sortedCountries = useMemo(
    () =>
      [...countries].sort((a, b) =>
        isRtl
          ? a.nameArabic.localeCompare(b.nameArabic, 'ar')
          : a.nameCommon.localeCompare(b.nameCommon, 'en'),
      ),
    [countries, isRtl],
  );

  const countryA = useMemo(
    () => countries.find((c) => c.cca2 === compareIsoA) ?? countries[0] ?? null,
    [compareIsoA, countries],
  );
  const countryB = useMemo(
    () => countries.find((c) => c.cca2 === compareIsoB) ?? countries[1] ?? null,
    [compareIsoB, countries],
  );
  const countryC = useMemo(
    () => (compareIsoC ? countries.find((c) => c.cca2 === compareIsoC) ?? null : null),
    [compareIsoC, countries],
  );

  const seriesA = useCompareSeriesQuery(countryA?.cca2 ?? null, metric, compareOpen);
  const seriesB = useCompareSeriesQuery(countryB?.cca2 ?? null, metric, compareOpen);
  const seriesC = useCompareSeriesQuery(countryC?.cca2 ?? null, metric, compareOpen && Boolean(countryC));

  useEffect(() => {
    if (!compareOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeCompare();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [closeCompare, compareOpen]);

  useEffect(() => {
    if (!compareOpen || !chartContainerRef.current) return;
    if (!chartInstanceRef.current) {
      chartInstanceRef.current = echarts.init(chartContainerRef.current);
    }
    const chart = chartInstanceRef.current;

    const ro = new ResizeObserver(() => {
      chart.resize();
    });
    ro.observe(chartContainerRef.current);

    return () => {
      ro.disconnect();
    };
  }, [compareOpen]);

  useEffect(() => {
    if (!compareOpen) {
      chartInstanceRef.current?.dispose();
      chartInstanceRef.current = null;
    }
  }, [compareOpen]);

  useEffect(() => {
    const chart = chartInstanceRef.current;
    if (!compareOpen || !chart || !countryA || !countryB) return;

    const rowsA = seriesA.data ?? [];
    const rowsB = seriesB.data ?? [];
    const rowsC = countryC ? (seriesC.data ?? []) : [];

    const years = Array.from(
      new Set([
        ...rowsA.map((r) => r.year),
        ...rowsB.map((r) => r.year),
        ...rowsC.map((r) => r.year),
      ]),
    ).sort((a, b) => Number(a) - Number(b));

    const mapA = new Map(rowsA.map((r) => [r.year, r.value]));
    const mapB = new Map(rowsB.map((r) => [r.year, r.value]));
    const mapC = new Map(rowsC.map((r) => [r.year, r.value]));

    const nameA = isRtl ? countryA.nameArabic : countryA.nameCommon;
    const nameB = isRtl ? countryB.nameArabic : countryB.nameCommon;
    const nameC = countryC ? (isRtl ? countryC.nameArabic : countryC.nameCommon) : null;

    const isDark =
      theme === 'dark' ||
      (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    const textColor = isDark ? '#cbd5e1' : '#334155';
    const gridColor = isDark ? 'rgba(148,163,184,0.16)' : 'rgba(15,23,42,0.12)';

    const series: echarts.SeriesOption[] = [
      {
        name: nameA,
        type: 'line',
        smooth: true,
        symbolSize: 5,
        lineStyle: {width: 2.5, color: '#38bdf8'},
        itemStyle: {color: '#38bdf8'},
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            {offset: 0, color: 'rgba(56,189,248,0.20)'},
            {offset: 1, color: 'rgba(56,189,248,0.01)'},
          ]),
        },
        data: years.map((y) => mapA.get(y) ?? null),
      },
      {
        name: nameB,
        type: 'line',
        smooth: true,
        symbolSize: 5,
        lineStyle: {width: 2.5, color: '#f59e0b'},
        itemStyle: {color: '#f59e0b'},
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            {offset: 0, color: 'rgba(245,158,11,0.18)'},
            {offset: 1, color: 'rgba(245,158,11,0.01)'},
          ]),
        },
        data: years.map((y) => mapB.get(y) ?? null),
      },
    ];

    if (countryC && nameC) {
      series.push({
        name: nameC,
        type: 'line',
        smooth: true,
        symbolSize: 5,
        lineStyle: {width: 2.5, color: '#10b981'},
        itemStyle: {color: '#10b981'},
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            {offset: 0, color: 'rgba(16,185,129,0.18)'},
            {offset: 1, color: 'rgba(16,185,129,0.01)'},
          ]),
        },
        data: years.map((y) => mapC.get(y) ?? null),
      });
    }

    chart.setOption(
      {
        backgroundColor: 'transparent',
        tooltip: {
          trigger: 'axis',
          backgroundColor: isDark ? '#0f172a' : '#ffffff',
          borderColor: isDark ? '#334155' : '#e2e8f0',
          textStyle: {color: isDark ? '#f1f5f9' : '#0f172a', fontSize: 12},
          valueFormatter: (value: unknown) => {
            if (typeof value !== 'number' || !Number.isFinite(value)) return '—';
            return formatMetricValue(value, metric);
          },
        },
        legend: {
          top: 4,
          textStyle: {color: textColor, fontSize: 12},
          data: nameC ? [nameA, nameB, nameC] : [nameA, nameB],
        },
        grid: {left: 60, right: 20, top: 40, bottom: 28},
        xAxis: {
          type: 'category',
          data: years,
          axisLabel: {color: textColor, fontSize: 11},
          axisLine: {lineStyle: {color: gridColor}},
        },
        yAxis: {
          type: 'value',
          axisLabel: {
            color: textColor,
            fontSize: 11,
            formatter: (val: number) => formatMetricValue(val, metric),
          },
          splitLine: {lineStyle: {color: gridColor}},
        },
        series,
      },
      true,
    );
  }, [compareOpen, countryA, countryB, countryC, isRtl, metric, seriesA.data, seriesB.data, seriesC.data, theme]);

  if (!compareOpen) return null;

  const metrics: Array<{id: CompareIndicatorId; label: string}> = [
    {id: 'NY.GDP.MKTP.CD', label: language === 'ar' ? 'الناتج المحلي ($)' : 'GDP ($)'},
    {id: 'NY.GDP.PCAP.CD', label: language === 'ar' ? 'نصيب الفرد ($)' : 'GDP / Capita'},
    {id: 'SP.POP.TOTL', label: language === 'ar' ? 'السكان' : 'Population'},
    {id: 'SP.DYN.LE00.IN', label: language === 'ar' ? 'متوسط العمر' : 'Life Expectancy'},
    {id: 'EG.FEC.RNEW.ZS', label: language === 'ar' ? 'الطاقة المتجددة (%)' : 'Renewable Energy (%)'},
    {id: 'EN.GHG.CO2.PC.CE.AR5', label: language === 'ar' ? 'انبعاثات الكربون (طن/فرد)' : 'CO₂ / Capita (t)'},
  ];

  const handleAddThird = () => {
    const pick =
      sortedCountries.find(
        (c) => c.cca2 !== countryA?.cca2 && c.cca2 !== countryB?.cca2 && (c.cca2 === 'DE' || c.cca2 === 'TR' || c.cca2 === 'AE'),
      ) ?? sortedCountries.find((c) => c.cca2 !== countryA?.cca2 && c.cca2 !== countryB?.cca2);
    if (pick) setCompareIsoC(pick.cca2);
  };

  const latestA = seriesA.data?.[seriesA.data.length - 1];
  const latestB = seriesB.data?.[seriesB.data.length - 1];
  const latestC = countryC ? seriesC.data?.[seriesC.data.length - 1] : undefined;
  const anyFetching = seriesA.isFetching || seriesB.isFetching || (Boolean(countryC) && seriesC.isFetching);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={language === 'ar' ? 'مقارنة الدول' : 'Compare countries'}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 backdrop-blur-sm sm:p-6"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeCompare();
      }}
    >
      <div className="flex max-h-[90dvh] w-full max-w-5xl flex-col overflow-hidden rounded-xl border border-border bg-card shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border px-4 py-3 sm:px-5">
          <div className="flex items-center gap-2.5">
            <Scale className="h-5 w-5 text-primary" />
            <div>
              <h2 className="font-display text-sm font-semibold text-foreground sm:text-base">
                {language === 'ar'
                  ? 'مقارنة حتى 3 دول: الاقتصاد والطاقة والانبعاثات'
                  : 'Compare up to 3 Countries: Economy, Energy & Emissions'}
              </h2>
              <p className="text-[11px] text-muted-foreground">
                {language === 'ar'
                  ? 'سلاسل زمنية مفتوحة من البنك الدولي (CC BY 4.0)'
                  : 'Historical open time-series from World Bank Open Data (CC BY 4.0)'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={closeCompare}
            aria-label={language === 'ar' ? 'إغلاق' : 'Close'}
            className="rounded-lg p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="saqr-scroll flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
          {/* Country pickers (2 or 3 countries) */}
          <div className="space-y-2">
            <div
              className={`grid grid-cols-1 items-center gap-2.5 ${
                countryC ? 'sm:grid-cols-[1fr_auto_1fr_1fr]' : 'sm:grid-cols-[1fr_auto_1fr_auto]'
              }`}
            >
              <CountrySelect
                accent="border-sky-500/60"
                countries={sortedCountries}
                value={countryA?.cca2 ?? ''}
                onChange={(iso) => setCompareIsoA(iso)}
                isRtl={isRtl}
                flagPng={countryA?.flagPng}
              />
              <button
                type="button"
                onClick={() => {
                  const a = countryA?.cca2 ?? null;
                  const b = countryB?.cca2 ?? null;
                  setCompareIsoA(b);
                  setCompareIsoB(a);
                }}
                title={language === 'ar' ? 'تبديل الدولتين' : 'Swap first two countries'}
                className="mx-auto flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-muted/40 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground cursor-pointer"
              >
                <ArrowLeftRight className="h-4 w-4" />
              </button>
              <CountrySelect
                accent="border-amber-500/60"
                countries={sortedCountries}
                value={countryB?.cca2 ?? ''}
                onChange={(iso) => setCompareIsoB(iso)}
                isRtl={isRtl}
                flagPng={countryB?.flagPng}
              />
              {countryC ? (
                <div className="flex items-center gap-1.5">
                  <div className="min-w-0 flex-1">
                    <CountrySelect
                      accent="border-emerald-500/60"
                      countries={sortedCountries}
                      value={countryC.cca2}
                      onChange={(iso) => setCompareIsoC(iso)}
                      isRtl={isRtl}
                      flagPng={countryC.flagPng}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setCompareIsoC(null)}
                    title={language === 'ar' ? 'إزالة الدولة الثالثة' : 'Remove 3rd country'}
                    aria-label={language === 'ar' ? 'إزالة الدولة الثالثة' : 'Remove 3rd country'}
                    className="flex h-10 w-9 shrink-0 items-center justify-center rounded-lg border border-border text-muted-foreground transition-colors hover:border-rose-500/50 hover:text-rose-400 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={handleAddThird}
                  className="flex h-10 items-center justify-center gap-1.5 rounded-lg border border-dashed border-emerald-500/50 px-3 text-xs font-medium text-emerald-400 transition-colors hover:bg-emerald-500/10 cursor-pointer whitespace-nowrap"
                >
                  <Plus className="h-3.5 w-3.5" />
                  {language === 'ar' ? 'إضافة دولة ثالثة' : 'Add 3rd'}
                </button>
              )}
            </div>
          </div>

          {/* Metric tabs */}
          <div className="flex flex-wrap gap-1.5">
            {metrics.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setMetric(m.id)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  metric === m.id
                    ? 'border-primary bg-primary/15 text-primary'
                    : 'border-border bg-muted/30 text-muted-foreground hover:bg-accent hover:text-foreground'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          {/* ECharts Historical Canvas */}
          <div className="relative rounded-xl border border-border bg-background/60 p-3">
            {anyFetching && (
              <div className="absolute end-3 top-3 z-10 flex items-center gap-1.5 rounded bg-card/90 px-2 py-1 text-[10px] text-muted-foreground">
                <Loader2 className="h-3 w-3 animate-spin text-primary" />
                {language === 'ar' ? 'جارٍ التحديث…' : 'Updating…'}
              </div>
            )}
            <div ref={chartContainerRef} className="h-64 w-full sm:h-72" dir="ltr" />
          </div>

          {/* Side-by-side stat table */}
          {countryA && countryB && (
            <div className="overflow-x-auto rounded-xl border border-border">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-border bg-muted/40">
                    <th className="px-3 py-2 text-start font-medium text-muted-foreground">
                      {language === 'ar' ? 'المؤشر' : 'Metric'}
                    </th>
                    <th className="px-3 py-2 text-end font-semibold text-sky-400">
                      {isRtl ? countryA.nameArabic : countryA.nameCommon}
                    </th>
                    <th className="px-3 py-2 text-end font-semibold text-amber-400">
                      {isRtl ? countryB.nameArabic : countryB.nameCommon}
                    </th>
                    {countryC && (
                      <th className="px-3 py-2 text-end font-semibold text-emerald-400">
                        {isRtl ? countryC.nameArabic : countryC.nameCommon}
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  <CompareRow
                    label={language === 'ar' ? 'العاصمة' : 'Capital'}
                    valA={countryA.capital[0] ?? '—'}
                    valB={countryB.capital[0] ?? '—'}
                    valC={countryC ? (countryC.capital[0] ?? '—') : undefined}
                  />
                  <CompareRow
                    label={language === 'ar' ? 'عدد السكان' : 'Population'}
                    valA={countryA.population.toLocaleString(isRtl ? 'ar-EG' : 'en-US')}
                    valB={countryB.population.toLocaleString(isRtl ? 'ar-EG' : 'en-US')}
                    valC={countryC ? countryC.population.toLocaleString(isRtl ? 'ar-EG' : 'en-US') : undefined}
                    mono
                  />
                  <CompareRow
                    label={language === 'ar' ? 'المساحة (كم²)' : 'Area (km²)'}
                    valA={countryA.area.toLocaleString(isRtl ? 'ar-EG' : 'en-US')}
                    valB={countryB.area.toLocaleString(isRtl ? 'ar-EG' : 'en-US')}
                    valC={countryC ? countryC.area.toLocaleString(isRtl ? 'ar-EG' : 'en-US') : undefined}
                    mono
                  />
                  <CompareRow
                    label={language === 'ar' ? 'الكثافة السكانية (/كم²)' : 'Density (/km²)'}
                    valA={countryA.area > 0 ? (countryA.population / countryA.area).toFixed(1) : '—'}
                    valB={countryB.area > 0 ? (countryB.population / countryB.area).toFixed(1) : '—'}
                    valC={
                      countryC
                        ? countryC.area > 0
                          ? (countryC.population / countryC.area).toFixed(1)
                          : '—'
                        : undefined
                    }
                    mono
                  />
                  <CompareRow
                    label={language === 'ar' ? 'القارة' : 'Region'}
                    valA={countryA.region}
                    valB={countryB.region}
                    valC={countryC?.region}
                  />
                  <CompareRow
                    label={language === 'ar' ? 'العملة' : 'Currency'}
                    valA={countryA.currencies.map((c) => c.code).join(', ') || '—'}
                    valB={countryB.currencies.map((c) => c.code).join(', ') || '—'}
                    valC={countryC ? (countryC.currencies.map((c) => c.code).join(', ') || '—') : undefined}
                    mono
                  />
                  <CompareRow
                    label={language === 'ar' ? 'أحدث قيمة في الرسم' : 'Latest chart value'}
                    valA={
                      latestA
                        ? `${formatMetricValue(latestA.value, metric)} (${latestA.year})`
                        : '—'
                    }
                    valB={
                      latestB
                        ? `${formatMetricValue(latestB.value, metric)} (${latestB.year})`
                        : '—'
                    }
                    valC={
                      countryC
                        ? latestC
                          ? `${formatMetricValue(latestC.value, metric)} (${latestC.year})`
                          : '—'
                        : undefined
                    }
                    mono
                  />
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function CountrySelect({
  countries,
  value,
  onChange,
  isRtl,
  accent,
  flagPng,
}: {
  countries: CountryProfile[];
  value: string;
  onChange: (iso: string) => void;
  isRtl: boolean;
  accent: string;
  flagPng?: string;
}) {
  return (
    <div className={`flex h-10 items-center gap-2 rounded-lg border bg-background px-2.5 ${accent}`}>
      {flagPng && (
        <img
          src={flagPng}
          alt=""
          referrerPolicy="no-referrer"
          className="h-4 w-6 shrink-0 rounded-[2px] border border-border object-cover"
        />
      )}
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full bg-transparent text-xs font-medium text-foreground focus:outline-none sm:text-sm"
      >
        {countries.map((c) => (
          <option key={c.cca2} value={c.cca2} className="bg-popover text-popover-foreground">
            {isRtl ? c.nameArabic : c.nameCommon} ({c.cca2})
          </option>
        ))}
      </select>
    </div>
  );
}

function CompareRow({
  label,
  valA,
  valB,
  valC,
  mono,
}: {
  label: string;
  valA: string;
  valB: string;
  valC?: string;
  mono?: boolean;
}) {
  return (
    <tr>
      <td className="px-3 py-2 text-muted-foreground">{label}</td>
      <td
        className={`px-3 py-2 text-end text-foreground ${mono ? 'font-mono tabular-nums' : ''}`}
        dir={mono ? 'ltr' : undefined}
      >
        {valA}
      </td>
      <td
        className={`px-3 py-2 text-end text-foreground ${mono ? 'font-mono tabular-nums' : ''}`}
        dir={mono ? 'ltr' : undefined}
      >
        {valB}
      </td>
      {valC !== undefined && (
        <td
          className={`px-3 py-2 text-end text-foreground ${mono ? 'font-mono tabular-nums' : ''}`}
          dir={mono ? 'ltr' : undefined}
        >
          {valC}
        </td>
      )}
    </tr>
  );
}
