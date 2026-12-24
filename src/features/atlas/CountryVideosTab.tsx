import {
  Archive,
  ArrowUpRight,
  Compass,
  ExternalLink,
  Film,
  History,
  Play,
  Radio,
  UtensilsCrossed,
  Video,
  X,
} from 'lucide-react';
import {useMemo, useState} from 'react';
import {useCountryVideosQuery} from '@/hooks/useAtlasData';
import {cn} from '@/lib/utils/cn';
import {buildYouTubeSearchLinks, type YouTubeSearchLink} from '@/services/adapters/videos.adapter';
import type {CountryProfile, CountryVideoItem} from '@/types/atlas';

type VideoSourceFilter = 'all' | 'wikimedia' | 'archive';

const YT_ICON_MAP: Record<YouTubeSearchLink['id'], React.ReactNode> = {
  tour: <Compass className="h-3.5 w-3.5 text-rose-500" aria-hidden="true" />,
  documentary: <Film className="h-3.5 w-3.5 text-rose-500" aria-hidden="true" />,
  live: <Radio className="h-3.5 w-3.5 text-rose-500" aria-hidden="true" />,
  food: <UtensilsCrossed className="h-3.5 w-3.5 text-rose-500" aria-hidden="true" />,
  history: <History className="h-3.5 w-3.5 text-rose-500" aria-hidden="true" />,
};

export function CountryVideosTab({
  country,
  language,
}: {
  country: CountryProfile;
  language: 'en' | 'ar';
}) {
  const isRtl = language === 'ar';
  const query = useCountryVideosQuery(country);
  const [sourceFilter, setSourceFilter] = useState<VideoSourceFilter>('all');
  const [activeVideo, setActiveVideo] = useState<CountryVideoItem | null>(null);
  const [failedThumbIds, setFailedThumbIds] = useState<Set<string>>(() => new Set());

  const placeName = isRtl ? country.nameArabic : country.nameCommon;
  const ytLinks = useMemo(
    () => buildYouTubeSearchLinks(placeName, language),
    [placeName, language],
  );

  const allItems = query.data ?? [];
  const counts = useMemo(
    () => ({
      all: allItems.length,
      wikimedia: allItems.filter((v) => v.source === 'wikimedia').length,
      archive: allItems.filter((v) => v.source === 'archive').length,
    }),
    [allItems],
  );

  const filteredItems = useMemo(() => {
    if (sourceFilter === 'all') return allItems;
    return allItems.filter((v) => v.source === sourceFilter);
  }, [allItems, sourceFilter]);

  const markThumbFailed = (id: string) => {
    setFailedThumbIds((prev) => {
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  };

  return (
    <div className="space-y-4">
      {/* Smart YouTube Search Quick Launch (Zero API Key) */}
      <section className="space-y-2.5 rounded-xl border border-rose-500/25 bg-gradient-to-br from-rose-500/[0.09] via-transparent to-transparent p-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
            <Video className="h-4 w-4 text-rose-500" aria-hidden="true" />
            <span>
              {isRtl ? 'بحث ذكي عن فيديو في YouTube' : 'Smart YouTube Video Searches'}
            </span>
          </div>
          <span className="text-[10.5px] text-muted-foreground">
            {isRtl ? 'بدون مفتاح API' : 'Zero API key'}
          </span>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {ytLinks.map((link) => (
            <a
              key={link.id}
              href={link.url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-border/80 bg-card/85 px-2.5 py-1.5 text-[11.5px] font-medium text-foreground transition-colors hover:border-rose-500/50 hover:bg-rose-500/10"
            >
              {YT_ICON_MAP[link.id]}
              <span>{isRtl ? link.labelAr : link.labelEn}</span>
              <ArrowUpRight className="h-3 w-3 text-muted-foreground rtl:-scale-x-100" aria-hidden="true" />
            </a>
          ))}
        </div>
      </section>

      {/* Active Inline Video Player */}
      {activeVideo && (
        <section className="overflow-hidden rounded-xl border border-primary/40 bg-card shadow-lg">
          <div className="flex items-center justify-between gap-2 border-b border-border/70 px-3 py-2">
            <div className="flex min-w-0 items-center gap-2">
              {activeVideo.source === 'archive' ? (
                <Archive className="h-3.5 w-3.5 shrink-0 text-amber-500" aria-hidden="true" />
              ) : (
                <Film className="h-3.5 w-3.5 shrink-0 text-sky-500" aria-hidden="true" />
              )}
              <h3 className="truncate text-xs font-semibold text-foreground">{activeVideo.title}</h3>
            </div>
            <button
              type="button"
              onClick={() => setActiveVideo(null)}
              aria-label={isRtl ? 'إغلاق المشغل' : 'Close player'}
              className="shrink-0 rounded-md p-1 text-muted-foreground hover:bg-accent hover:text-foreground cursor-pointer"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="aspect-video w-full bg-black">
            {activeVideo.embedUrl ? (
              <iframe
                src={activeVideo.embedUrl}
                title={activeVideo.title}
                className="h-full w-full border-0"
                allowFullScreen
                loading="lazy"
                referrerPolicy="no-referrer"
              />
            ) : (
              <video
                src={activeVideo.playUrl}
                poster={activeVideo.thumbnailUrl ?? undefined}
                controls
                autoPlay
                playsInline
                className="h-full w-full bg-black object-contain"
              />
            )}
          </div>

          <div className="space-y-1.5 p-3 text-xs">
            {activeVideo.description && (
              <p className="line-clamp-3 text-[11.5px] leading-relaxed text-muted-foreground">
                {activeVideo.description}
              </p>
            )}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[10.5px] text-muted-foreground">
              <span>
                {[activeVideo.license, activeVideo.year].filter(Boolean).join(' · ') || 'Open Media'}
              </span>
              <a
                href={activeVideo.pageUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
              >
                {isRtl ? 'صفحة المصدر' : 'Source page'}
                <ExternalLink className="h-3 w-3 rtl:-scale-x-100" aria-hidden="true" />
              </a>
            </div>
          </div>
        </section>
      )}

      {/* Source Filter Strip */}
      <div className="flex items-center gap-1.5 border-b border-border/70 pb-2 text-xs">
        {(
          [
            {id: 'all', labelAr: 'الكل', labelEn: 'All', count: counts.all},
            {
              id: 'wikimedia',
              labelAr: 'Wikimedia',
              labelEn: 'Wikimedia',
              count: counts.wikimedia,
            },
            {
              id: 'archive',
              labelAr: 'Internet Archive',
              labelEn: 'Archive.org',
              count: counts.archive,
            },
          ] as const
        ).map((item) => {
          const active = sourceFilter === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSourceFilter(item.id)}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer',
                active
                  ? 'border-primary/60 bg-primary/12 text-foreground'
                  : 'border-border/70 bg-background/50 text-muted-foreground hover:bg-accent hover:text-foreground',
              )}
            >
              <span>{isRtl ? item.labelAr : item.labelEn}</span>
              <span dir="ltr" className="font-mono text-[10px] tabular-nums opacity-80">
                {item.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Loading Skeleton */}
      {query.isLoading && (
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-40 animate-pulse rounded-xl bg-muted" />
          ))}
        </div>
      )}

      {/* Empty State */}
      {!query.isLoading && filteredItems.length === 0 && (
        <div className="rounded-xl border border-border/80 bg-muted/30 p-4 text-center text-xs text-muted-foreground">
          {isRtl
            ? 'لم يتم العثور على مقاطع مفتوحة لهذا الفلتر حالياً. يمكنك استخدام روابط YouTube الذكية بالأعلى.'
            : 'No open-licensed videos found for this filter yet. Try the smart YouTube links above.'}
        </div>
      )}

      {/* Video Cards Grid */}
      {filteredItems.length > 0 && (
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {filteredItems.map((video) => {
            const isSelected = activeVideo?.id === video.id;
            const showThumb = Boolean(video.thumbnailUrl && !failedThumbIds.has(video.id));
            return (
              <button
                key={video.id}
                type="button"
                onClick={() => setActiveVideo(video)}
                className={cn(
                  'group flex flex-col overflow-hidden rounded-xl border text-start transition-all cursor-pointer',
                  isSelected
                    ? 'border-primary bg-primary/10 ring-1 ring-primary/40'
                    : 'border-border/80 bg-card/65 hover:border-primary/50 hover:bg-accent/40',
                )}
              >
                <div className="relative aspect-video w-full overflow-hidden bg-muted">
                  {showThumb && video.thumbnailUrl ? (
                    <img
                      src={video.thumbnailUrl}
                      alt={video.title}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      onError={() => markThumbFailed(video.id)}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-slate-800 to-slate-900 text-slate-400">
                      <Film className="h-7 w-7 opacity-60" aria-hidden="true" />
                    </div>
                  )}
                  <div className="absolute inset-0 flex items-center justify-center bg-black/20 transition-colors group-hover:bg-black/35">
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-black/70 text-white shadow-md backdrop-blur-xs transition-transform group-hover:scale-110">
                      <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                    </span>
                  </div>
                  <span className="absolute bottom-1.5 start-1.5 rounded bg-black/75 px-1.5 py-0.5 text-[9.5px] font-medium text-white backdrop-blur-xs">
                    {video.source === 'archive' ? 'Archive.org' : 'Wikimedia'}
                  </span>
                  {video.year && (
                    <span
                      dir="ltr"
                      className="absolute bottom-1.5 end-1.5 rounded bg-black/75 px-1.5 py-0.5 font-mono text-[9.5px] text-white/90 tabular-nums backdrop-blur-xs"
                    >
                      {video.year}
                    </span>
                  )}
                </div>

                <div className="flex flex-1 flex-col justify-between gap-1 p-2.5">
                  <h4 className="line-clamp-2 text-[11.5px] font-semibold leading-snug text-foreground">
                    {video.title}
                  </h4>
                  <p className="truncate text-[10px] text-muted-foreground">
                    {video.source === 'archive' && video.downloads
                      ? `${video.downloads.toLocaleString('en-US')} ${isRtl ? 'مشاهدة' : 'views'}`
                      : (video.license ?? 'Open license')}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      )}

      <p className="border-t border-border pt-2.5 text-[10.5px] leading-relaxed text-muted-foreground">
        {isRtl
          ? 'المصادر: Wikimedia Commons API (MP4/WebM) · Internet Archive API (تضمين مباشر) · روابط بحث YouTube الذكية.'
          : 'Sources: Wikimedia Commons API (MP4/WebM) · Internet Archive API (embed) · Smart YouTube search links.'}
      </p>
    </div>
  );
}
