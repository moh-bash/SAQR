import {Pause, Play, Radio, Volume2, VolumeX, X} from 'lucide-react';
import {useEffect, useRef, useState} from 'react';
import {ATLAS_STRINGS} from '@/i18n/atlas-strings';
import {useI18n} from '@/hooks/useI18n';
import {cn} from '@/lib/utils/cn';
import {useAtlasStore} from '@/store/useAtlasStore';

/**
 * Sleek glassmorphic live radio mini-dock player docked above the bottom toolbar
 * whenever the user selects a Radio Browser station.
 */
export function AtlasAudioPlayer() {
  const {language, isRtl} = useI18n();
  const s = ATLAS_STRINGS[language].inspector;

  const playingStation = useAtlasStore((state) => state.playingStation);
  const isPlaying = useAtlasStore((state) => state.isRadioPlaying);
  const volume = useAtlasStore((state) => state.radioVolume);
  const togglePlayback = useAtlasStore((state) => state.toggleRadioPlayback);
  const stopRadio = useAtlasStore((state) => state.stopRadio);
  const setVolume = useAtlasStore((state) => state.setRadioVolume);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const lastVolumeRef = useRef(0.75);
  const [buffering, setBuffering] = useState(false);
  const [streamError, setStreamError] = useState(false);
  const [faviconFailed, setFaviconFailed] = useState(false);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = volume;
    if (volume > 0) lastVolumeRef.current = volume;
  }, [volume]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !playingStation) return;

    setStreamError(false);
    setFaviconFailed(false);
    setBuffering(true);
    audio.src = playingStation.urlResolved;
    audio.load();

    if (isPlaying) {
      audio.play().catch(() => {
        setBuffering(false);
        setStreamError(true);
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playingStation?.stationuuid]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !playingStation) return;

    if (isPlaying) {
      audio.play().catch(() => {
        setBuffering(false);
        setStreamError(true);
      });
    } else {
      audio.pause();
    }
  }, [isPlaying, playingStation]);

  if (!playingStation) {
    return <audio ref={audioRef} className="hidden" preload="none" />;
  }

  const volumePct = Math.round(volume * 100);
  const showFavicon = Boolean(playingStation.favicon && !faviconFailed);

  return (
    <div
      role="region"
      aria-label={isRtl ? 'مشغل الراديو المباشر' : 'Live radio player'}
      className="pointer-events-auto relative flex w-[min(calc(100vw-1.5rem),580px)] items-center gap-3 overflow-hidden rounded-2xl border border-cyan-500/35 bg-card/95 px-3 py-2.5 shadow-2xl backdrop-blur-2xl"
    >
      {/* Subtle animated gradient accent line at top */}
      <div
        aria-hidden="true"
        className={cn(
          'pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-cyan-500 via-sky-400 to-emerald-400 transition-opacity duration-300',
          isPlaying && !streamError ? 'opacity-100' : 'opacity-25',
        )}
      />

      <audio
        ref={audioRef}
        className="hidden"
        preload="none"
        onPlaying={() => {
          setBuffering(false);
          setStreamError(false);
        }}
        onWaiting={() => setBuffering(true)}
        onCanPlay={() => setBuffering(false)}
        onError={() => {
          setBuffering(false);
          setStreamError(true);
        }}
      />

      {/* Station artwork / fallback */}
      <div className="relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border/80 bg-gradient-to-br from-cyan-500/15 to-sky-500/10">
        {showFavicon ? (
          <img
            src={playingStation.favicon}
            alt=""
            referrerPolicy="no-referrer"
            onError={() => setFaviconFailed(true)}
            className="h-full w-full object-cover"
          />
        ) : (
          <Radio className="h-5 w-5 text-cyan-500" aria-hidden="true" />
        )}
        {/* Live pulsing status dot */}
        <span
          aria-hidden="true"
          className={cn(
            'absolute bottom-1 end-1 h-2 w-2 rounded-full ring-2 ring-card',
            streamError
              ? 'bg-rose-500'
              : buffering
                ? 'animate-pulse bg-amber-400'
                : isPlaying
                  ? 'animate-pulse bg-emerald-400'
                  : 'bg-slate-400',
          )}
        />
      </div>

      {/* Station details & mini equalizer */}
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className="truncate text-[13px] font-semibold leading-tight text-foreground">
            {playingStation.name}
          </p>
          {isPlaying && !buffering && !streamError && (
            <span
              aria-hidden="true"
              className="inline-flex h-3.5 shrink-0 items-end gap-[2px]"
            >
              <span className="w-[2.5px] animate-[pulse_0.65s_ease-in-out_infinite] rounded-full bg-cyan-400 h-2.5" />
              <span className="w-[2.5px] animate-[pulse_0.9s_ease-in-out_infinite_0.15s] rounded-full bg-sky-400 h-3.5" />
              <span className="w-[2.5px] animate-[pulse_0.7s_ease-in-out_infinite_0.3s] rounded-full bg-emerald-400 h-2" />
            </span>
          )}
        </div>
        <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
          {streamError ? (
            <span className="text-rose-500 dark:text-rose-400">{s.liveRadioStreamError}</span>
          ) : buffering ? (
            <span className="text-amber-600 dark:text-amber-400">{s.buffering}</span>
          ) : (
            <span dir="auto">
              {[
                isPlaying ? (isRtl ? 'مباشر' : 'LIVE') : isRtl ? 'متوقف مؤقتاً' : 'Paused',
                playingStation.country,
                playingStation.codec,
                playingStation.bitrate > 0 ? `${playingStation.bitrate} kbps` : '',
              ]
                .filter(Boolean)
                .join(' · ')}
            </span>
          )}
        </p>
      </div>

      {/* Volume control */}
      <div className="hidden items-center gap-2 rounded-xl border border-border/60 bg-background/55 px-2.5 py-1.5 sm:flex">
        <button
          type="button"
          onClick={() => setVolume(volume > 0 ? 0 : lastVolumeRef.current || 0.75)}
          aria-label={volume === 0 ? 'Unmute' : 'Mute'}
          className="flex h-6 w-6 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground cursor-pointer"
        >
          {volume === 0 ? (
            <VolumeX className="h-3.5 w-3.5 text-rose-500" />
          ) : (
            <Volume2 className="h-3.5 w-3.5 text-cyan-500" />
          )}
        </button>
        <input
          type="range"
          min={0}
          max={1}
          step={0.02}
          value={volume}
          onChange={(e) => setVolume(Number(e.target.value))}
          aria-label="Volume"
          className="h-1.5 w-20 cursor-pointer appearance-none rounded-full bg-muted accent-cyan-500"
        />
        <span
          dir="ltr"
          className="w-8 text-end font-mono text-[10.5px] font-medium text-muted-foreground tabular-nums"
        >
          {volumePct}%
        </span>
      </div>

      {/* Play/Pause & Close controls */}
      <div className="flex shrink-0 items-center gap-1">
        <button
          type="button"
          onClick={togglePlayback}
          aria-label={isPlaying ? s.pause : s.play}
          className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-cyan-500 to-sky-600 text-white shadow-md shadow-cyan-500/25 transition-transform hover:scale-105 active:scale-95 cursor-pointer"
        >
          {isPlaying ? (
            <Pause className="h-4 w-4 fill-current" />
          ) : (
            <Play className="h-4 w-4 fill-current ms-0.5" />
          )}
        </button>
        <button
          type="button"
          onClick={stopRadio}
          title={s.stop}
          aria-label={s.stop}
          className="flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-rose-500/15 hover:text-rose-500 cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
