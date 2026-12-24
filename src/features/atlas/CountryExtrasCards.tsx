import {
  BookOpen,
  CalendarDays,
  CarFront,
  Droplets,
  ExternalLink,
  GraduationCap,
  HeartPulse,
  History,
  PhoneCall,
  Plug,
  Search,
  ShieldAlert,
  Sparkles,
  University,
  Zap,
} from 'lucide-react';
import {useMemo, useState} from 'react';
import {Input} from '@/components/ui/input';
import {
  useCountryHealthEducationQuery,
  useCountryMonthlyClimateQuery,
  useCountryTimelineQuery,
  useCountryUniversitiesQuery,
} from '@/hooks/useAtlasData';
import {buildVisaPolicyUrl, getTravelEssentials} from '@/lib/data/travel-essentials';
import {cn} from '@/lib/utils/cn';
import type {CountryProfile, HealthEducationMetric} from '@/types/atlas';

const MONTH_NAMES_AR = [
  'ينا',
  'فبر',
  'مار',
  'أبر',
  'ماي',
  'يون',
  'يول',
  'أغس',
  'سبت',
  'أكت',
  'نوف',
  'ديس',
];

const MONTH_NAMES_EN = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

export function CountryTravelEssentialsCard({
  country,
  drivingSide,
  language,
}: {
  country: CountryProfile;
  drivingSide?: string | null;
  language: 'en' | 'ar';
}) {
  const isRtl = language === 'ar';
  const info = getTravelEssentials(country.cca2);
  const visaUrl = buildVisaPolicyUrl(country.nameCommon);

  return (
    <section className="space-y-3 rounded-xl border border-sky-500/25 bg-gradient-to-br from-sky-500/[0.08] via-transparent to-transparent p-3.5">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="flex items-center gap-1.5 font-semibold text-foreground">
          <Plug className="h-4 w-4 text-sky-600 dark:text-sky-400" aria-hidden="true" />
          <span>{isRtl ? 'معلومات السفر العملية والفيزا' : 'Practical Travel Essentials'}</span>
        </span>
        <a
          href={visaUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline"
        >
          <span>{isRtl ? 'سياسة الفيزا' : 'Visa Policy'}</span>
          <ExternalLink className="h-3 w-3 rtl:-scale-x-100" aria-hidden="true" />
        </a>
      </div>

      <div className="grid grid-cols-2 gap-2 text-xs">
        <div className="rounded-lg border border-border/70 bg-card/75 p-2.5">
          <p className="flex items-center gap-1 text-[10.5px] text-muted-foreground">
            <Plug className="h-3 w-3 text-amber-500" aria-hidden="true" />
            {isRtl ? 'القابس الكهربائي' : 'Power Plugs'}
          </p>
          <p dir="ltr" className="mt-1 font-mono text-sm font-bold text-foreground">
            {info ? info.plugTypes.join(' · ') : '—'}
          </p>
        </div>

        <div className="rounded-lg border border-border/70 bg-card/75 p-2.5">
          <p className="flex items-center gap-1 text-[10.5px] text-muted-foreground">
            <Zap className="h-3 w-3 text-sky-500" aria-hidden="true" />
            {isRtl ? 'الجهد والتردد' : 'Voltage / Freq'}
          </p>
          <p dir="ltr" className="mt-1 font-mono text-xs font-bold text-foreground">
            {info ? `${info.voltage} · ${info.frequencyHz}` : '—'}
          </p>
        </div>

        <div className="rounded-lg border border-border/70 bg-card/75 p-2.5">
          <p className="flex items-center gap-1 text-[10.5px] text-muted-foreground">
            <PhoneCall className="h-3 w-3 text-emerald-500" aria-hidden="true" />
            {isRtl ? 'كود الهاتف' : 'Calling Code'}
          </p>
          <p dir="ltr" className="mt-1 font-mono text-sm font-bold text-foreground tabular-nums">
            {country.callingCodes.join(', ') || '—'}
          </p>
        </div>

        <div className="rounded-lg border border-border/70 bg-card/75 p-2.5">
          <p className="flex items-center gap-1 text-[10.5px] text-muted-foreground">
            <CarFront className="h-3 w-3 text-cyan-500" aria-hidden="true" />
            {isRtl ? 'جهة القيادة' : 'Driving Side'}
          </p>
          <p className="mt-1 text-xs font-bold text-foreground">{drivingSide || '—'}</p>
        </div>
      </div>

      {info && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 border-t border-border/60 pt-2.5 text-[11px]">
          <span className="inline-flex items-center gap-1 font-semibold text-rose-600 dark:text-rose-400">
            <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
            {isRtl ? 'أرقام الطوارئ:' : 'Emergency:'}
          </span>
          {info.emergency.unified ? (
            <span dir="ltr" className="font-mono font-bold text-foreground">
              {info.emergency.unified} ({isRtl ? 'موحد' : 'Unified'})
            </span>
          ) : null}
          {info.emergency.police && info.emergency.police !== info.emergency.unified && (
            <span className="text-muted-foreground">
              {isRtl ? 'شرطة' : 'Police'}:{' '}
              <strong dir="ltr" className="font-mono text-foreground">
                {info.emergency.police}
              </strong>
            </span>
          )}
          {info.emergency.ambulance && info.emergency.ambulance !== info.emergency.unified && (
            <span className="text-muted-foreground">
              {isRtl ? 'إسعاف' : 'Ambulance'}:{' '}
              <strong dir="ltr" className="font-mono text-foreground">
                {info.emergency.ambulance}
              </strong>
            </span>
          )}
          {info.emergency.fire && info.emergency.fire !== info.emergency.unified && (
            <span className="text-muted-foreground">
              {isRtl ? 'إطفاء' : 'Fire'}:{' '}
              <strong dir="ltr" className="font-mono text-foreground">
                {info.emergency.fire}
              </strong>
            </span>
          )}
        </div>
      )}

      <p className="text-[10.5px] leading-relaxed text-muted-foreground">
        {isRtl
          ? 'تحقق من متطلبات التأشيرة الرسمية الحديثة عبر رابط سياسة الفيزا الموثق أعلاه قبل السفر.'
          : 'Check official visa requirements via the Wikipedia visa policy reference linked above before traveling.'}
      </p>
    </section>
  );
}

export function CountryMonthlyClimateCard({
  country,
  language,
}: {
  country: CountryProfile;
  language: 'en' | 'ar';
}) {
  const isRtl = language === 'ar';
  const query = useCountryMonthlyClimateQuery(country);
  const months = query.data ?? [];
  const monthNames = isRtl ? MONTH_NAMES_AR : MONTH_NAMES_EN;

  const {maxTemp, minTemp, maxRain, bestMonthLabels} = useMemo(() => {
    if (months.length === 0) {
      return {maxTemp: 40, minTemp: 0, maxRain: 100, bestMonthLabels: [] as string[]};
    }
    const maxT = Math.max(...months.map((m) => m.avgMaxC), 10);
    const minT = Math.min(...months.map((m) => m.avgMinC), 0);
    const maxR = Math.max(...months.map((m) => m.totalPrecipMm), 20);
    const best = months.filter((m) => m.isBestMonth).map((m) => monthNames[m.month - 1]);
    return {maxTemp: maxT, minTemp: minT, maxRain: maxR, bestMonthLabels: best};
  }, [months, monthNames]);

  const tempRange = Math.max(maxTemp - minTemp, 5);

  return (
    <section className="space-y-3 rounded-xl border border-border/80 bg-card/65 p-3.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
          <CalendarDays className="h-4 w-4 text-emerald-500" aria-hidden="true" />
          <span>{isRtl ? 'المناخ الشهري وأفضل وقت للزيارة' : 'Monthly Climate & Best Time to Visit'}</span>
        </div>
        <span dir="ltr" className="font-mono text-[10px] text-muted-foreground">
          2025
        </span>
      </div>

      {query.isLoading && (
        <div className="grid grid-cols-6 gap-1.5 sm:grid-cols-12">
          {Array.from({length: 12}).map((_, idx) => (
            <div key={idx} className="h-24 animate-pulse rounded-md bg-muted" />
          ))}
        </div>
      )}

      {!query.isLoading && months.length > 0 && (
        <>
          {bestMonthLabels.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/[0.09] px-3 py-2 text-xs">
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              <span className="font-medium text-foreground">
                {isRtl ? 'الأشهر الأنسب للزيارة:' : 'Best months to visit:'}
              </span>
              <span className="font-semibold text-emerald-700 dark:text-emerald-300">
                {bestMonthLabels.join(isRtl ? '، ' : ', ')}
              </span>
            </div>
          )}

          {/* 12-Month Temperature Range + Rain Bars */}
          <div className="grid grid-cols-6 gap-1.5 sm:grid-cols-12">
            {months.map((m) => {
              const barBottomPct = ((m.avgMinC - minTemp) / tempRange) * 100;
              const barHeightPct = Math.max(((m.avgMaxC - m.avgMinC) / tempRange) * 100, 12);
              const rainPct = Math.min((m.totalPrecipMm / maxRain) * 100, 100);
              return (
                <div
                  key={m.month}
                  title={`${monthNames[m.month - 1]}: ${m.avgMinC}°C–${m.avgMaxC}°C · ${m.totalPrecipMm} mm`}
                  className={cn(
                    'flex flex-col items-center rounded-lg border px-1 py-1.5 text-center',
                    m.isBestMonth
                      ? 'border-emerald-500/45 bg-emerald-500/[0.08]'
                      : 'border-border/60 bg-background/45',
                  )}
                >
                  <span dir="ltr" className="font-mono text-[9.5px] font-semibold text-foreground tabular-nums">
                    {Math.round(m.avgMaxC)}°
                  </span>

                  <div className="relative my-1 h-14 w-2.5 overflow-hidden rounded-full bg-muted/80">
                    <div
                      className={cn(
                        'absolute inset-x-0 rounded-full',
                        m.isBestMonth
                          ? 'bg-gradient-to-t from-emerald-500 to-amber-400'
                          : 'bg-gradient-to-t from-sky-500 to-amber-500',
                      )}
                      style={{
                        bottom: `${barBottomPct}%`,
                        height: `${Math.min(barHeightPct, 100 - barBottomPct)}%`,
                      }}
                    />
                  </div>

                  <span dir="ltr" className="font-mono text-[9px] text-muted-foreground tabular-nums">
                    {Math.round(m.avgMinC)}°
                  </span>

                  <div className="mt-1 flex h-1 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full bg-sky-500/80"
                      style={{width: `${rainPct}%`}}
                    />
                  </div>

                  <span className="mt-1 text-[9.5px] font-medium text-foreground/85">
                    {monthNames[m.month - 1]}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-between gap-2 text-[10px] text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <Droplets className="h-3 w-3 text-sky-500" aria-hidden="true" />
              {isRtl ? 'الشريط الأزرق: إجمالي الهطول الشهري (مم)' : 'Blue bar: monthly rainfall (mm)'}
            </span>
            <span>Open-Meteo Archive</span>
          </div>
        </>
      )}
    </section>
  );
}

const HEALTH_EDU_LABELS: Record<
  HealthEducationMetric['id'],
  {ar: string; en: string; isHealth: boolean}
> = {
  literacy: {ar: 'نسبة الإلمام بالقراءة والكتابة', en: 'Adult Literacy Rate', isHealth: false},
  schoolEnrollment: {ar: 'الالتحاق بالتعليم الثانوي', en: 'Secondary Enrollment', isHealth: false},
  physicians: {ar: 'الأطباء لكل 1,000 نسمة', en: 'Physicians per 1,000', isHealth: true},
  hospitalBeds: {ar: 'أسرّة المستشفيات لكل 1,000', en: 'Hospital Beds per 1,000', isHealth: true},
  healthExpenditure: {ar: 'الإنفاق الصحي (% من الناتج)', en: 'Health Spend (% GDP)', isHealth: true},
};

export function CountryEducationHealthCard({
  iso2,
  language,
}: {
  iso2: string;
  language: 'en' | 'ar';
}) {
  const isRtl = language === 'ar';
  const query = useCountryHealthEducationQuery(iso2);
  const metrics = query.data ?? [];

  return (
    <section className="space-y-2.5 border-t border-border/70 pt-4">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="flex items-center gap-1.5 font-semibold text-foreground">
          <HeartPulse className="h-4 w-4 text-rose-500" aria-hidden="true" />
          <span>{isRtl ? 'مؤشرات التعليم والصحة' : 'Education & Health Indicators'}</span>
        </span>
        <span className="text-[10.5px] text-muted-foreground">World Bank</span>
      </div>

      {query.isLoading && (
        <div className="grid grid-cols-2 gap-2">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-14 animate-pulse rounded-xl bg-muted" />
          ))}
        </div>
      )}

      {!query.isLoading && (
        <div className="grid grid-cols-2 gap-2">
          {metrics.map((m) => {
            const meta = HEALTH_EDU_LABELS[m.id];
            const formatted =
              m.value === null
                ? '—'
                : m.unit === 'percent'
                  ? `${m.value.toFixed(1)}%`
                  : m.value.toFixed(2);
            return (
              <div
                key={m.id}
                className="rounded-xl border border-border/80 bg-background/50 p-3"
              >
                <p className="flex items-center gap-1 text-[10.5px] text-muted-foreground">
                  {meta.isHealth ? (
                    <HeartPulse className="h-3 w-3 shrink-0 text-rose-500" aria-hidden="true" />
                  ) : (
                    <BookOpen className="h-3 w-3 shrink-0 text-indigo-500" aria-hidden="true" />
                  )}
                  <span className="truncate">{isRtl ? meta.ar : meta.en}</span>
                </p>
                <div className="mt-1 flex items-baseline justify-between gap-2">
                  <p dir="ltr" className="font-mono text-sm font-bold text-foreground tabular-nums">
                    {formatted}
                  </p>
                  <span dir="ltr" className="font-mono text-[10px] text-muted-foreground">
                    {m.year ?? '—'}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

export function CountryUniversitiesCard({
  iso2,
  language,
}: {
  iso2: string;
  language: 'en' | 'ar';
}) {
  const isRtl = language === 'ar';
  const query = useCountryUniversitiesQuery(iso2);
  const [search, setSearch] = useState('');

  const universities = query.data ?? [];
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return universities;
    return universities.filter(
      (u) =>
        u.name.toLowerCase().includes(q) ||
        (u.stateProvince?.toLowerCase().includes(q) ?? false) ||
        (u.domain?.toLowerCase().includes(q) ?? false),
    );
  }, [universities, search]);

  return (
    <section className="space-y-2.5 border-t border-border/70 pt-4">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="flex items-center gap-1.5 font-semibold text-foreground">
          <GraduationCap className="h-4 w-4 text-sky-500" aria-hidden="true" />
          <span>{isRtl ? 'الجامعات والمؤسسات الكبرى' : 'Universities & Institutions'}</span>
        </span>
        <span dir="ltr" className="font-mono text-[10.5px] text-muted-foreground tabular-nums">
          {query.isLoading ? '…' : universities.length}
        </span>
      </div>

      {universities.length > 5 && (
        <div className="relative">
          <Search
            className="pointer-events-none absolute start-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={isRtl ? 'ابحث باسم الجامعة أو المدينة…' : 'Search university or province…'}
            className="h-8 ps-8 text-xs"
          />
        </div>
      )}

      {query.isLoading && (
        <p className="py-3 text-center text-xs text-muted-foreground">
          {isRtl ? 'جارٍ تحميل دليل الجامعات…' : 'Loading universities directory…'}
        </p>
      )}

      {!query.isLoading && filtered.length === 0 && (
        <p className="rounded-xl border border-border/70 bg-muted/30 p-3 text-xs text-muted-foreground">
          {isRtl
            ? 'لا توجد جامعات مطابقة في دليل Hipolabs حالياً.'
            : 'No matching universities found in the Hipolabs directory.'}
        </p>
      )}

      {filtered.length > 0 && (
        <ul className="saqr-scroll max-h-64 divide-y divide-border/70 overflow-y-auto rounded-xl border border-border/80 bg-background/45">
          {filtered.slice(0, 60).map((u, idx) => (
            <li
              key={`${u.name}-${u.domain ?? idx}`}
              className="flex items-center justify-between gap-2 px-3 py-2 text-xs"
            >
              <div className="flex min-w-0 items-start gap-2">
                <University className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sky-500/80" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="truncate font-medium text-foreground">{u.name}</p>
                  <p className="truncate text-[10.5px] text-muted-foreground">
                    {[u.stateProvince, u.domain].filter(Boolean).join(' · ') || u.country}
                  </p>
                </div>
              </div>
              {u.website && (
                <a
                  href={u.website}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={u.name}
                  className="shrink-0 rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-accent hover:text-primary"
                >
                  <ExternalLink className="h-3.5 w-3.5 rtl:-scale-x-100" aria-hidden="true" />
                </a>
              )}
            </li>
          ))}
        </ul>
      )}

      <p className="text-[10px] text-muted-foreground">
        {isRtl
          ? 'المصدر: Hipo / Hipolabs University Domains List المفتوحة.'
          : 'Source: Open Hipo / Hipolabs University Domains List.'}
      </p>
    </section>
  );
}

export function CountryTimelineCard({
  country,
  language,
}: {
  country: CountryProfile;
  language: 'en' | 'ar';
}) {
  const isRtl = language === 'ar';
  const query = useCountryTimelineQuery(country, language);
  const events = query.data ?? [];

  return (
    <section className="space-y-3 border-t border-border/70 pt-4">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="flex items-center gap-1.5 font-semibold text-foreground">
          <History className="h-4 w-4 text-amber-500" aria-hidden="true" />
          <span>
            {isRtl ? 'الجدول الزمني التاريخي للدولة' : 'Historical Timeline'}
          </span>
        </span>
        <span className="text-[10.5px] text-muted-foreground">Wikidata</span>
      </div>

      {query.isLoading && (
        <div className="space-y-2">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-12 animate-pulse rounded-lg bg-muted" />
          ))}
        </div>
      )}

      {!query.isLoading && events.length === 0 && (
        <p className="rounded-xl border border-border/70 bg-muted/30 p-3 text-xs text-muted-foreground">
          {isRtl
            ? 'لا تتوفر أحداث زمنية مصنفة لهذه الدولة في استعلام Wikidata حالياً.'
            : 'No structured historical events returned from Wikidata for this country.'}
        </p>
      )}

      {events.length > 0 && (
        <ul className="relative space-y-2.5 ps-4 before:absolute before:inset-y-2 before:start-[5px] before:w-px before:bg-amber-500/35">
          {events.map((ev) => (
            <li key={ev.id} className="relative">
              <span
                aria-hidden="true"
                className="absolute -start-4 top-1.5 h-2.5 w-2.5 rounded-full border-2 border-card bg-amber-500"
              />
              <div className="rounded-lg border border-border/60 bg-background/45 px-3 py-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span
                    dir="ltr"
                    className="font-mono text-xs font-bold text-amber-600 dark:text-amber-400 tabular-nums"
                  >
                    {ev.year}
                  </span>
                  {ev.category && (
                    <span className="truncate text-[10px] text-muted-foreground">
                      {ev.category}
                    </span>
                  )}
                </div>
                <p className="mt-0.5 font-medium text-foreground">{ev.title}</p>
                {ev.articleUrl && (
                  <a
                    href={ev.articleUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-1 inline-flex items-center gap-1 text-[10.5px] font-medium text-primary hover:underline"
                  >
                    <span>{isRtl ? 'اقرأ التفاصيل' : 'Read more'}</span>
                    <ExternalLink className="h-2.5 w-2.5 rtl:-scale-x-100" aria-hidden="true" />
                  </a>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
