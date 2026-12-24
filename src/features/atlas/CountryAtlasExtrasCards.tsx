import booleanPointInPolygon from '@turf/boolean-point-in-polygon';
import {point} from '@turf/helpers';
import {
  AlertTriangle,
  Anchor,
  Bird,
  BookOpen,
  Building2,
  Compass,
  ExternalLink,
  Landmark,
  MapPin,
  Mountain,
  PawPrint,
  Plane,
  Shield,
  Users,
  Waves,
  Zap,
} from 'lucide-react';
import {useMemo, useState} from 'react';
import {
  useCountryBooksQuery,
  useCountryDemographicsQuery,
  useCountrySymbolsQuery,
  useMajorAirportsQuery,
  useMajorPortsQuery,
  useMajorPowerPlantsQuery,
  useUnescoHeritageQuery,
} from '@/hooks/useAtlasData';
import {cn} from '@/lib/utils/cn';
import {formatNumber} from '@/lib/utils/format';
import type {BookTopicFilter} from '@/services/adapters/books.adapter';
import {getWorldCountriesGeoJson} from '@/services/adapters/world-geography';
import {useAtlasStore} from '@/store/useAtlasStore';
import type {
  AirportFeature,
  CountryProfile,
  PortFeature,
  PowerPlantFeature,
} from '@/types/atlas';

/* -------------------------------------------------------------------------- */
/* 1. National Symbols, Landmarks, Highest Peak, Lowest Point & Rivers        */
/* -------------------------------------------------------------------------- */

export function CountrySymbolsSection({
  country,
  language,
  fallbackCoatOfArms,
  fallbackMotto,
}: {
  country: CountryProfile;
  language: 'en' | 'ar';
  fallbackCoatOfArms?: string | null;
  fallbackMotto?: string | null;
}) {
  const isRtl = language === 'ar';
  const query = useCountrySymbolsQuery(country, language);
  const [failedCoatUrl, setFailedCoatUrl] = useState<string | null>(null);

  const data = query.data;
  const coatUrl = data?.coatOfArmsUrl || fallbackCoatOfArms || null;
  const showCoat = Boolean(coatUrl && coatUrl !== failedCoatUrl);
  const motto = data?.motto || fallbackMotto || null;
  const animal = data?.nationalAnimal || null;
  const bird = data?.nationalBird || null;
  const highestName = data?.highestPeakName || null;
  const highestElev = data?.highestPeakElevM ?? null;
  const lowestName = data?.lowestPointName || null;
  const lowestElev = data?.lowestPointElevM ?? null;
  const rivers = data?.rivers ?? [];

  const hasAny = Boolean(
    showCoat || motto || animal || bird || highestName || lowestName || rivers.length > 0,
  );

  if (!query.isLoading && !hasAny) {
    return null;
  }

  return (
    <section className="space-y-3 border-t border-border/70 pt-4">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="flex items-center gap-1.5 font-semibold text-foreground">
          <Shield className="h-4 w-4 text-amber-500" aria-hidden="true" />
          <span>
            {isRtl
              ? 'الرموز الوطنية والمعالم والأنهار والجبال'
              : 'National Symbols & Natural Landmarks'}
          </span>
        </span>
        <span className="text-[10.5px] text-muted-foreground">Wikidata</span>
      </div>

      {query.isLoading && !hasAny ? (
        <div className="grid grid-cols-2 gap-2">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-14 animate-pulse rounded-xl bg-muted" />
          ))}
        </div>
      ) : (
        <div className="space-y-2.5">
          {(showCoat || motto) && (
            <div className="flex items-center gap-3 rounded-xl border border-border/80 bg-background/50 p-3">
              {showCoat && coatUrl && (
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg border border-border/60 bg-muted/40 p-1.5">
                  <img
                    src={coatUrl}
                    alt={isRtl ? `شعار ${country.nameArabic}` : `${country.nameCommon} coat of arms`}
                    referrerPolicy="no-referrer"
                    onError={() => setFailedCoatUrl(coatUrl)}
                    className="max-h-full max-w-full object-contain"
                  />
                </div>
              )}
              <div className="min-w-0 flex-1 space-y-1">
                {showCoat && (
                  <p className="text-[10.5px] font-medium text-muted-foreground">
                    {isRtl ? 'الشعار الرسمي للدولة' : 'Official Coat of Arms'}
                  </p>
                )}
                {motto && (
                  <p className="text-xs leading-relaxed font-medium text-foreground italic">
                    «{motto}»
                  </p>
                )}
              </div>
            </div>
          )}

          {(animal || bird || highestName || lowestName) && (
            <div className="grid grid-cols-2 gap-2">
              {animal && (
                <div className="rounded-xl border border-border/80 bg-background/50 p-2.5">
                  <p className="flex items-center gap-1 text-[10.5px] text-muted-foreground">
                    <PawPrint className="h-3 w-3 shrink-0 text-amber-500" aria-hidden="true" />
                    <span>{isRtl ? 'الحيوان الوطني' : 'National Animal'}</span>
                  </p>
                  <p className="mt-1 text-xs font-semibold text-foreground">{animal}</p>
                </div>
              )}
              {bird && (
                <div className="rounded-xl border border-border/80 bg-background/50 p-2.5">
                  <p className="flex items-center gap-1 text-[10.5px] text-muted-foreground">
                    <Bird className="h-3 w-3 shrink-0 text-sky-500" aria-hidden="true" />
                    <span>{isRtl ? 'الطائر الوطني' : 'National Bird'}</span>
                  </p>
                  <p className="mt-1 text-xs font-semibold text-foreground">{bird}</p>
                </div>
              )}
              {highestName && (
                <div className="rounded-xl border border-border/80 bg-background/50 p-2.5">
                  <p className="flex items-center gap-1 text-[10.5px] text-muted-foreground">
                    <Mountain className="h-3 w-3 shrink-0 text-emerald-500" aria-hidden="true" />
                    <span>{isRtl ? 'أعلى قمة' : 'Highest Peak'}</span>
                  </p>
                  <p className="mt-1 truncate text-xs font-semibold text-foreground" title={highestName}>
                    {highestName}
                  </p>
                  {highestElev !== null && (
                    <p dir="ltr" className="font-mono text-[10.5px] text-emerald-600 dark:text-emerald-400 tabular-nums">
                      {formatNumber(highestElev)} m
                    </p>
                  )}
                </div>
              )}
              {lowestName && (
                <div className="rounded-xl border border-border/80 bg-background/50 p-2.5">
                  <p className="flex items-center gap-1 text-[10.5px] text-muted-foreground">
                    <Compass className="h-3 w-3 shrink-0 text-indigo-500" aria-hidden="true" />
                    <span>{isRtl ? 'أخفض نقطة' : 'Lowest Point'}</span>
                  </p>
                  <p className="mt-1 truncate text-xs font-semibold text-foreground" title={lowestName}>
                    {lowestName}
                  </p>
                  {lowestElev !== null && (
                    <p dir="ltr" className="font-mono text-[10.5px] text-indigo-600 dark:text-indigo-400 tabular-nums">
                      {formatNumber(lowestElev)} m
                    </p>
                  )}
                </div>
              )}
            </div>
          )}

          {rivers.length > 0 && (
            <div className="rounded-xl border border-border/80 bg-background/50 p-2.5">
              <p className="flex items-center gap-1 text-[10.5px] font-medium text-muted-foreground">
                <Waves className="h-3 w-3 shrink-0 text-cyan-500" aria-hidden="true" />
                <span>{isRtl ? 'أطول الأنهار' : 'Longest Rivers'}</span>
              </p>
              <ul className="mt-1.5 divide-y divide-border/60 text-xs">
                {rivers.map((r) => (
                  <li key={r.name} className="flex items-center justify-between gap-2 py-1">
                    <span className="truncate font-medium text-foreground">{r.name}</span>
                    {r.lengthKm !== null && (
                      <span dir="ltr" className="shrink-0 font-mono text-[11px] text-cyan-600 dark:text-cyan-400 tabular-nums">
                        {formatNumber(r.lengthKm)} km
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. Population & Demographics Breakdown (World Bank)                        */
/* -------------------------------------------------------------------------- */

export function CountryDemographicsSection({
  iso2,
  language,
}: {
  iso2: string;
  language: 'en' | 'ar';
}) {
  const isRtl = language === 'ar';
  const query = useCountryDemographicsQuery(iso2);
  const d = query.data;

  const hasAgeSplit =
    d !== undefined &&
    (d.youthPct !== null || d.workingAgePct !== null || d.seniorPct !== null);

  const normalizedAge = useMemo(() => {
    if (!d || !hasAgeSplit) return null;
    const rawYouth = Math.max(0, d.youthPct ?? 0);
    const rawWorking = Math.max(0, d.workingAgePct ?? 0);
    const rawSenior = Math.max(0, d.seniorPct ?? 0);
    const sum = rawYouth + rawWorking + rawSenior;
    if (sum <= 0) return null;
    const scale = sum > 0 ? 100 / sum : 1;
    return {
      youth: rawYouth,
      working: rawWorking,
      senior: rawSenior,
      youthBar: rawYouth * scale,
      workingBar: rawWorking * scale,
      seniorBar: rawSenior * scale,
    };
  }, [d, hasAgeSplit]);

  const urbanPct = d?.urbanPct !== null && d?.urbanPct !== undefined
    ? Math.max(0, Math.min(100, d.urbanPct))
    : null;
  const ruralPct = urbanPct !== null ? Math.max(0, 100 - urbanPct) : null;

  const hasAny =
    d !== undefined &&
    (d.popGrowthPct !== null ||
      d.lifeExpectancyYrs !== null ||
      d.fertilityRate !== null ||
      urbanPct !== null ||
      normalizedAge !== null);

  if (!query.isLoading && !hasAny) {
    return null;
  }

  return (
    <section className="space-y-3 border-t border-border/70 pt-4">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="flex items-center gap-1.5 font-semibold text-foreground">
          <Users className="h-4 w-4 text-sky-500" aria-hidden="true" />
          <span>{isRtl ? 'السكان والديموغرافيا' : 'Population & Demographics'}</span>
        </span>
        <span dir="ltr" className="font-mono text-[10.5px] text-muted-foreground">
          {d?.year ? `World Bank · ${d.year}` : 'World Bank'}
        </span>
      </div>

      {query.isLoading ? (
        <div className="space-y-2">
          <div className="grid grid-cols-3 gap-2">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-14 animate-pulse rounded-xl bg-muted" />
            ))}
          </div>
          <div className="h-12 animate-pulse rounded-xl bg-muted" />
        </div>
      ) : (
        <div className="space-y-3">
          {/* Core KPI row */}
          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-xl border border-border/80 bg-background/50 p-2.5 text-center">
              <p className="text-[10px] text-muted-foreground">
                {isRtl ? 'النمو السكاني' : 'Pop. Growth'}
              </p>
              <p
                dir="ltr"
                className={cn(
                  'mt-1 font-mono text-sm font-bold tabular-nums',
                  d?.popGrowthPct !== null && d?.popGrowthPct !== undefined
                    ? d.popGrowthPct >= 0
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-rose-600 dark:text-rose-400'
                    : 'text-foreground',
                )}
              >
                {d?.popGrowthPct !== null && d?.popGrowthPct !== undefined
                  ? `${d.popGrowthPct >= 0 ? '+' : ''}${d.popGrowthPct.toFixed(2)}%`
                  : '—'}
              </p>
            </div>
            <div className="rounded-xl border border-border/80 bg-background/50 p-2.5 text-center">
              <p className="text-[10px] text-muted-foreground">
                {isRtl ? 'متوسط العمر المتوقع' : 'Life Expect.'}
              </p>
              <p dir="ltr" className="mt-1 font-mono text-sm font-bold text-foreground tabular-nums">
                {d?.lifeExpectancyYrs !== null && d?.lifeExpectancyYrs !== undefined
                  ? `${d.lifeExpectancyYrs.toFixed(1)}`
                  : '—'}
              </p>
              {d?.lifeExpectancyYrs !== null && d?.lifeExpectancyYrs !== undefined && (
                <p className="text-[9.5px] text-muted-foreground">{isRtl ? 'سنة' : 'years'}</p>
              )}
            </div>
            <div className="rounded-xl border border-border/80 bg-background/50 p-2.5 text-center">
              <p className="text-[10px] text-muted-foreground">
                {isRtl ? 'معدل الخصوبة' : 'Fertility'}
              </p>
              <p dir="ltr" className="mt-1 font-mono text-sm font-bold text-foreground tabular-nums">
                {d?.fertilityRate !== null && d?.fertilityRate !== undefined
                  ? d.fertilityRate.toFixed(2)
                  : '—'}
              </p>
              {d?.fertilityRate !== null && d?.fertilityRate !== undefined && (
                <p className="text-[9.5px] text-muted-foreground">
                  {isRtl ? 'مولود/امرأة' : 'per woman'}
                </p>
              )}
            </div>
          </div>

          {/* Urban vs Rural stacked bar */}
          {urbanPct !== null && ruralPct !== null && (
            <div className="space-y-1.5 rounded-xl border border-border/80 bg-background/50 p-3">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-medium text-foreground">
                  {isRtl ? 'توزيع الحضر والريف' : 'Urban vs. Rural Split'}
                </span>
                <span dir="ltr" className="font-mono text-[10.5px] text-muted-foreground tabular-nums">
                  {urbanPct.toFixed(1)}% / {ruralPct.toFixed(1)}%
                </span>
              </div>
              <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full bg-sky-500 transition-all"
                  style={{width: `${urbanPct}%`}}
                  title={`${isRtl ? 'حضر' : 'Urban'}: ${urbanPct.toFixed(1)}%`}
                />
                <div
                  className="h-full bg-emerald-500 transition-all"
                  style={{width: `${ruralPct}%`}}
                  title={`${isRtl ? 'ريف' : 'Rural'}: ${ruralPct.toFixed(1)}%`}
                />
              </div>
              <div className="flex items-center justify-between text-[10.5px] text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-sky-500" aria-hidden="true" />
                  {isRtl ? `حضر ${urbanPct.toFixed(1)}%` : `Urban ${urbanPct.toFixed(1)}%`}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" aria-hidden="true" />
                  {isRtl ? `ريف ${ruralPct.toFixed(1)}%` : `Rural ${ruralPct.toFixed(1)}%`}
                </span>
              </div>
            </div>
          )}

          {/* Age Structure stacked bar */}
          {normalizedAge && (
            <div className="space-y-1.5 rounded-xl border border-border/80 bg-background/50 p-3">
              <p className="text-[11px] font-medium text-foreground">
                {isRtl ? 'التركيب العمري للسكان' : 'Age Structure'}
              </p>
              <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full bg-amber-400 transition-all"
                  style={{width: `${normalizedAge.youthBar}%`}}
                />
                <div
                  className="h-full bg-indigo-500 transition-all"
                  style={{width: `${normalizedAge.workingBar}%`}}
                />
                <div
                  className="h-full bg-rose-500 transition-all"
                  style={{width: `${normalizedAge.seniorBar}%`}}
                />
              </div>
              <div className="grid grid-cols-3 gap-1 text-[10px] text-muted-foreground">
                <span className="inline-flex items-center gap-1">
                  <span className="h-2 w-2 shrink-0 rounded-full bg-amber-400" aria-hidden="true" />
                  <span className="truncate">
                    {isRtl ? 'شباب 0–14:' : '0–14:'}{' '}
                    <strong dir="ltr" className="font-mono text-foreground tabular-nums">
                      {normalizedAge.youth.toFixed(1)}%
                    </strong>
                  </span>
                </span>
                <span className="inline-flex items-center justify-center gap-1">
                  <span className="h-2 w-2 shrink-0 rounded-full bg-indigo-500" aria-hidden="true" />
                  <span className="truncate">
                    {isRtl ? 'عمل 15–64:' : '15–64:'}{' '}
                    <strong dir="ltr" className="font-mono text-foreground tabular-nums">
                      {normalizedAge.working.toFixed(1)}%
                    </strong>
                  </span>
                </span>
                <span className="inline-flex items-center justify-end gap-1">
                  <span className="h-2 w-2 shrink-0 rounded-full bg-rose-500" aria-hidden="true" />
                  <span className="truncate">
                    {isRtl ? 'كبار 65+:' : '65+:'}{' '}
                    <strong dir="ltr" className="font-mono text-foreground tabular-nums">
                      {normalizedAge.senior.toFixed(1)}%
                    </strong>
                  </span>
                </span>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. UNESCO World Heritage Sites Inside Country                              */
/* -------------------------------------------------------------------------- */

export function CountryHeritageSection({
  country,
  language,
  standalone = false,
}: {
  country: CountryProfile;
  language: 'en' | 'ar';
  standalone?: boolean;
}) {
  const isRtl = language === 'ar';
  const query = useUnescoHeritageQuery(true);
  const setLayer = useAtlasStore((s) => s.setLayer);
  const requestFlyTo = useAtlasStore((s) => s.requestFlyTo);
  const selectHeritage = useAtlasStore((s) => s.selectHeritage);
  const [failedImages, setFailedImages] = useState<Set<string>>(() => new Set());

  const sites = useMemo(() => {
    const code = country.cca2.toUpperCase();
    return (query.data ?? []).filter((site) =>
      site.isoCodes.some((iso) => iso.toUpperCase() === code),
    );
  }, [query.data, country.cca2]);

  if (!query.isLoading && sites.length === 0) {
    if (!standalone) return null;
    return (
      <div className="space-y-2 py-8 text-center">
        <Landmark className="mx-auto h-7 w-7 text-muted-foreground/45" aria-hidden="true" />
        <p className="text-xs font-medium text-foreground">
          {isRtl
            ? 'لا توجد مواقع تراث عالمي مسجلة'
            : 'No UNESCO World Heritage sites listed'}
        </p>
        <p className="mx-auto max-w-[260px] text-[11px] leading-relaxed text-muted-foreground">
          {isRtl
            ? `لم يتم العثور على معالم مدرجة ضمن قائمة اليونسكو لـ ${country.nameArabic} في قاعدة البيانات الحالية.`
            : `No inscribed UNESCO sites were matched for ${country.nameCommon} in the current dataset.`}
        </p>
      </div>
    );
  }

  return (
    <section className={cn('space-y-3', !standalone && 'border-t border-border/70 pt-4')}>
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="flex items-center gap-1.5 font-semibold text-foreground">
          <Landmark className="h-4 w-4 text-amber-500" aria-hidden="true" />
          <span>{isRtl ? 'مواقع التراث العالمي (UNESCO)' : 'UNESCO World Heritage Sites'}</span>
        </span>
        <span dir="ltr" className="font-mono text-[10.5px] text-muted-foreground tabular-nums">
          {query.isLoading ? '…' : sites.length}
        </span>
      </div>

      {query.isLoading ? (
        <div className="space-y-2">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-20 animate-pulse rounded-xl bg-muted" />
          ))}
        </div>
      ) : (
        <ul
          className={cn(
            'space-y-2.5',
            !standalone && 'saqr-scroll max-h-80 overflow-y-auto pe-1',
          )}
        >
          {sites.map((site) => {
            const title = (isRtl && site.nameAr) || site.nameEn;
            const desc = (isRtl && site.descriptionAr) || site.descriptionEn || '';
            const showImg = Boolean(site.imageUrl && !failedImages.has(site.id));
            return (
              <li
                key={site.id}
                className="flex gap-2.5 rounded-xl border border-border/80 bg-background/50 p-2.5"
              >
                <div className="flex h-16 w-20 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border/60 bg-muted/50 text-amber-500/70">
                  {showImg && site.imageUrl ? (
                    <img
                      src={site.imageUrl}
                      alt={title}
                      referrerPolicy="no-referrer"
                      loading="lazy"
                      onError={() =>
                        setFailedImages((prev) => {
                          const next = new Set(prev);
                          next.add(site.id);
                          return next;
                        })
                      }
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <Landmark className="h-6 w-6" aria-hidden="true" />
                  )}
                </div>

                <div className="flex min-w-0 flex-1 flex-col justify-between gap-1.5">
                  <div>
                    <div className="flex items-start justify-between gap-1.5">
                      <h4 className="line-clamp-1 text-xs font-semibold text-foreground" title={title}>
                        {title}
                      </h4>
                      {site.dateInscribed && (
                        <span
                          dir="ltr"
                          className="shrink-0 font-mono text-[10px] text-muted-foreground tabular-nums"
                        >
                          {site.dateInscribed.slice(0, 4)}
                        </span>
                      )}
                    </div>
                    {site.danger && (
                      <p className="mt-0.5 inline-flex items-center gap-1 text-[10px] font-semibold text-rose-600 dark:text-rose-400">
                        <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden="true" />
                        <span>{isRtl ? 'مهدد بالخطر' : 'In Danger'}</span>
                      </p>
                    )}
                    {desc && (
                      <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-muted-foreground">
                        {desc}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        setLayer('heritage', true);
                        requestFlyTo(site.lon, site.lat, 8.5);
                        selectHeritage(site);
                      }}
                      className="inline-flex items-center gap-1 rounded-md border border-amber-500/35 bg-amber-500/10 px-2 py-1 text-[10.5px] font-semibold text-amber-700 transition-colors hover:bg-amber-500/20 dark:text-amber-300 cursor-pointer"
                    >
                      <MapPin className="h-3 w-3" aria-hidden="true" />
                      <span>{isRtl ? 'على الخريطة' : 'On Map'}</span>
                    </button>
                    {site.url && (
                      <a
                        href={site.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-[10.5px] font-medium text-primary hover:underline"
                      >
                        <span>UNESCO</span>
                        <ExternalLink className="h-2.5 w-2.5 rtl:-scale-x-100" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* 4. Airports, Seaports & Power Plants Inside Country                        */
/* -------------------------------------------------------------------------- */

type InfraTab = 'all' | 'airports' | 'ports' | 'power';

type InfraListItem =
  | {kind: 'airports'; key: string; label: string; sub: string; data: AirportFeature}
  | {kind: 'ports'; key: string; label: string; sub: string; data: PortFeature}
  | {kind: 'power'; key: string; label: string; sub: string; data: PowerPlantFeature};

export function CountryInfrastructureSection({
  country,
  language,
  standalone = false,
}: {
  country: CountryProfile;
  language: 'en' | 'ar';
  standalone?: boolean;
}) {
  const isRtl = language === 'ar';
  const [filter, setFilter] = useState<InfraTab>('all');
  const airportsQuery = useMajorAirportsQuery(true);
  const portsQuery = useMajorPortsQuery(true);
  const powerQuery = useMajorPowerPlantsQuery(true);

  const setLayer = useAtlasStore((s) => s.setLayer);
  const requestFlyTo = useAtlasStore((s) => s.requestFlyTo);
  const selectAirport = useAtlasStore((s) => s.selectAirport);
  const selectPort = useAtlasStore((s) => s.selectPort);
  const selectPowerPlant = useAtlasStore((s) => s.selectPowerPlant);

  const countryPolygon = useMemo(() => {
    const fc = getWorldCountriesGeoJson();
    const padded = country.ccn3 ? country.ccn3.padStart(3, '0') : '';
    const nameKey = country.nameCommon.toLowerCase();
    return (
      fc.features.find((f) => padded && f.id === padded) ??
      fc.features.find((f) => f.properties.name.toLowerCase() === nameKey) ??
      null
    );
  }, [country.ccn3, country.nameCommon]);

  const {airports, ports, plants} = useMemo(() => {
    const poly = countryPolygon as unknown as GeoJSON.Feature<
      GeoJSON.Polygon | GeoJSON.MultiPolygon
    > | null;
    const isInside = (lon: number, lat: number) => {
      if (!poly) return false;
      try {
        return booleanPointInPolygon(point([lon, lat]), poly);
      } catch {
        return false;
      }
    };

    const matchedAirports = poly
      ? (airportsQuery.data ?? [])
          .filter((a) => isInside(a.lon, a.lat))
          .sort((a, b) => a.scalerank - b.scalerank)
      : [];

    const matchedPorts = poly
      ? (portsQuery.data ?? [])
          .filter((p) => isInside(p.lon, p.lat))
          .sort((a, b) => a.scalerank - b.scalerank)
      : [];

    const cca3 = country.cca3.toUpperCase();
    const matchedPlants = (powerQuery.data ?? [])
      .filter(
        (p) =>
          (p.countryCode && p.countryCode.toUpperCase() === cca3) ||
          (poly ? isInside(p.lon, p.lat) : false),
      )
      .sort((a, b) => b.capacityMw - a.capacityMw);

    return {
      airports: matchedAirports,
      ports: matchedPorts,
      plants: matchedPlants,
    };
  }, [airportsQuery.data, portsQuery.data, powerQuery.data, countryPolygon, country.cca3]);

  const loading = airportsQuery.isLoading || portsQuery.isLoading || powerQuery.isLoading;
  const totalCount = airports.length + ports.length + plants.length;

  const items = useMemo<InfraListItem[]>(() => {
    const list: InfraListItem[] = [];
    if (filter === 'all' || filter === 'airports') {
      for (const a of airports) {
        list.push({
          kind: 'airports',
          key: `ap-${a.id}`,
          label: a.name,
          sub: [a.iata, a.icao, a.type].filter(Boolean).join(' · '),
          data: a,
        });
      }
    }
    if (filter === 'all' || filter === 'ports') {
      for (const p of ports) {
        list.push({
          kind: 'ports',
          key: `pt-${p.id}`,
          label: p.name,
          sub: isRtl ? 'ميناء بحري رئيسي' : 'Major seaport',
          data: p,
        });
      }
    }
    if (filter === 'all' || filter === 'power') {
      for (const pl of plants) {
        list.push({
          kind: 'power',
          key: `pw-${pl.id}`,
          label: pl.name,
          sub: `${pl.primaryFuel} · ${formatNumber(Math.round(pl.capacityMw))} MW`,
          data: pl,
        });
      }
    }
    return list;
  }, [airports, ports, plants, filter, isRtl]);

  if (!loading && totalCount === 0) {
    if (!standalone) return null;
    return (
      <div className="space-y-2 py-8 text-center">
        <Building2 className="mx-auto h-7 w-7 text-muted-foreground/45" aria-hidden="true" />
        <p className="text-xs font-medium text-foreground">
          {isRtl
            ? 'لا توجد منشآت كبرى مطابقة'
            : 'No major infrastructure found'}
        </p>
        <p className="mx-auto max-w-[260px] text-[11px] leading-relaxed text-muted-foreground">
          {isRtl
            ? `لم يتم العثور على مطارات أو موانئ أو محطات طاقة كبرى داخل حدود ${country.nameArabic} في الطبقات المفتوحة الحالية.`
            : `No major airports, seaports, or power plants were matched inside ${country.nameCommon}.`}
        </p>
      </div>
    );
  }

  const handleOpenItem = (item: InfraListItem) => {
    if (item.kind === 'airports') {
      setLayer('airports', true);
      requestFlyTo(item.data.lon, item.data.lat, 8.5);
      selectAirport(item.data);
    } else if (item.kind === 'ports') {
      setLayer('ports', true);
      requestFlyTo(item.data.lon, item.data.lat, 8.5);
      selectPort(item.data);
    } else {
      setLayer('powerPlants', true);
      requestFlyTo(item.data.lon, item.data.lat, 8.5);
      selectPowerPlant(item.data);
    }
  };

  const tabOptions: Array<{id: InfraTab; label: string; count: number}> = [
    {id: 'all', label: isRtl ? 'الكل' : 'All', count: totalCount},
    {id: 'airports', label: isRtl ? 'مطارات' : 'Airports', count: airports.length},
    {id: 'ports', label: isRtl ? 'موانئ' : 'Ports', count: ports.length},
    {id: 'power', label: isRtl ? 'طاقة' : 'Power', count: plants.length},
  ];

  return (
    <section className={cn('space-y-3', !standalone && 'border-t border-border/70 pt-4')}>
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="flex items-center gap-1.5 font-semibold text-foreground">
          <Building2 className="h-4 w-4 text-cyan-500" aria-hidden="true" />
          <span>
            {isRtl ? 'المطارات والموانئ ومحطات الطاقة' : 'Airports, Ports & Power Plants'}
          </span>
        </span>
        <span dir="ltr" className="font-mono text-[10.5px] text-muted-foreground tabular-nums">
          {loading ? '…' : totalCount}
        </span>
      </div>

      {/* Filter buttons */}
      <div className="flex flex-wrap gap-1">
        {tabOptions.map((opt) => {
          if (opt.id !== 'all' && opt.count === 0) return null;
          const active = filter === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => setFilter(opt.id)}
              className={cn(
                'inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[10.5px] font-medium transition-colors cursor-pointer',
                active
                  ? 'border-primary/50 bg-primary/12 text-primary'
                  : 'border-border/70 bg-background/40 text-muted-foreground hover:bg-accent hover:text-foreground',
              )}
            >
              <span>{opt.label}</span>
              <span dir="ltr" className="font-mono text-[10px] opacity-80 tabular-nums">
                {opt.count}
              </span>
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="space-y-1.5">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-11 animate-pulse rounded-lg bg-muted" />
          ))}
        </div>
      ) : (
        <ul
          className={cn(
            'divide-y divide-border/70 rounded-xl border border-border/80 bg-background/45',
            !standalone && 'saqr-scroll max-h-60 overflow-y-auto',
          )}
        >
          {items.slice(0, 60).map((item) => (
            <li key={item.key}>
              <button
                type="button"
                onClick={() => handleOpenItem(item)}
                className="flex w-full items-center justify-between gap-2 px-3 py-2 text-start text-xs transition-colors hover:bg-accent/70 cursor-pointer"
              >
                <div className="flex min-w-0 items-center gap-2">
                  {item.kind === 'airports' ? (
                    <Plane className="h-3.5 w-3.5 shrink-0 text-sky-500" aria-hidden="true" />
                  ) : item.kind === 'ports' ? (
                    <Anchor className="h-3.5 w-3.5 shrink-0 text-teal-500" aria-hidden="true" />
                  ) : (
                    <Zap className="h-3.5 w-3.5 shrink-0 text-amber-500" aria-hidden="true" />
                  )}
                  <div className="min-w-0">
                    <p className="truncate font-medium text-foreground">{item.label}</p>
                    <p className="truncate text-[10.5px] text-muted-foreground">{item.sub}</p>
                  </div>
                </div>
                <MapPin className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* 5. Books & Literature About the Country (Open Library API)                 */
/* -------------------------------------------------------------------------- */

export function CountryBooksSection({
  country,
  language,
  standalone = false,
}: {
  country: CountryProfile;
  language: 'en' | 'ar';
  standalone?: boolean;
}) {
  const isRtl = language === 'ar';
  const [topic, setTopic] = useState<BookTopicFilter>('all');
  const [failedCovers, setFailedCovers] = useState<Set<string>>(() => new Set());
  const query = useCountryBooksQuery(country, topic);
  const books = query.data ?? [];

  const topics: Array<{id: BookTopicFilter; label: string}> = [
    {id: 'all', label: isRtl ? 'الكل' : 'All'},
    {id: 'history', label: isRtl ? 'تاريخ' : 'History'},
    {id: 'travel', label: isRtl ? 'رحلات' : 'Travel'},
    {id: 'literature', label: isRtl ? 'أدب' : 'Literature'},
  ];

  return (
    <section
      className={cn(
        'space-y-4',
        !standalone && 'border-t border-border/70 pt-4',
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="space-y-0.5">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <BookOpen className="h-4 w-4 text-indigo-500" aria-hidden="true" />
            <span>
              {isRtl ? 'الكتب والمؤلفات عن الدولة' : 'Books & Literature'}
            </span>
          </h3>
          {standalone && (
            <p className="text-xs text-muted-foreground">
              {isRtl
                ? `مختارات من كتب التاريخ والرحلات والأدب حول ${country.nameArabic}`
                : `Curated history, travel, and literature titles about ${country.nameCommon}`}
            </p>
          )}
        </div>
        <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
          <span>Open Library</span>
          {!query.isLoading && books.length > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span dir="ltr" className="font-mono tabular-nums">
                {books.length}
              </span>
            </>
          )}
        </div>
      </div>

      {/* Segmented Topic Switcher */}
      <div
        role="group"
        aria-label={isRtl ? 'تصنيف الكتب' : 'Book topics'}
        className="grid grid-cols-4 gap-1 rounded-lg border border-border/80 bg-muted/45 p-1"
      >
        {topics.map((t) => {
          const active = topic === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTopic(t.id)}
              aria-pressed={active}
              className={cn(
                'rounded-md px-2 py-1.5 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer',
                active
                  ? 'bg-card text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {query.isLoading && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-xl bg-muted/70" />
          ))}
        </div>
      )}

      {!query.isLoading && query.isError && (
        <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-border/80 bg-muted/25 px-4 py-8 text-center">
          <BookOpen className="h-6 w-6 text-muted-foreground/60" aria-hidden="true" />
          <p className="text-xs font-medium text-foreground">
            {isRtl
              ? 'تعذر الاتصال بمكتبة Open Library مؤقتاً'
              : 'Unable to reach Open Library right now'}
          </p>
          <button
            type="button"
            onClick={() => void query.refetch()}
            className="text-xs font-semibold text-primary hover:underline cursor-pointer"
          >
            {isRtl ? 'إعادة المحاولة' : 'Try again'}
          </button>
        </div>
      )}

      {!query.isLoading && !query.isError && books.length === 0 && (
        <div className="flex flex-col items-center justify-center gap-1.5 rounded-xl border border-border/80 bg-muted/25 px-4 py-8 text-center">
          <BookOpen className="h-6 w-6 text-muted-foreground/60" aria-hidden="true" />
          <p className="text-xs text-muted-foreground">
            {isRtl
              ? 'لم يتم العثور على كتب مطابقة لهذا التصنيف.'
              : 'No matching books found for this topic.'}
          </p>
        </div>
      )}

      {!query.isLoading && books.length > 0 && (
        <div
          className={cn(
            'grid grid-cols-1 gap-2.5 sm:grid-cols-2',
            !standalone && 'saqr-scroll max-h-80 overflow-y-auto pe-1',
          )}
        >
          {books.map((book) => {
            const showCover = Boolean(book.coverUrl && !failedCovers.has(book.id));
            return (
              <a
                key={book.id}
                href={book.url}
                target="_blank"
                rel="noreferrer"
                className="group flex gap-3 rounded-xl border border-border/80 bg-background/55 p-2.5 transition-colors hover:border-indigo-500/45 hover:bg-accent/55"
              >
                <div
                  className={cn(
                    'flex shrink-0 items-center justify-center overflow-hidden rounded-md border border-border/70 bg-muted/60 text-indigo-500/70',
                    standalone ? 'h-24 w-16' : 'h-20 w-14',
                  )}
                >
                  {showCover && book.coverUrl ? (
                    <img
                      src={book.coverUrl}
                      alt={book.title}
                      referrerPolicy="no-referrer"
                      loading="lazy"
                      onError={() =>
                        setFailedCovers((prev) => {
                          const next = new Set(prev);
                          next.add(book.id);
                          return next;
                        })
                      }
                      className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                    />
                  ) : (
                    <BookOpen className="h-5 w-5" aria-hidden="true" />
                  )}
                </div>
                <div className="flex min-w-0 flex-1 flex-col justify-between py-0.5">
                  <div className="min-w-0 space-y-1">
                    <h4
                      dir="auto"
                      className="line-clamp-2 text-xs leading-snug font-semibold text-foreground transition-colors group-hover:text-primary"
                    >
                      {book.title}
                    </h4>
                    {book.author && (
                      <p dir="auto" className="truncate text-[11px] text-muted-foreground">
                        {book.author}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-1.5 text-[10.5px] text-muted-foreground">
                    <span dir="ltr" className="font-mono tabular-nums">
                      {book.firstPublishYear ?? '—'}
                    </span>
                    <span className="inline-flex items-center gap-1 font-medium text-foreground/75 transition-colors group-hover:text-primary">
                      <span>{isRtl ? 'فتح' : 'Open'}</span>
                      <ExternalLink
                        className="h-3 w-3 shrink-0 rtl:-scale-x-100"
                        aria-hidden="true"
                      />
                    </span>
                  </div>
                </div>
              </a>
            );
          })}
        </div>
      )}

      {standalone && (
        <p className="text-[11px] text-muted-foreground">
          {isRtl
            ? 'المصدر: قاعدة بيانات Open Library المفتوحة (بدون مفتاح API).'
            : 'Source: Open Library open catalog (no API key required).'}
        </p>
      )}
    </section>
  );
}
