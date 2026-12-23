import {Camera, ChevronLeft, ChevronRight, ExternalLink} from 'lucide-react';
import {useEffect, useState} from 'react';
import {useCountryPhotosQuery} from '@/hooks/useAtlasData';
import type {CountryProfile} from '@/types/atlas';

export function CountryPhotoSlider({
  country,
  language,
}: {
  country: CountryProfile;
  language: 'en' | 'ar';
}) {
  const isRtl = language === 'ar';
  const photosQuery = useCountryPhotosQuery(country);
  const photos = photosQuery.data ?? [];
  const [index, setIndex] = useState(0);
  const [brokenIds, setBrokenIds] = useState<Set<number>>(() => new Set());

  useEffect(() => {
    setIndex(0);
    setBrokenIds(new Set());
  }, [country.cca2]);

  const validPhotos = photos.filter((p) => !brokenIds.has(p.id));

  if (photosQuery.isLoading) {
    return (
      <div className="h-44 w-full animate-pulse rounded-xl border border-border/70 bg-muted/60" />
    );
  }

  if (validPhotos.length === 0) {
    return null;
  }

  const safeIdx = Math.min(index, validPhotos.length - 1);
  const current = validPhotos[safeIdx];

  const handlePrev = () => {
    setIndex((prev) => (prev - 1 + validPhotos.length) % validPhotos.length);
  };

  const handleNext = () => {
    setIndex((prev) => (prev + 1) % validPhotos.length);
  };

  return (
    <section
      aria-label={isRtl ? 'صور من الدولة' : 'Country photos'}
      className="group relative overflow-hidden rounded-xl border border-border/80 bg-muted/40"
    >
      <div className="relative aspect-[16/9] w-full overflow-hidden bg-slate-900/20">
        <img
          key={current.id}
          src={current.thumbUrl}
          alt={current.title}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() =>
            setBrokenIds((prev) => {
              const next = new Set(prev);
              next.add(current.id);
              return next;
            })
          }
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
        />

        {/* Subtle bottom scrim for caption legibility */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/80 via-black/40 to-transparent"
        />

        {/* Top-start counter */}
        <div
          dir="ltr"
          className="absolute start-2.5 top-2.5 flex items-center gap-1 rounded-md bg-black/55 px-2 py-0.5 font-mono text-[10.5px] font-medium text-white/95 backdrop-blur-sm tabular-nums"
        >
          <Camera className="h-3 w-3 text-sky-300" aria-hidden="true" />
          <span>
            {safeIdx + 1} / {validPhotos.length}
          </span>
        </div>

        {/* Navigation arrows */}
        {validPhotos.length > 1 && (
          <>
            <button
              type="button"
              onClick={handlePrev}
              aria-label={isRtl ? 'الصورة السابقة' : 'Previous photo'}
              className="absolute start-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur-sm transition-all hover:bg-black/75 cursor-pointer"
            >
              {isRtl ? (
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              ) : (
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label={isRtl ? 'الصورة التالية' : 'Next photo'}
              className="absolute end-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur-sm transition-all hover:bg-black/75 cursor-pointer"
            >
              {isRtl ? (
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              ) : (
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </>
        )}

        {/* Caption & Wikimedia Commons link */}
        <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 px-3 pb-2.5 pt-2">
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-medium text-white drop-shadow-sm">
              {current.title}
            </p>
            <p className="text-[10px] text-white/75">Wikimedia Commons</p>
          </div>
          <a
            href={current.pageUrl}
            target="_blank"
            rel="noreferrer"
            title={isRtl ? 'عرض الصورة الأصلية في ويكيميديا' : 'Open on Wikimedia Commons'}
            aria-label={isRtl ? 'عرض الصورة الأصلية في ويكيميديا' : 'Open on Wikimedia Commons'}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-white/15 text-white backdrop-blur-sm transition-colors hover:bg-white/30"
          >
            <ExternalLink className="h-3.5 w-3.5 rtl:-scale-x-100" aria-hidden="true" />
          </a>
        </div>
      </div>

      {/* Dot indicators */}
      {validPhotos.length > 1 && (
        <div className="flex items-center justify-center gap-1.5 bg-card/85 py-1.5">
          {validPhotos.map((p, idx) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setIndex(idx)}
              aria-label={`${isRtl ? 'صورة' : 'Photo'} ${idx + 1}`}
              className={`h-1.5 rounded-full transition-all cursor-pointer ${
                idx === safeIdx
                  ? 'w-5 bg-primary'
                  : 'w-1.5 bg-muted-foreground/35 hover:bg-muted-foreground/65'
              }`}
            />
          ))}
        </div>
      )}
    </section>
  );
}
