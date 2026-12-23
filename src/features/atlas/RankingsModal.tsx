import {
  Anchor,
  ArrowDownWideNarrow,
  ArrowUpNarrowWide,
  BarChart3,
  HeartPulse,
  Landmark,
  Leaf,
  Maximize2,
  PaintBucket,
  Plane,
  PlaneLanding,
  Search,
  Sparkles,
  TrendingUp,
  Users,
  Wifi,
  X,
  Zap,
  CloudFog,
  History,
} from 'lucide-react';
import {useMemo, useState} from 'react';
import {useBulkRankingQuery, useCountryFoundingYearsQuery} from '@/hooks/useAtlasData';
import {useI18n} from '@/hooks/useI18n';
import {cn} from '@/lib/utils/cn';
import {formatCompactNumber, formatNumber} from '@/lib/utils/format';
import {useAtlasStore} from '@/store/useAtlasStore';
import type {BulkWbIndicatorKey} from '@/services/adapters/rankings.adapter';
import type {
  AirportFeature,
  ChoroplethMetricId,
  CountryProfile,
  HeritageSite,
  LiveAircraft,
  PortFeature,
  PowerPlantFeature,
} from '@/types/atlas';

export interface RankingMetricSpec {
  id: ChoroplethMetricId;
  labelAr: string;
  labelEn: string;
  shortAr: string;
  shortEn: string;
  sourceLabel: string;
  unitSuffix: string;
  palette: [string, string, string]; // [low, mid, high] hex colors
  higherIsBetter: boolean;
  wbKey?: BulkWbIndicatorKey;
  icon: typeof Users;
}

export const RANKING_METRICS: RankingMetricSpec[] = [
  {
    id: 'population',
    labelAr: 'عدد السكان',
    labelEn: 'Population',
    shortAr: 'السكان',
    shortEn: 'Population',
    sourceLabel: 'REST Countries',
    unitSuffix: '',
    palette: ['#dbeafe', '#3b82f6', '#1e3a8a'],
    higherIsBetter: true,
    icon: Users,
  },
  {
    id: 'area',
    labelAr: 'المساحة الجغرافية (كم²)',
    labelEn: 'Land Area (km²)',
    shortAr: 'المساحة',
    shortEn: 'Area',
    sourceLabel: 'REST Countries',
    unitSuffix: ' km²',
    palette: ['#d1fae5', '#10b981', '#065f46'],
    higherIsBetter: true,
    icon: Maximize2,
  },
  {
    id: 'density',
    labelAr: 'الكثافة السكانية (نسمة/كم²)',
    labelEn: 'Population Density (/km²)',
    shortAr: 'الكثافة',
    shortEn: 'Density',
    sourceLabel: 'REST Countries',
    unitSuffix: '/km²',
    palette: ['#fef3c7', '#f59e0b', '#9a3412'],
    higherIsBetter: true,
    icon: BarChart3,
  },
  {
    id: 'founded',
    labelAr: 'سنة التأسيس / النشأة',
    labelEn: 'Founding Year',
    shortAr: 'التأسيس',
    shortEn: 'Founded',
    sourceLabel: 'Wikidata (P571)',
    unitSuffix: '',
    palette: ['#312e81', '#818cf8', '#e0e7ff'],
    higherIsBetter: false,
    icon: History,
  },
  {
    id: 'gdp',
    labelAr: 'الناتج المحلي الإجمالي ($)',
    labelEn: 'GDP (Current USD)',
    shortAr: 'الناتج المحلي',
    shortEn: 'GDP',
    sourceLabel: 'World Bank',
    unitSuffix: '',
    palette: ['#dcfce7', '#22c55e', '#14532d'],
    higherIsBetter: true,
    wbKey: 'gdp',
    icon: TrendingUp,
  },
  {
    id: 'gdpPerCapita',
    labelAr: 'نصيب الفرد من الناتج ($)',
    labelEn: 'GDP per Capita (USD)',
    shortAr: 'دخل الفرد',
    shortEn: 'GDP/Capita',
    sourceLabel: 'World Bank',
    unitSuffix: '',
    palette: ['#cffafe', '#06b6d4', '#164e63'],
    higherIsBetter: true,
    wbKey: 'gdpPerCapita',
    icon: Sparkles,
  },
  {
    id: 'renewable',
    labelAr: 'حصة الطاقة المتجددة (%)',
    labelEn: 'Renewable Energy Share (%)',
    shortAr: 'المتجددة',
    shortEn: 'Renewables',
    sourceLabel: 'World Bank',
    unitSuffix: '%',
    palette: ['#fee2e2', '#22c55e', '#065f46'],
    higherIsBetter: true,
    wbKey: 'renewable',
    icon: Leaf,
  },
  {
    id: 'co2',
    labelAr: 'انبعاثات الكربون للفرد (طن)',
    labelEn: 'CO₂ Emissions per Capita (t)',
    shortAr: 'الكربون',
    shortEn: 'CO₂',
    sourceLabel: 'World Bank',
    unitSuffix: ' t',
    palette: ['#d1fae5', '#f59e0b', '#991b1b'],
    higherIsBetter: false,
    wbKey: 'co2',
    icon: CloudFog,
  },
  {
    id: 'lifeExpectancy',
    labelAr: 'متوسط العمر المتوقع (سنة)',
    labelEn: 'Life Expectancy (years)',
    shortAr: 'العمر المتوقع',
    shortEn: 'Life Exp.',
    sourceLabel: 'World Bank',
    unitSuffix: ' yrs',
    palette: ['#fee2e2', '#0ea5e9', '#1e3a8a'],
    higherIsBetter: true,
    wbKey: 'lifeExpectancy',
    icon: HeartPulse,
  },
  {
    id: 'internetUsers',
    labelAr: 'نسبة مستخدمي الإنترنت (%)',
    labelEn: 'Internet Users (%)',
    shortAr: 'الإنترنت',
    shortEn: 'Internet',
    sourceLabel: 'World Bank',
    unitSuffix: '%',
    palette: ['#e0e7ff', '#6366f1', '#312e81'],
    higherIsBetter: true,
    wbKey: 'internetUsers',
    icon: Wifi,
  },
  {
    id: 'airports',
    labelAr: 'عدد المطارات الكبرى',
    labelEn: 'Major Airports',
    shortAr: 'المطارات',
    shortEn: 'Airports',
    sourceLabel: 'Natural Earth',
    unitSuffix: '',
    palette: ['#e0f2fe', '#0284c7', '#0c4a6e'],
    higherIsBetter: true,
    icon: PlaneLanding,
  },
  {
    id: 'ports',
    labelAr: 'عدد الموانئ الرئيسية',
    labelEn: 'Major Seaports',
    shortAr: 'الموانئ',
    shortEn: 'Ports',
    sourceLabel: 'Natural Earth',
    unitSuffix: '',
    palette: ['#ccfbf1', '#0d9488', '#134e4a'],
    higherIsBetter: true,
    icon: Anchor,
  },
  {
    id: 'powerPlants',
    labelAr: 'محطات الطاقة الكبرى',
    labelEn: 'Major Power Plants',
    shortAr: 'محطات الطاقة',
    shortEn: 'Power Plants',
    sourceLabel: 'WRI Global',
    unitSuffix: '',
    palette: ['#fef9c3', '#eab308', '#854d0e'],
    higherIsBetter: true,
    icon: Zap,
  },
  {
    id: 'heritage',
    labelAr: 'مواقع التراث العالمي (UNESCO)',
    labelEn: 'UNESCO Heritage Sites',
    shortAr: 'التراث',
    shortEn: 'Heritage',
    sourceLabel: 'UNESCO',
    unitSuffix: '',
    palette: ['#ffedd5', '#f97316', '#7c2d12'],
    higherIsBetter: true,
    icon: Landmark,
  },
  {
    id: 'liveAircraft',
    labelAr: 'الطائرات الحية في النطاق',
    labelEn: 'Live Aircraft Nearby',
    shortAr: 'الطائرات الحية',
    shortEn: 'Live Flights',
    sourceLabel: 'ADS-B Live',
    unitSuffix: '',
    palette: ['#fef3c7', '#f59e0b', '#b45309'],
    higherIsBetter: true,
    icon: Plane,
  },
];

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const n = Number.parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return `#${clamp(r).toString(16).padStart(2, '0')}${clamp(g).toString(16).padStart(2, '0')}${clamp(b).toString(16).padStart(2, '0')}`;
}

export function interpolateChoroplethColor(
  tRaw: number,
  palette: [string, string, string],
): string {
  const t = Math.max(0, Math.min(1, tRaw));
  const [c0, c1, c2] = palette.map(hexToRgb);
  if (t <= 0.5) {
    const f = t * 2;
    return rgbToHex(
      c0[0] + (c1[0] - c0[0]) * f,
      c0[1] + (c1[1] - c0[1]) * f,
      c0[2] + (c1[2] - c0[2]) * f,
    );
  }
  const f = (t - 0.5) * 2;
  return rgbToHex(
    c1[0] + (c2[0] - c1[0]) * f,
    c1[1] + (c2[1] - c1[1]) * f,
    c1[2] + (c2[2] - c1[2]) * f,
  );
}

function assignPointCountByCountry(
  points: Array<{lat: number; lon: number}>,
  countries: CountryProfile[],
): Map<string, number> {
  const counts = new Map<string, number>();
  if (points.length === 0 || countries.length === 0) return counts;
  for (const pt of points) {
    let bestCca2: string | null = null;
    let bestDistSq = Number.POSITIVE_INFINITY;
    for (const c of countries) {
      const dLat = c.latlng[0] - pt.lat;
      const dLon = c.latlng[1] - pt.lon;
      const dSq = dLat * dLat + dLon * dLon;
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        bestCca2 = c.cca2;
      }
    }
    if (bestCca2 && bestDistSq < 196) {
      counts.set(bestCca2, (counts.get(bestCca2) ?? 0) + 1);
    }
  }
  return counts;
}

function formatMetricValue(metric: RankingMetricSpec, value: number, isRtl: boolean): string {
  if (metric.id === 'founded') {
    if (value < 0) return isRtl ? `${Math.abs(Math.round(value))} ق.م` : `${Math.abs(Math.round(value))} BCE`;
    return String(Math.round(value));
  }
  if (metric.id === 'gdp' || metric.id === 'gdpPerCapita') {
    return `$${formatCompactNumber(value)}`;
  }
  if (metric.id === 'population' || metric.id === 'area') {
    return `${formatCompactNumber(value)}${metric.unitSuffix}`;
  }
  if (metric.id === 'density') {
    return `${formatNumber(Math.round(value))}${metric.unitSuffix}`;
  }
  if (metric.id === 'renewable' || metric.id === 'internetUsers' || metric.id === 'co2' || metric.id === 'lifeExpectancy') {
    return `${value.toFixed(1)}${metric.unitSuffix}`;
  }
  return `${Math.round(value).toLocaleString('en-US')}${metric.unitSuffix}`;
}

export function buildChoroplethColorMap(
  rows: Array<{country: CountryProfile; value: number}>,
  palette: [string, string, string],
): Record<string, string> {
  const out: Record<string, string> = {};
  if (rows.length === 0) return out;

  const vals = rows.map((r) => r.value).filter((v) => Number.isFinite(v));
  if (vals.length === 0) return out;

  // Use rank-quantile normalization for visually rich contrast across skewed metrics (GDP, Population, Area)
  const sortedVals = [...vals].sort((a, b) => a - b);
  const denom = Math.max(1, sortedVals.length - 1);

  for (const row of rows) {
    if (!row.country.ccn3) continue;
    const rankIdx = sortedVals.findIndex((v) => v >= row.value);
    const t = Math.max(0, rankIdx) / denom;
    out[row.country.ccn3] = interpolateChoroplethColor(t, palette);
  }
  return out;
}

export function RankingsModal({
  countries,
  airports,
  ports,
  powerPlants,
  heritageSites,
  aircraft,
}: {
  countries: CountryProfile[];
  airports: AirportFeature[];
  ports: PortFeature[];
  powerPlants: PowerPlantFeature[];
  heritageSites: HeritageSite[];
  aircraft: LiveAircraft[];
}) {
  const {isRtl} = useI18n();
  const rankingsOpen = useAtlasStore((s) => s.rankingsOpen);
  const closeRankings = useAtlasStore((s) => s.closeRankings);
  const choroplethMetric = useAtlasStore((s) => s.choroplethMetric);
  const setChoroplethOverlay = useAtlasStore((s) => s.setChoroplethOverlay);
  const selectCountry = useAtlasStore((s) => s.selectCountry);
  const requestFlyTo = useAtlasStore((s) => s.requestFlyTo);

  const [metricId, setMetricId] = useState<ChoroplethMetricId>('population');
  const [sortDesc, setSortDesc] = useState(true);
  const [search, setSearch] = useState('');

  const activeMetric =
    RANKING_METRICS.find((m) => m.id === metricId) ?? RANKING_METRICS[0];

  const wbQuery = useBulkRankingQuery(
    activeMetric.wbKey ?? null,
    rankingsOpen && Boolean(activeMetric.wbKey),
  );
  const foundingQuery = useCountryFoundingYearsQuery(
    rankingsOpen && metricId === 'founded',
  );

  const isLoading =
    (Boolean(activeMetric.wbKey) && wbQuery.isLoading) ||
    (metricId === 'founded' && foundingQuery.isLoading);

  const rows = useMemo(() => {
    const out: Array<{country: CountryProfile; value: number; year?: string}> = [];

    if (metricId === 'population') {
      for (const c of countries) {
        if (c.population > 0) out.push({country: c, value: c.population});
      }
    } else if (metricId === 'area') {
      for (const c of countries) {
        if (c.area > 0) out.push({country: c, value: c.area});
      }
    } else if (metricId === 'density') {
      for (const c of countries) {
        if (c.population > 0 && c.area > 0) {
          out.push({country: c, value: c.population / c.area});
        }
      }
    } else if (metricId === 'founded') {
      const years = foundingQuery.data ?? {};
      for (const c of countries) {
        const y = years[c.cca2.toUpperCase()];
        if (typeof y === 'number' && Number.isFinite(y)) {
          out.push({country: c, value: y});
        }
      }
    } else if (activeMetric.wbKey) {
      const byIso2 = new Map((wbQuery.data ?? []).map((e) => [e.iso2.toUpperCase(), e]));
      for (const c of countries) {
        const entry = byIso2.get(c.cca2.toUpperCase());
        if (entry && Number.isFinite(entry.value)) {
          out.push({country: c, value: entry.value, year: entry.year});
        }
      }
    } else if (metricId === 'heritage') {
      const counts = new Map<string, number>();
      for (const h of heritageSites) {
        for (const iso of h.isoCodes) {
          const k = iso.toUpperCase();
          counts.set(k, (counts.get(k) ?? 0) + 1);
        }
      }
      for (const c of countries) {
        const n = counts.get(c.cca2.toUpperCase()) ?? 0;
        if (n > 0) out.push({country: c, value: n});
      }
    } else if (metricId === 'powerPlants') {
      const countsByCode = new Map<string, number>();
      for (const p of powerPlants) {
        const k = p.countryCode.toUpperCase();
        countsByCode.set(k, (countsByCode.get(k) ?? 0) + 1);
      }
      for (const c of countries) {
        const n =
          (countsByCode.get(c.cca2.toUpperCase()) ?? 0) ||
          (countsByCode.get(c.cca3.toUpperCase()) ?? 0);
        if (n > 0) out.push({country: c, value: n});
      }
    } else if (metricId === 'airports') {
      const counts = assignPointCountByCountry(airports, countries);
      for (const c of countries) {
        const n = counts.get(c.cca2) ?? 0;
        if (n > 0) out.push({country: c, value: n});
      }
    } else if (metricId === 'ports') {
      const counts = assignPointCountByCountry(ports, countries);
      for (const c of countries) {
        const n = counts.get(c.cca2) ?? 0;
        if (n > 0) out.push({country: c, value: n});
      }
    } else if (metricId === 'liveAircraft') {
      const counts = assignPointCountByCountry(aircraft, countries);
      for (const c of countries) {
        const n = counts.get(c.cca2) ?? 0;
        if (n > 0) out.push({country: c, value: n});
      }
    }

    out.sort((a, b) => (sortDesc ? b.value - a.value : a.value - b.value));
    return out;
  }, [
    activeMetric.wbKey,
    aircraft,
    airports,
    countries,
    foundingQuery.data,
    heritageSites,
    metricId,
    ports,
    powerPlants,
    sortDesc,
    wbQuery.data,
  ]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter(
      (r) =>
        r.country.nameCommon.toLowerCase().includes(q) ||
        r.country.nameArabic.toLowerCase().includes(q) ||
        r.country.cca2.toLowerCase().includes(q),
    );
  }, [rows, search]);

  if (!rankingsOpen) return null;

  const isOverlayActive = choroplethMetric === metricId;

  const handleApplyChoropleth = () => {
    if (isOverlayActive) {
      setChoroplethOverlay(null, {});
      return;
    }
    const colors = buildChoroplethColorMap(rows, activeMetric.palette);
    setChoroplethOverlay(metricId, colors);
    closeRankings();
  };

  const maxVal = rows.length > 0 ? Math.max(...rows.map((r) => Math.abs(r.value)), 1) : 1;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isRtl ? 'إحصائيات وترتيب دول العالم' : 'Global Country Rankings'}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 backdrop-blur-sm sm:p-6"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeRankings();
      }}
    >
      <div className="flex max-h-[88dvh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-2xl">
        {/* Header */}
        <header className="flex items-center justify-between gap-3 border-b border-border px-4 py-3 sm:px-5">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary">
              <BarChart3 className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2 className="truncate font-display text-base font-bold text-foreground">
                {isRtl ? 'لوحة الإحصائيات وترتيب دول العالم' : 'Global Statistics & Rankings'}
              </h2>
              <p className="truncate text-[11px] text-muted-foreground">
                {isRtl ? activeMetric.labelAr : activeMetric.labelEn} · {activeMetric.sourceLabel}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={closeRankings}
            aria-label={isRtl ? 'إغلاق' : 'Close'}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-accent hover:text-foreground cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </header>

        {/* Horizontal Scrollable Metric Tabs */}
        <nav className="no-scrollbar flex shrink-0 items-center gap-1 overflow-x-auto border-b border-border/80 bg-muted/25 px-3 py-2">
          {RANKING_METRICS.map((m) => {
            const Icon = m.icon;
            const active = m.id === metricId;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  setMetricId(m.id);
                  setSortDesc(m.id !== 'founded');
                }}
                className={cn(
                  'inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer',
                  active
                    ? 'border-primary/60 bg-primary/15 text-foreground shadow-sm'
                    : 'border-transparent bg-transparent text-muted-foreground hover:bg-accent hover:text-foreground',
                )}
              >
                <Icon className={cn('h-3.5 w-3.5', active ? 'text-primary' : 'text-muted-foreground')} />
                <span>{isRtl ? m.shortAr : m.shortEn}</span>
              </button>
            );
          })}
        </nav>

        {/* Controls Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 px-4 py-2.5 sm:px-5">
          <div className="relative min-w-[200px] flex-1">
            <Search
              className="pointer-events-none absolute start-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={isRtl ? 'ابحث باسم الدولة…' : 'Search country…'}
              className="h-8 w-full rounded-lg border border-border bg-background/70 ps-8 pe-3 text-xs text-foreground outline-none focus:border-primary"
            />
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSortDesc((p) => !p)}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-background/70 px-2.5 text-xs font-medium text-foreground transition-colors hover:bg-accent cursor-pointer"
            >
              {sortDesc ? (
                <ArrowDownWideNarrow className="h-3.5 w-3.5 text-primary" />
              ) : (
                <ArrowUpNarrowWide className="h-3.5 w-3.5 text-primary" />
              )}
              <span>
                {sortDesc
                  ? isRtl
                    ? 'الأعلى أولاً'
                    : 'High → Low'
                  : isRtl
                    ? 'الأقل أولاً'
                    : 'Low → High'}
              </span>
            </button>

            <button
              type="button"
              disabled={rows.length === 0 || isLoading}
              onClick={handleApplyChoropleth}
              className={cn(
                'inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50',
                isOverlayActive
                  ? 'border border-rose-500/40 bg-rose-500/15 text-rose-500 hover:bg-rose-500/25'
                  : 'bg-primary text-primary-foreground hover:bg-primary/90',
              )}
            >
              <PaintBucket className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {isOverlayActive
                  ? isRtl
                    ? 'إزالة التلوين عن الخريطة'
                    : 'Clear Map Colors'
                  : isRtl
                    ? 'تلوين الخريطة (Heatmap)'
                    : 'Color Map'}
              </span>
            </button>
          </div>
        </div>

        {/* Gradient Legend Strip */}
        <div className="flex items-center justify-between gap-3 border-b border-border/50 bg-muted/20 px-4 py-1.5 text-[10.5px] text-muted-foreground sm:px-5">
          <span>
            {rows.length} {isRtl ? 'دولة متوفرة' : 'countries ranked'}
          </span>
          <div className="flex items-center gap-2">
            <span>{isRtl ? 'أقل' : 'Low'}</span>
            <div
              className="h-2 w-28 rounded-full border border-black/10"
              style={{
                background: `linear-gradient(to right, ${activeMetric.palette[0]}, ${activeMetric.palette[1]}, ${activeMetric.palette[2]})`,
              }}
            />
            <span>{isRtl ? 'أعلى' : 'High'}</span>
          </div>
        </div>

        {/* Rankings Table */}
        <div className="saqr-scroll flex-1 overflow-y-auto px-3 py-2 sm:px-5">
          {isLoading && (
            <div className="space-y-2 py-4">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div key={n} className="h-10 animate-pulse rounded-lg bg-muted" />
              ))}
            </div>
          )}

          {!isLoading && filteredRows.length === 0 && (
            <div className="py-12 text-center text-xs text-muted-foreground">
              {metricId === 'liveAircraft' ||
              metricId === 'airports' ||
              metricId === 'ports' ||
              metricId === 'powerPlants' ||
              metricId === 'heritage'
                ? isRtl
                  ? 'فعّل الطبقة المقابلة على الخريطة أو تأكد من تحميل بياناتها لعرض الترتيب.'
                  : 'Enable the matching map layer to populate live infrastructure/flight rankings.'
                : isRtl
                  ? 'لا توجد بيانات مطابقة حالياً.'
                  : 'No matching ranking data available.'}
            </div>
          )}

          {!isLoading && filteredRows.length > 0 && (
            <ul className="divide-y divide-border/60">
              {filteredRows.slice(0, 220).map((row) => {
                const rank = rows.indexOf(row) + 1;
                const pct =
                  metricId === 'founded'
                    ? 100
                    : Math.max(4, Math.min(100, (Math.abs(row.value) / maxVal) * 100));
                const colorDot = interpolateChoroplethColor(
                  rows.length > 1 ? 1 - (rank - 1) / (rows.length - 1) : 1,
                  activeMetric.palette,
                );

                return (
                  <li key={row.country.cca2}>
                    <button
                      type="button"
                      onClick={() => {
                        if (row.country.ccn3) {
                          selectCountry(row.country.ccn3, 'info', row.country.nameCommon);
                          requestFlyTo(row.country.latlng[1], row.country.latlng[0], 4.6);
                        }
                        closeRankings();
                      }}
                      className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-start transition-colors hover:bg-accent/70 cursor-pointer"
                    >
                      <span
                        dir="ltr"
                        className={cn(
                          'w-7 shrink-0 text-center font-mono text-xs font-bold tabular-nums',
                          rank === 1
                            ? 'text-amber-500'
                            : rank === 2
                              ? 'text-slate-400'
                              : rank === 3
                                ? 'text-orange-500'
                                : 'text-muted-foreground',
                        )}
                      >
                        #{rank}
                      </span>

                      {row.country.flagPng && (
                        <img
                          src={row.country.flagPng}
                          alt=""
                          referrerPolicy="no-referrer"
                          className="h-5 w-8 shrink-0 rounded-[3px] border border-black/10 object-cover dark:border-white/10"
                        />
                      )}

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate text-xs font-semibold text-foreground">
                            {isRtl ? row.country.nameArabic : row.country.nameCommon}
                          </span>
                          <span
                            dir="ltr"
                            className="shrink-0 font-mono text-xs font-bold text-foreground tabular-nums"
                          >
                            {formatMetricValue(activeMetric, row.value, isRtl)}
                            {row.year && (
                              <span className="ms-1.5 text-[10px] font-normal text-muted-foreground">
                                ({row.year})
                              </span>
                            )}
                          </span>
                        </div>
                        <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-muted/80">
                          <div
                            className="h-full rounded-full transition-all"
                            style={{width: `${pct}%`, backgroundColor: colorDot}}
                          />
                        </div>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
