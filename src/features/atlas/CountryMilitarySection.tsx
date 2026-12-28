import {
  Anchor,
  ArrowLeftRight,
  Banknote,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Globe,
  Plane,
  Shield,
  ShieldAlert,
  TrendingDown,
  TrendingUp,
  Users,
} from 'lucide-react';
import {useState} from 'react';
import {MiniSparkline} from '@/features/atlas/EconomySparkline';
import {useCountryMilitaryQuery} from '@/hooks/useAtlasData';
import {cn} from '@/lib/utils/cn';
import {formatCompactNumber, formatNumber} from '@/lib/utils/format';
import type {
  MilitaryDataStatus,
  MilitaryEquipmentItem,
  MilitaryMetricSeries,
} from '@/services/adapters/military.adapter';
import type {CountryProfile} from '@/types/atlas';

type ForcesBranchTab = 'land' | 'air' | 'naval';

function formatSeriesValue(series: MilitaryMetricSeries, isRtl: boolean): string {
  if (series.value === null) return isRtl ? 'غير متوفر' : 'Unavailable';
  if (series.unit === 'usd') return `$${formatCompactNumber(series.value)}`;
  if (series.unit === 'tiv') return `${formatCompactNumber(series.value)} TIV`;
  if (series.unit === 'percent') return `${series.value.toFixed(2)}%`;
  return formatCompactNumber(series.value);
}

function StatusBadge({
  status,
  isRtl,
}: {
  status: MilitaryDataStatus;
  isRtl: boolean;
}) {
  if (status === 'official') {
    return (
      <span className="inline-flex shrink-0 items-center gap-1 text-[9.5px] font-medium text-emerald-700 dark:text-emerald-400">
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
        {isRtl ? 'رسمي' : 'Official'}
      </span>
    );
  }
  if (status === 'estimated') {
    return (
      <span className="inline-flex shrink-0 items-center gap-1 text-[9.5px] font-medium text-amber-700 dark:text-amber-400">
        <span className="h-1.5 w-1.5 rounded-full bg-amber-500" aria-hidden="true" />
        {isRtl ? 'تقديري' : 'Estimated'}
      </span>
    );
  }
  return (
    <span className="inline-flex shrink-0 items-center gap-1 text-[9.5px] font-medium text-muted-foreground">
      <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground/50" aria-hidden="true" />
      {isRtl ? 'غير متوفر' : 'Unavailable'}
    </span>
  );
}

function MilitaryStatCard({
  label,
  series,
  isRtl,
}: {
  label: string;
  series: MilitaryMetricSeries;
  isRtl: boolean;
}) {
  return (
    <div className="flex flex-col justify-between gap-1.5 rounded-xl border border-border/80 bg-background/55 p-2.5">
      <div className="flex items-start justify-between gap-1">
        <p className="text-[10.5px] leading-snug text-muted-foreground">{label}</p>
        <StatusBadge status={series.status} isRtl={isRtl} />
      </div>
      <p
        dir={series.value !== null ? 'ltr' : undefined}
        className={cn(
          'font-mono text-sm font-bold tabular-nums',
          series.value !== null ? 'text-foreground' : 'font-sans text-[11px] font-medium text-muted-foreground',
        )}
      >
        {formatSeriesValue(series, isRtl)}
      </p>
      <div className="flex items-center justify-between gap-1 border-t border-border/50 pt-1 text-[9.5px] text-muted-foreground">
        <a
          href={series.sourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-w-0 items-center gap-0.5 hover:text-primary hover:underline"
        >
          <span className="truncate">{series.sourceName}</span>
          <ExternalLink className="h-2.5 w-2.5 shrink-0 rtl:-scale-x-100" aria-hidden="true" />
        </a>
        {series.year && (
          <span dir="ltr" className="shrink-0 font-mono tabular-nums">
            {series.year}
          </span>
        )}
      </div>
    </div>
  );
}

function MilitaryTrendCard({
  label,
  series,
  color,
  isRtl,
  unitOverride,
}: {
  label: string;
  series: MilitaryMetricSeries;
  color: string;
  isRtl: boolean;
  unitOverride: 'usd' | 'percent' | 'years';
}) {
  const hasSeries = series.history.length >= 2;
  const first = hasSeries ? series.history[0] : null;
  const last = hasSeries ? series.history[series.history.length - 1] : null;
  const pctChange =
    first && last && first.value > 0
      ? ((last.value - first.value) / first.value) * 100
      : null;

  return (
    <div className="flex flex-col justify-between gap-2 rounded-xl border border-border/80 bg-background/55 p-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <p className="truncate text-[11px] font-medium text-muted-foreground">{label}</p>
            <StatusBadge status={series.status} isRtl={isRtl} />
          </div>
          <p
            dir={series.value !== null ? 'ltr' : undefined}
            className="mt-0.5 font-mono text-base font-bold text-foreground tabular-nums"
          >
            {formatSeriesValue(series, isRtl)}
          </p>
        </div>
        {pctChange !== null && Number.isFinite(pctChange) && (
          <span
            dir="ltr"
            className={cn(
              'inline-flex shrink-0 items-center gap-0.5 font-mono text-[10.5px] font-semibold tabular-nums',
              pctChange >= 0
                ? 'text-amber-600 dark:text-amber-400'
                : 'text-emerald-600 dark:text-emerald-400',
            )}
          >
            {pctChange >= 0 ? (
              <TrendingUp className="h-3 w-3" aria-hidden="true" />
            ) : (
              <TrendingDown className="h-3 w-3" aria-hidden="true" />
            )}
            {pctChange >= 0 ? '+' : ''}
            {pctChange.toFixed(0)}%
          </span>
        )}
      </div>

      {hasSeries ? (
        <div className="space-y-1">
          <MiniSparkline
            data={series.history}
            unit={unitOverride}
            color={color}
            height={44}
          />
          <div
            dir="ltr"
            className="flex items-center justify-between font-mono text-[9.5px] text-muted-foreground tabular-nums"
          >
            <span>{first?.year}</span>
            <span className="opacity-75">
              {isRtl ? `${series.history.length} سنة` : `${series.history.length} yrs`}
            </span>
            <span>{last?.year}</span>
          </div>
        </div>
      ) : (
        <p className="py-3 text-center text-[10.5px] text-muted-foreground">
          {isRtl ? 'السلسلة الزمنية غير متوفرة في المصدر المفتوح' : 'Time series unavailable in open feed'}
        </p>
      )}

      <div className="flex items-center justify-between gap-2 border-t border-border/50 pt-1.5 text-[9.5px] text-muted-foreground">
        <a
          href={series.sourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-0.5 hover:text-primary hover:underline"
        >
          <span>{series.sourceName}</span>
          <ExternalLink className="h-2.5 w-2.5 rtl:-scale-x-100" aria-hidden="true" />
        </a>
        {series.year && (
          <span dir="ltr" className="font-mono tabular-nums">
            {series.year}
          </span>
        )}
      </div>
    </div>
  );
}

function EquipmentRow({
  item,
  isRtl,
}: {
  item: MilitaryEquipmentItem;
  isRtl: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-2 py-2 text-xs">
      <div className="min-w-0">
        <p className="font-medium text-foreground">{isRtl ? item.labelAr : item.labelEn}</p>
        <p className="text-[10px] text-muted-foreground">
          {item.value !== null
            ? `${item.sourceName}${item.year ? ` · ${item.year}` : ''}`
            : isRtl
              ? 'غير متوفر عبر API مفتوح — راجع المصدر'
              : 'Not available via open API — verify at source'}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        {item.value !== null ? (
          <span dir="ltr" className="font-mono text-xs font-semibold text-foreground tabular-nums">
            {formatNumber(item.value)}
          </span>
        ) : (
          <a
            href={item.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-md border border-border/80 bg-card px-2 py-0.5 text-[10px] font-medium text-primary transition-colors hover:border-primary/50 hover:bg-accent"
          >
            <span>{isRtl ? 'المصدر' : 'Source'}</span>
            <ExternalLink className="h-2.5 w-2.5 rtl:-scale-x-100" aria-hidden="true" />
          </a>
        )}
      </div>
    </div>
  );
}

export function CountryMilitarySection({
  country,
  language,
  defaultOpen = false,
  standalone = false,
}: {
  country: CountryProfile;
  language: 'en' | 'ar';
  defaultOpen?: boolean;
  standalone?: boolean;
}) {
  const isRtl = language === 'ar';
  const [open, setOpen] = useState(standalone || defaultOpen);
  const [branchTab, setBranchTab] = useState<ForcesBranchTab>('land');
  const [showSources, setShowSources] = useState(false);

  const isExpanded = standalone || open;
  const query = useCountryMilitaryQuery(country, language, isExpanded);
  const data = query.data;

  const branchItems =
    data === undefined
      ? []
      : branchTab === 'land'
        ? data.landForces
        : branchTab === 'air'
          ? data.airForces
          : data.navalForces;

  const gfpSourceUrl =
    data?.sources.find((s) => s.id === 'global-firepower')?.url ??
    'https://www.globalfirepower.com/countries-listing.php';

  return (
    <section
      id="country-sec-military"
      className={cn(
        'scroll-mt-3',
        standalone
          ? 'space-y-4'
          : 'overflow-hidden rounded-xl border border-border/85 bg-card/65',
      )}
    >
      {/* Header (flat in standalone tab, collapsible button when embedded) */}
      {standalone ? (
        <div className="flex items-center gap-2.5 border-b border-border/75 pb-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-500/12 text-slate-700 dark:bg-sky-500/15 dark:text-sky-300">
            <Shield className="h-4.5 w-4.5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h3 className="truncate text-sm font-semibold text-foreground">
              {isRtl ? 'المعلومات العسكرية والدفاعية' : 'Military & Defense'}
            </h3>
            <p className="truncate text-[11px] text-muted-foreground">
              World Bank · SIPRI · IISS · Global Firepower
            </p>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-expanded={open}
          className="flex w-full items-center justify-between gap-3 px-3.5 py-3 text-start transition-colors hover:bg-accent/55 cursor-pointer"
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-500/12 text-slate-700 dark:bg-sky-500/15 dark:text-sky-300">
              <Shield className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h3 className="truncate text-xs font-semibold text-foreground">
                {isRtl ? 'المعلومات العسكرية والدفاعية' : 'Military & Defense'}
              </h3>
              <p className="truncate text-[10.5px] text-muted-foreground">
                World Bank · SIPRI · IISS · Global Firepower
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1.5 text-[10.5px] font-medium text-muted-foreground">
            <span className="hidden sm:inline">
              {open ? (isRtl ? 'إخفاء' : 'Collapse') : isRtl ? 'عرض' : 'Expand'}
            </span>
            {open ? (
              <ChevronUp className="h-4 w-4" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-4 w-4" aria-hidden="true" />
            )}
          </div>
        </button>
      )}

      {isExpanded && (
        <div className={cn('space-y-4', standalone ? '' : 'border-t border-border/75 p-3.5')}>
          {/* Transparency Notice */}
          <div className="flex items-start gap-2 rounded-lg border border-border/75 bg-muted/40 px-2.5 py-2 text-[10px] leading-relaxed text-muted-foreground">
            <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
            <p>
              {isRtl
                ? 'تُجلب مؤشرات الإنفاق العسكري والقوات العاملة وتجارة الأسلحة حياً عبر World Bank API (مصادر SIPRI وIISS) مع حفظ مؤقت 24 ساعة. تفاصيل العتاد البري والجوي والبحري غير متاحة عبر API مجاني مفتوح ولا تُعرض بأرقام مختلقة.'
                : 'Defense spending, active personnel & arms transfer series load live from World Bank API (citing SIPRI & IISS) with a 24h cache. Detailed land/air/naval hardware counts lack a free open CORS API and are never fabricated.'}
            </p>
          </div>

          {query.isLoading && (
            <div className="grid grid-cols-2 gap-2">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-20 animate-pulse rounded-xl bg-muted" />
              ))}
            </div>
          )}

          {query.isError && (
            <div className="rounded-lg border border-rose-500/35 bg-rose-500/10 px-3 py-2 text-[11px] text-rose-700 dark:text-rose-300">
              {isRtl
                ? 'تعذّر جلب بيانات الدفاع الحية حالياً. يمكنك المحاولة مجدداً أو زيارة الروابط الرسمية أدناه.'
                : 'Could not load live defense indicators right now. Retry later or check official source links below.'}
            </div>
          )}

          {data && (
            <>
              {/* 1. Key Snapshot Strip */}
              <div className="grid grid-cols-2 gap-2">
                <MilitaryStatCard
                  label={isRtl ? 'الجنود العاملون' : 'Active Personnel'}
                  series={data.manpower.active}
                  isRtl={isRtl}
                />
                <MilitaryStatCard
                  label={isRtl ? 'الإنفاق الدفاعي السنوي' : 'Annual Defense Budget'}
                  series={data.defenseSpending.annualUsd}
                  isRtl={isRtl}
                />
                <MilitaryStatCard
                  label={isRtl ? '% من الناتج المحلي' : '% of GDP'}
                  series={data.defenseSpending.pctGdp}
                  isRtl={isRtl}
                />
                <MilitaryStatCard
                  label={isRtl ? '% من الإنفاق الحكومي' : '% of Gov Spending'}
                  series={data.defenseSpending.pctGovExp}
                  isRtl={isRtl}
                />
              </div>

              {/* 2. Armed Forces Official Entity (Wikidata when indexed) */}
              {data.armedForcesInfo && (
                <div className="rounded-xl border border-border/75 bg-background/45 p-3 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 space-y-0.5">
                      <p className="text-[10px] font-medium text-muted-foreground">
                        {isRtl ? 'القوات المسلحة الرسمية · Wikidata' : 'Official Armed Forces · Wikidata'}
                      </p>
                      <p className="font-semibold text-foreground">{data.armedForcesInfo.name}</p>
                      <p className="text-[10.5px] text-muted-foreground">
                        {[
                          data.armedForcesInfo.inception
                            ? isRtl
                              ? `تأسست ${data.armedForcesInfo.inception}`
                              : `Est. ${data.armedForcesInfo.inception}`
                            : '',
                          data.armedForcesInfo.headquarters ?? '',
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </p>
                    </div>
                    {data.armedForcesInfo.officialWebsite && (
                      <a
                        href={data.armedForcesInfo.officialWebsite}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex shrink-0 items-center gap-1 text-[10.5px] font-medium text-primary hover:underline"
                      >
                        <Globe className="h-3 w-3" aria-hidden="true" />
                        <span>{isRtl ? 'الموقع' : 'Website'}</span>
                      </a>
                    )}
                  </div>
                </div>
              )}

              {/* 3. Manpower Subsection */}
              <div className="space-y-2 border-t border-border/70 pt-3">
                <div className="flex items-center justify-between gap-2 text-xs font-semibold text-foreground">
                  <span className="flex items-center gap-1.5">
                    <Users className="h-3.5 w-3.5 text-sky-500" aria-hidden="true" />
                    <span>{isRtl ? 'القوى البشرية' : 'Manpower'}</span>
                  </span>
                  {data.manpower.laborForceShare.value !== null && (
                    <span dir="ltr" className="font-mono text-[10.5px] font-normal text-muted-foreground tabular-nums">
                      {isRtl
                        ? `${data.manpower.laborForceShare.value.toFixed(2)}% من القوى العاملة`
                        : `${data.manpower.laborForceShare.value.toFixed(2)}% of labor force`}
                    </span>
                  )}
                </div>

                {data.manpower.active.history.length >= 2 && (
                  <div className="rounded-lg border border-border/70 bg-background/45 px-3 py-2">
                    <div className="mb-1 flex items-center justify-between text-[10px] text-muted-foreground">
                      <span>{isRtl ? 'تطور حجم القوات العاملة' : 'Active Force Historical Trend'}</span>
                      <StatusBadge status={data.manpower.active.status} isRtl={isRtl} />
                    </div>
                    <MiniSparkline
                      data={data.manpower.active.history}
                      unit="years"
                      color="#0ea5e9"
                      height={36}
                    />
                    <div
                      dir="ltr"
                      className="mt-0.5 flex items-center justify-between font-mono text-[9.5px] text-muted-foreground tabular-nums"
                    >
                      <span>{data.manpower.active.history[0]?.year}</span>
                      <span>
                        {data.manpower.active.history[data.manpower.active.history.length - 1]?.year}
                      </span>
                    </div>
                  </div>
                )}

                <div className="divide-y divide-border/70 rounded-xl border border-border/75 bg-background/45 px-3">
                  <EquipmentRow item={data.manpower.reserve} isRtl={isRtl} />
                  <EquipmentRow item={data.manpower.paramilitary} isRtl={isRtl} />
                </div>
              </div>

              {/* 4. Defense Spending Trends */}
              <div className="space-y-2 border-t border-border/70 pt-3">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                  <Banknote className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" />
                  <span>{isRtl ? 'الإنفاق الدفاعي واتجاهاته' : 'Defense Spending & Trends'}</span>
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <MilitaryTrendCard
                    label={isRtl ? 'الميزانية السنوية (USD)' : 'Annual Budget (USD)'}
                    series={data.defenseSpending.annualUsd}
                    color="#10b981"
                    isRtl={isRtl}
                    unitOverride="usd"
                  />
                  <MilitaryTrendCard
                    label={isRtl ? 'الإنفاق (% من الناتج المحلي)' : 'Spending (% of GDP)'}
                    series={data.defenseSpending.pctGdp}
                    color="#f59e0b"
                    isRtl={isRtl}
                    unitOverride="percent"
                  />
                </div>
              </div>

              {/* 5. Arms Trade (SIPRI TIV) */}
              <div className="space-y-2 border-t border-border/70 pt-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                    <ArrowLeftRight className="h-3.5 w-3.5 text-indigo-500" aria-hidden="true" />
                    <span>{isRtl ? 'تجارة الأسلحة (SIPRI TIV)' : 'Arms Trade (SIPRI TIV)'}</span>
                  </span>
                  <a
                    href="https://www.sipri.org/databases/armstransfers"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-0.5 text-[10px] font-medium text-primary hover:underline"
                  >
                    <span>SIPRI DB</span>
                    <ExternalLink className="h-2.5 w-2.5 rtl:-scale-x-100" aria-hidden="true" />
                  </a>
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <MilitaryTrendCard
                    label={isRtl ? 'واردات الأسلحة' : 'Arms Imports'}
                    series={data.armsTrade.importsTiv}
                    color="#6366f1"
                    isRtl={isRtl}
                    unitOverride="usd"
                  />
                  <MilitaryTrendCard
                    label={isRtl ? 'صادرات الأسلحة' : 'Arms Exports'}
                    series={data.armsTrade.exportsTiv}
                    color="#14b8a6"
                    isRtl={isRtl}
                    unitOverride="usd"
                  />
                </div>
                <p className="text-[9.5px] leading-relaxed text-muted-foreground">
                  {isRtl
                    ? 'قيمة TIV هي مؤشر حجم نقل الأسلحة وفق منهجية SIPRI بأسعار 1990 الثابتة وليست القيمة المالية التعاقدية.'
                    : 'SIPRI Trend Indicator Values (TIV) measure weapons transfer volume (constant 1990 USD), not contract sale prices.'}
                </p>
              </div>

              {/* 6. Land, Air & Naval Forces Hardware Matrix */}
              <div className="space-y-2 border-t border-border/70 pt-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-foreground">
                    {isRtl ? 'القوات البرية والجوية والبحرية' : 'Land, Air & Naval Forces'}
                  </p>
                  <div className="flex items-center gap-1 rounded-lg border border-border/75 bg-muted/45 p-0.5">
                    {(
                      [
                        {id: 'land', ar: 'برية', en: 'Land', icon: Shield},
                        {id: 'air', ar: 'جوية', en: 'Air', icon: Plane},
                        {id: 'naval', ar: 'بحرية', en: 'Naval', icon: Anchor},
                      ] as const
                    ).map(({id, ar, en, icon: Icon}) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setBranchTab(id)}
                        className={cn(
                          'inline-flex items-center gap-1 rounded-md px-2 py-1 text-[10.5px] font-medium transition-colors cursor-pointer',
                          branchTab === id
                            ? 'bg-card text-foreground shadow-xs'
                            : 'text-muted-foreground hover:text-foreground',
                        )}
                      >
                        <Icon className="h-3 w-3" aria-hidden="true" />
                        <span>{isRtl ? ar : en}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="divide-y divide-border/70 rounded-xl border border-border/75 bg-background/45 px-3">
                  {branchItems.map((item) => (
                    <EquipmentRow key={item.key} item={item} isRtl={isRtl} />
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-0.5 text-[10px]">
                  <a
                    href={gfpSourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                  >
                    <span>
                      {isRtl
                        ? `عرض تفاصيل ${country.nameArabic} في Global Firepower`
                        : `Inspect ${country.nameCommon} on Global Firepower`}
                    </span>
                    <ExternalLink className="h-2.5 w-2.5 rtl:-scale-x-100" aria-hidden="true" />
                  </a>
                </div>
              </div>

              {/* 7. Collapsible Sources & Last-Updated Transparency Panel */}
              <div className="border-t border-border/70 pt-3">
                <button
                  type="button"
                  onClick={() => setShowSources((p) => !p)}
                  className="flex w-full items-center justify-between gap-2 text-[11px] font-medium text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  <span>
                    {isRtl
                      ? `المصادر وحالة البيانات (${data.sources.length})`
                      : `Sources & Data Status (${data.sources.length})`}
                    {data.worldBankLastUpdated ? ` · ${isRtl ? 'آخر تحديث' : 'Updated'} ${data.worldBankLastUpdated}` : ''}
                  </span>
                  {showSources ? (
                    <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                </button>

                {showSources && (
                  <ul className="mt-2 divide-y divide-border/65 rounded-xl border border-border/75 bg-background/45 px-3">
                    {data.sources.map((src) => (
                      <li key={src.id} className="space-y-0.5 py-2 text-[10.5px]">
                        <div className="flex items-center justify-between gap-2">
                          <a
                            href={src.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-semibold text-foreground hover:text-primary hover:underline"
                          >
                            <span>{src.name}</span>
                            <ExternalLink className="h-2.5 w-2.5 shrink-0 rtl:-scale-x-100" aria-hidden="true" />
                          </a>
                          <span
                            className={cn(
                              'shrink-0 text-[9.5px] font-medium',
                              src.status === 'connected'
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-muted-foreground',
                            )}
                          >
                            {src.status === 'connected'
                              ? isRtl
                                ? 'متصل'
                                : 'Live'
                              : src.status === 'reference-only'
                                ? isRtl
                                  ? 'مرجع خارجي'
                                  : 'Reference'
                                : isRtl
                                  ? 'غير متوفر'
                                  : 'Unavailable'}
                          </span>
                        </div>
                        <p className="text-[10px] leading-snug text-muted-foreground">
                          {isRtl ? src.noteAr : src.noteEn}
                        </p>
                        {src.lastUpdated && (
                          <p dir="ltr" className="font-mono text-[9.5px] text-muted-foreground/85">
                            Updated: {src.lastUpdated}
                          </p>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </>
          )}
        </div>
      )}
    </section>
  );
}
