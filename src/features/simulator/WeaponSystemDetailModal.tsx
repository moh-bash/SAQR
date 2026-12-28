import {
  Crosshair,
  ExternalLink,
  Plane,
  Radar,
  Radio,
  Rocket,
  Shield,
  Ship,
  Truck,
  X,
} from 'lucide-react';
import {useEffect} from 'react';
import {
  CATEGORY_META,
  RANGE_TYPE_LABELS,
  type MilitaryCategory,
  type MilitarySystemSpec,
} from '@/data/military-systems';
import {useWeaponPhoto} from '@/lib/military/weapon-photo-cache';
import {formatNumber} from '@/lib/utils/format';

export function CategoryIcon({
  category,
  className = 'h-4 w-4',
}: {
  category: MilitaryCategory;
  className?: string;
}) {
  switch (category) {
    case 'aircraft':
      return <Plane className={className} aria-hidden="true" />;
    case 'drone':
      return <Radio className={className} aria-hidden="true" />;
    case 'missile':
      return <Rocket className={className} aria-hidden="true" />;
    case 'artillery':
      return <Crosshair className={className} aria-hidden="true" />;
    case 'ground':
      return <Truck className={className} aria-hidden="true" />;
    case 'naval':
      return <Ship className={className} aria-hidden="true" />;
    case 'air-defense':
      return <Radar className={className} aria-hidden="true" />;
  }
}

export function WeaponSystemDetailModal({
  system,
  language,
  onClose,
  onPlace,
}: {
  system: MilitarySystemSpec | null;
  language: 'ar' | 'en';
  onClose: () => void;
  onPlace: (systemId: string) => void;
}) {
  const isRtl = language === 'ar';
  const {url: photoUrl, loading: photoLoading} = useWeaponPhoto(system?.wikipediaTitle ?? null);

  useEffect(() => {
    if (!system) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [system, onClose]);

  if (!system) return null;

  const meta = CATEGORY_META[system.category];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isRtl ? system.commonNameAr : system.commonName}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 backdrop-blur-sm sm:p-6"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-border px-4 py-3.5 sm:px-5">
          <div className="min-w-0">
            <p className="text-[11px] font-medium text-muted-foreground">
              {isRtl ? meta.labelAr : meta.labelEn}
              <span aria-hidden="true"> · </span>
              {isRtl ? system.manufacturerCountryAr : system.manufacturerCountry}
              {system.serviceEntryYear ? (
                <>
                  <span aria-hidden="true"> · </span>
                  <span dir="ltr" className="font-mono tabular-nums">
                    {system.serviceEntryYear}
                  </span>
                </>
              ) : null}
            </p>
            <h2 className="mt-0.5 truncate text-base font-semibold text-foreground">
              {isRtl ? system.commonNameAr : system.commonName}
            </h2>
            <p className="truncate text-[11px] text-muted-foreground" dir="ltr">
              {system.officialName}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isRtl ? 'إغلاق' : 'Close'}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4 sm:px-5">
          {/* Verified Wikimedia Photo or Clean Fallback */}
          <div className="relative h-44 w-full overflow-hidden rounded-xl border border-border/80 bg-muted/40 sm:h-52">
            {photoUrl ? (
              <img
                src={photoUrl}
                alt={system.commonName}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-muted-foreground">
                <span style={{color: meta.color}}>
                  <CategoryIcon category={system.category} className="h-10 w-10" />
                </span>
                <span className="text-[11px]">
                  {photoLoading
                    ? isRtl
                      ? 'جاري تحميل الصورة من Wikimedia Commons...'
                      : 'Loading photo from Wikimedia Commons...'
                    : isRtl
                      ? 'صورة مرجعية غير متاحة حالياً'
                      : 'Reference photo unavailable'}
                </span>
              </div>
            )}
          </div>

          <p className="text-xs leading-relaxed text-foreground/90">
            {isRtl ? system.shortDescAr : system.shortDescEn}
          </p>

          {/* Key Published Metrics */}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            <div className="rounded-xl border border-border/80 bg-background/55 p-2.5">
              <p className="text-[10px] text-muted-foreground">
                {isRtl
                  ? RANGE_TYPE_LABELS[system.rangeType].ar
                  : RANGE_TYPE_LABELS[system.rangeType].en}
              </p>
              <p dir="ltr" className="mt-0.5 font-mono text-sm font-semibold text-foreground tabular-nums">
                {formatNumber(system.simulationRangeKm)} km
              </p>
            </div>
            <div className="rounded-xl border border-border/80 bg-background/55 p-2.5">
              <p className="text-[10px] text-muted-foreground">
                {isRtl ? 'السرعة المرجعية للعرض' : 'Reference cruise speed'}
              </p>
              <p dir="ltr" className="mt-0.5 font-mono text-sm font-semibold text-foreground tabular-nums">
                {formatNumber(system.speedKmh)} km/h
              </p>
            </div>
            <div className="col-span-2 rounded-xl border border-border/80 bg-background/55 p-2.5 sm:col-span-1">
              <p className="text-[10px] text-muted-foreground">
                {isRtl ? 'تكلفة الوحدة المعلنة' : 'Published unit cost'}
              </p>
              <p className="mt-0.5 font-mono text-sm font-semibold text-foreground tabular-nums">
                {system.unitCostMillionUsd !== null
                  ? `~$${formatNumber(system.unitCostMillionUsd)}M`
                  : isRtl
                    ? 'غير متاح'
                    : 'Not disclosed'}
              </p>
            </div>
          </div>

          <p className="text-[11px] leading-relaxed text-muted-foreground">
            {isRtl ? system.rangeNoteAr : system.rangeNoteEn}
          </p>
          <p className="text-[10.5px] leading-relaxed text-muted-foreground/90">
            {isRtl ? system.unitCostNoteAr : system.unitCostNoteEn}
          </p>

          {/* Variants Comparison */}
          {system.variants.length > 0 && (
            <div className="space-y-2 border-t border-border/75 pt-3">
              <h3 className="text-xs font-semibold text-foreground">
                {isRtl ? 'النسخ واختلاف المدى المعلن' : 'Published Variant Differences'}
              </h3>
              <div className="divide-y divide-border/70 rounded-xl border border-border/80 bg-background/40 px-3">
                {system.variants.map((v) => (
                  <div key={v.name} className="flex items-start justify-between gap-3 py-2.5 text-xs">
                    <div className="min-w-0">
                      <p className="font-medium text-foreground">{v.name}</p>
                      <p className="text-[10.5px] text-muted-foreground">
                        {isRtl ? v.noteAr : v.noteEn}
                      </p>
                      <a
                        href={v.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-0.5 inline-flex items-center gap-1 text-[10px] text-primary hover:underline"
                      >
                        <span>{isRtl ? 'المصدر' : 'Source'}</span>
                        <ExternalLink className="h-2.5 w-2.5 rtl:-scale-x-100" aria-hidden="true" />
                      </a>
                    </div>
                    <div className="shrink-0 text-end">
                      <p dir="ltr" className="font-mono text-xs font-semibold text-foreground tabular-nums">
                        {v.rangeKm !== null ? `${formatNumber(v.rangeKm)} km` : isRtl ? 'غير محدود بوقود' : 'Supplies-limited'}
                      </p>
                      <p className="text-[10px] text-muted-foreground">
                        {isRtl ? RANGE_TYPE_LABELS[v.rangeType].ar : RANGE_TYPE_LABELS[v.rangeType].en}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Published Specs */}
          {system.specs.length > 0 && (
            <div className="space-y-2 border-t border-border/75 pt-3">
              <h3 className="text-xs font-semibold text-foreground">
                {isRtl ? 'المواصفات المنشورة' : 'Published Specifications'}
              </h3>
              <dl className="divide-y divide-border/70 text-xs">
                {system.specs.map((sp) => (
                  <div key={sp.labelEn} className="flex items-start justify-between gap-3 py-2">
                    <dt className="text-muted-foreground">{isRtl ? sp.labelAr : sp.labelEn}</dt>
                    <dd className="text-end font-medium text-foreground">
                      <span>{isRtl ? sp.valueAr : sp.valueEn}</span>
                      <a
                        href={sp.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="ms-1.5 inline-flex items-center text-[10px] text-primary hover:underline"
                        title={isRtl ? 'المصدر' : 'Source'}
                      >
                        <ExternalLink className="h-2.5 w-2.5" aria-hidden="true" />
                      </a>
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          )}

          {/* Operator Countries */}
          {system.operators.length > 0 && (
            <div className="space-y-1.5 border-t border-border/75 pt-3">
              <h3 className="text-xs font-semibold text-foreground">
                {isRtl ? 'أبرز الدول المستخدمة (مصادر مفتوحة)' : 'Notable Operators (Open Sources)'}
              </h3>
              <p className="text-xs leading-relaxed text-muted-foreground">
                {system.operators.join(' · ')}
              </p>
            </div>
          )}

          {/* Sources & Update Dates */}
          <div className="space-y-2 border-t border-border/75 pt-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[10.5px] text-muted-foreground">
              <span>
                {isRtl
                  ? `آخر تحديث مرجعي: ${system.lastUpdatedYear}`
                  : `Last reference update: ${system.lastUpdatedYear}`}
                <span aria-hidden="true"> · </span>
                {isRtl
                  ? `تاريخ التجميع: ${system.dataCollectedDate}`
                  : `Collected: ${system.dataCollectedDate}`}
              </span>
            </div>
            {system.sources.length > 0 && (
              <div className="flex flex-wrap gap-x-4 gap-y-1.5">
                {system.sources.map((src) => (
                  <a
                    key={src.url}
                    href={src.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline"
                  >
                    <span>{src.label}</span>
                    <ExternalLink className="h-3 w-3 rtl:-scale-x-100" aria-hidden="true" />
                  </a>
                ))}
              </div>
            )}
          </div>

          {/* Schematic Visualization Notice */}
          <div className="flex items-start gap-2 rounded-lg border border-border/75 bg-muted/40 px-3 py-2 text-[10.5px] leading-relaxed text-muted-foreground">
            <Shield className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
            <p>
              {isRtl
                ? 'تمييز مهم: نطاقات التأثير والحلقات البصرية على الخريطة توضيحية تخطيطية فقط، ولا تمثل حسابات تدمير فعلية أو خسائر أو آثار أسلحة نووية أو متفجرات.'
                : 'Important distinction: visual effect rings on the map are strictly illustrative schematic overlays and do not model real blast damage, casualties, or nuclear/explosive effects.'}
            </p>
          </div>
        </div>

        {/* Footer CTA */}
        <div className="flex items-center justify-end gap-2 border-t border-border px-4 py-3 sm:px-5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-3.5 py-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground cursor-pointer"
          >
            {isRtl ? 'إغلاق' : 'Close'}
          </button>
          <button
            type="button"
            onClick={() => {
              onPlace(system.id);
              onClose();
            }}
            className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90 cursor-pointer"
          >
            {isRtl ? 'إضافة على الخريطة' : 'Place on Map'}
          </button>
        </div>
      </div>
    </div>
  );
}
