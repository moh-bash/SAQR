import Hls from 'hls.js';
import {Crosshair, ExternalLink, RefreshCw, VideoOff, X} from 'lucide-react';
import {useEffect, useRef, useState} from 'react';
import {Button} from '@/components/ui/button';
import {useI18n} from '@/hooks/useI18n';
import {ATLAS_STRINGS} from '@/i18n/atlas-strings';
import {formatCoordinate} from '@/lib/utils/format';
import type {PublicCamera} from '@/types/atlas';

interface CameraStreamPlayerProps {
  camera: PublicCamera;
  onFocusMap: (lon: number, lat: number) => void;
  onClose: () => void;
}

/**
 * Inline live viewer for verified public agency cameras (HLS via hls.js, MP4 video, MJPEG, or live snapshots).
 */
export function CameraStreamPlayer({camera, onFocusMap, onClose}: CameraStreamPlayerProps) {
  const {language} = useI18n();
  const s = ATLAS_STRINGS[language].inspector;

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [hasError, setHasError] = useState(false);
  const [refreshNonce, setRefreshNonce] = useState(0);

  useEffect(() => {
    setHasError(false);

    if (camera.kind !== 'hls') return undefined;
    const video = videoRef.current;
    if (!video) return undefined;

    if (video.canPlayType('application/vnd.apple.mpegurl')) {
      video.src = camera.streamUrl;
      video.play().catch(() => {
        // Autoplay may be blocked by browser policy; controls remain usable
      });
      return undefined;
    }

    if (Hls.isSupported()) {
      const hls = new Hls({
        enableWorker: true,
        lowLatencyMode: true,
        manifestLoadingTimeOut: 10_000,
      });
      hls.loadSource(camera.streamUrl);
      hls.attachMedia(video);
      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        video.play().catch(() => {
          // User can click play manually
        });
      });
      hls.on(Hls.Events.ERROR, (_event, data) => {
        if (data.fatal) {
          setHasError(true);
          hls.destroy();
        }
      });
      return () => {
        hls.destroy();
      };
    }

    setHasError(true);
    return undefined;
  }, [camera.id, camera.kind, camera.streamUrl, refreshNonce]);

  const imgSrc =
    camera.kind === 'image' && refreshNonce > 0
      ? `${camera.streamUrl}${camera.streamUrl.includes('?') ? '&' : '?'}_t=${refreshNonce}`
      : camera.streamUrl;

  return (
    <div className="overflow-hidden rounded-md border border-purple-500/35 bg-background/80">
      <div className="flex items-start justify-between gap-2 border-b border-border/80 px-2.5 py-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="rounded bg-purple-500/15 px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase text-purple-400">
              {camera.kind}
            </span>
            <p className="truncate text-xs font-semibold text-foreground">{camera.name}</p>
          </div>
          <p className="mt-0.5 truncate text-[10px] text-muted-foreground">{camera.attribution}</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close camera"
          className="shrink-0 rounded p-0.5 text-muted-foreground hover:bg-accent hover:text-foreground cursor-pointer"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="relative aspect-video w-full bg-black">
        {hasError ? (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 p-4 text-center text-xs text-muted-foreground">
            <VideoOff className="h-5 w-5 text-rose-400" />
            <p>{s.cameraStreamError}</p>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                className="h-7 text-[11px]"
                onClick={() => {
                  setHasError(false);
                  setRefreshNonce(Date.now());
                }}
              >
                <RefreshCw className="h-3 w-3" />
                {s.cameraRetry}
              </Button>
              <Button asChild variant="ghost" size="sm" className="h-7 text-[11px]">
                <a href={camera.streamUrl} target="_blank" rel="noreferrer">
                  <ExternalLink className="h-3 w-3" />
                  {s.cameraOpenExternal}
                </a>
              </Button>
            </div>
          </div>
        ) : camera.kind === 'hls' || camera.kind === 'mp4' ? (
          <video
            key={`${camera.id}-${refreshNonce}`}
            ref={videoRef}
            src={camera.kind === 'mp4' ? camera.streamUrl : undefined}
            poster={camera.previewImageUrl ?? undefined}
            controls
            autoPlay
            muted
            loop={camera.kind === 'mp4'}
            playsInline
            onError={() => setHasError(true)}
            className="h-full w-full object-contain"
          />
        ) : (
          <img
            key={`${camera.id}-${refreshNonce}`}
            src={imgSrc}
            alt={camera.name}
            referrerPolicy="no-referrer"
            onError={() => setHasError(true)}
            className="h-full w-full object-cover"
          />
        )}
      </div>

      <div className="flex items-center justify-between gap-2 px-2.5 py-2 text-[10px] text-muted-foreground">
        <span dir="ltr" className="truncate font-mono tabular-nums">
          {formatCoordinate(camera.lat, 'lat', 3)}, {formatCoordinate(camera.lon, 'lng', 3)}
        </span>
        <div className="flex shrink-0 items-center gap-1">
          {camera.kind === 'image' && (
            <button
              type="button"
              onClick={() => setRefreshNonce(Date.now())}
              className="inline-flex items-center gap-1 rounded border border-border px-1.5 py-0.5 text-foreground hover:border-purple-400 hover:text-purple-400 cursor-pointer"
              title={s.cameraRefresh}
            >
              <RefreshCw className="h-2.5 w-2.5" />
              {s.cameraRefresh}
            </button>
          )}
          <button
            type="button"
            onClick={() => onFocusMap(camera.lon, camera.lat)}
            className="inline-flex items-center gap-1 rounded border border-border px-1.5 py-0.5 text-foreground hover:border-purple-400 hover:text-purple-400 cursor-pointer"
          >
            <Crosshair className="h-2.5 w-2.5" />
            {s.cameraFocus}
          </button>
          <a
            href={camera.streamUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 rounded border border-border px-1.5 py-0.5 text-foreground hover:border-purple-400 hover:text-purple-400"
            title={s.cameraOpenExternal}
          >
            <ExternalLink className="h-2.5 w-2.5" />
          </a>
        </div>
      </div>
    </div>
  );
}
