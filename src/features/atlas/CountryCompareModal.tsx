import * as echarts from 'echarts';
import {ArrowLeftRight, Loader2, Scale, X} from 'lucide-react';
import {useEffect, useMemo, useRef, useState} from 'react';
import {useCompareSeriesQuery} from '@/hooks/useAtlasData';
import {useI18n} from '@/hooks/useI18n';
import {usePreferencesStore} from '@/store/usePreferencesStore';
import {useAtlasStore} from '@/store/useAtlasStore';
import type {CountryProfile} from '@/types/atlas';

type ChartMetric = 'NY.GDP.MKTP.CD' | 'NY.GDP.PCAP.CD' | 'SP.POP.TOTL' | 'SP.DYN.LE00.IN';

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

export function CountryCompareModal({countries}: CountryCompareModalProps) {
  const {language, isRtl} = useI18n();
  const theme = usePreferencesStore((s) => s.theme);
  const compareOpen = useAtlasStore((s) => s.compareOpen);
  const compareIsoA = useAtlasStore((s) => s.compareIsoA);
  const compareIsoB = useAtlasStore((s) => s.compareIsoB);
  const closeCompare = useAtlasStore((s) => s.closeCompare);
  const setCompareIsoA = useAtlasStore((s) => s.setCompareIsoA);
  const setCompareIsoB = useAtlasStore((s) => s.setCompareIsoB);

  const [metric, setMetric] = useState<ChartMetric>('NY.GDP.MKTP.CD');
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

  const seriesA = useCompareSeriesQuery(countryA?.cca2 ?? null, metric, compareOpen);
  const seriesB = useCompareSeriesQuery(countryB?.cca2 ?? null, metric, compareOpen);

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
    const years = Array.from(new Set([...rowsA.map((r) => r.year), ...rowsB.map((r) => r.year)])).sort(
      (a, b) => Number(a) - Number(b),
    );
    const mapA = new Map(rowsA.map((r) => [r.year, r.value]));
    const mapB = new Map(rowsB.map((r) => [r.year, r.value]));

    const nameA = isRtl ? countryA.nameArabic : countryA.nameCommon;
    const nameB = isRtl ? countryB.nameArabic : countryB.nameCommon;
    const isDark = theme === 'dark' || (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    const textColor = isDark ? '#cbd5e1' : '#334155';
    const gridColor = isDark ? 'rgba(148,163,184,0.16)' : 'rgba(15,23,42,0.12)';

    const isCurrency = metric === 'NY.GDP.MKTP.CD' || metric === 'NY.GDP.PCAP.CD';

    chart.setOption({
      backgroundColor: 'transparent',
      tooltip: {
        trigger: 'axis',
        backgroundColor: isDark ? '#0f172a' : '#ffffff',
        borderColor: isDark ? '#334155' : '#e2e8f0',
        textStyle: {color: isDark ? '#f1f5f9' : '#0f172a', fontSize: 12},
        valueFormatter: (value: unknown) => {
          if (typeof value !== 'number' || !Number.isFinite(value)) return '—';
          return isCurrency ? `$${formatCompact(value)}` : formatCompact(value);
        },
      },
      legend: {
        top: 4,
        textStyle: {color: textColor, fontSize: 12},
        data: [nameA, nameB],
      },
      grid: {left: 56, right: 20, top: 40, bottom: 28},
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
          formatter: (val: number) => (isCurrency ? `$${formatCompact(val)}` : formatCompact(val)),
        },
        splitLine: {lineStyle: {color: gridColor}},
      },
      series: [
        {
          name: nameA,
          type: 'line',
          smooth: true,
          symbolSize: 5,
          lineStyle: {width: 2.5, color: '#38bdf8'},
          itemStyle: {color: '#38bdf8'},
          areaStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              {offset: 0, color: 'rgba(56,189,248,0.22)'},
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
              {offset: 0, color: 'rgba(245,158,11,0.20)'},
              {offset: 1, color: 'rgba(245,158,11,0.01)'},
            ]),
          },
          data: years.map((y) => mapB.get(y) ?? null),
        },
      ],
    });
  }, [compareOpen, countryA, countryB, isRtl, metric, seriesA.data, seriesB.data, theme]);

  if (!compareOpen) return null;

  const metrics: Array<{id: ChartMetric; label: string}> = [
    {id: 'NY.GDP.MKTP.CD', label: language === 'ar' ? 'الناتج المحلي ($)' : 'GDP ($)'},
    {id: 'NY.GDP.PCAP.CD', label: language === 'ar' ? 'نصيب الفرد ($)' : 'GDP / Capita'},
    {id: 'SP.POP.TOTL', label: language === 'ar' ? 'السكان' : 'Population'},
    {id: 'SP.DYN.LE00.IN', label: language === 'ar' ? 'متوسط العمر' : 'Life Expectancy'},
  ];

  const latestA = seriesA.data?.[seriesA.data.length - 1];
  const latestB = seriesB.data?.[seriesB.data.length - 1];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={language === 'ar' ? 'مقارنة دولتين' : 'Compare two countries'}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 backdrop-blur-sm sm:p-6"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeCompare();
      }}
    >
      <div className="flex max-h-[90dvh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-border bg-card shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border px-4 py-3 sm:px-5">
          <div className="flex items-center gap-2.5">
            <Scale className="h-5 w-5 text-primary" />
            <div>
              <h2 className="font-display text-sm font-semibold text-foreground sm:text-base">
                {language === 'ar' ? 'مقارنة دولتين جنباً إلى جنب' : 'Side-by-Side Country Comparison'}
              </h2>
              <p className="text-[11px] text-muted-foreground">
                {language === 'ar'
                  ? 'بيانات تاريخية مفتوحة من البنك الدولي (CC BY 4.0)'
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
        <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
          {/* Country pickers */}
          <div className="grid grid-cols-1 items-center gap-2.5 sm:grid-cols-[1fr_auto_1fr]">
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
              title={language === 'ar' ? 'تبديل الدولتين' : 'Swap countries'}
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
            {(seriesA.isFetching || seriesB.isFetching) && (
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
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  <CompareRow
                    label={language === 'ar' ? 'العاصمة' : 'Capital'}
                    valA={countryA.capital[0] ?? '—'}
                    valB={countryB.capital[0] ?? '—'}
                  />
                  <CompareRow
                    label={language === 'ar' ? 'عدد السكان' : 'Population'}
                    valA={countryA.population.toLocaleString(isRtl ? 'ar-EG' : 'en-US')}
                    valB={countryB.population.toLocaleString(isRtl ? 'ar-EG' : 'en-US')}
                    mono
                  />
                  <CompareRow
                    label={language === 'ar' ? 'المساحة (كم²)' : 'Area (km²)'}
                    valA={countryA.area.toLocaleString(isRtl ? 'ar-EG' : 'en-US')}
                    valB={countryB.area.toLocaleString(isRtl ? 'ar-EG' : 'en-US')}
                    mono
                  />
                  <CompareRow
                    label={language === 'ar' ? 'الكثافة السكانية (/كم²)' : 'Density (/km²)'}
                    valA={
                      countryA.area > 0
                        ? (countryA.population / countryA.area).toFixed(1)
                        : '—'
                    }
                    valB={
                      countryB.area > 0
                        ? (countryB.population / countryB.area).toFixed(1)
                        : '—'
                    }
                    mono
                  />
                  <CompareRow
                    label={language === 'ar' ? 'القارة' : 'Region'}
                    valA={countryA.region}
                    valB={countryB.region}
                  />
                  <CompareRow
                    label={language === 'ar' ? 'العملة' : 'Currency'}
                    valA={countryA.currencies.map((c) => c.code).join(', ') || '—'}
                    valB={countryB.currencies.map((c) => c.code).join(', ') || '—'}
                    mono
                  />
                  <CompareRow
                    label={
                      language === 'ar'
                        ? 'أحدث قيمة في الرسم'
                        : 'Latest chart value'
                    }
                    valA={
                      latestA
                        ? `${metric.startsWith('NY.') ? '$' : ''}${formatCompact(latestA.value)} (${latestA.year})`
                        : '—'
                    }
                    valB={
                      latestB
                        ? `${metric.startsWith('NY.') ? '$' : ''}${formatCompact(latestB.value)} (${latestB.year})`
                        : '—'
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
  mono,
}: {
  label: string;
  valA: string;
  valB: string;
  mono?: boolean;
}) {
  return (
    <tr>
      <td className="px-3 py-2 text-muted-foreground">{label}</td>
      <td className={`px-3 py-2 text-end text-foreground ${mono ? 'font-mono tabular-nums' : ''}`} dir={mono ? 'ltr' : undefined}>
        {valA}
      </td>
      <td className={`px-3 py-2 text-end text-foreground ${mono ? 'font-mono tabular-nums' : ''}`} dir={mono ? 'ltr' : undefined}>
        {valB}
      </td>
    </tr>
  );
}
