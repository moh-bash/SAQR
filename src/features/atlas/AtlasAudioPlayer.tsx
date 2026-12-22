import {Pause, Play, Radio, Square, Volume2, VolumeX} from 'lucide-react';
import {useEffect, useRef, useState} from 'react';
import {ATLAS_STRINGS} from '@/i18n/atlas-strings';
import {useI18n} from '@/hooks/useI18n';
import {useAtlasStore} from '@/store/useAtlasStore';

/**
 * Persistent HTML5 live audio player bar docked cleanly above the bottom toolbar
 * whenever the user selects a Radio Browser station.
 */
export function AtlasAudioPlayer() {
  const {language} = useI18n();
  const s = ATLAS_STRINGS[language].inspector;

  const playingStation = useAtlasStore((state) => state.playingStation);
  const isPlaying = useAtlasStore((state) => state.isRadioPlaying);
  const volume = useAtlasStore((state) => state.radioVolume);
  const togglePlayback = useAtlasStore((state) => state.toggleRadioPlayback);
  const stopRadio = useAtlasStore((state) => state.stopRadio);
  const setVolume = useAtlasStore((state) => state.setRadioVolume);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [buffering, setBuffering] = useState(false);
  const [streamError, setStreamError] = useState(false);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = volume;
  }, [volume]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !playingStation) return;

    setStreamError(false);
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

  return (
    <div className="pointer-events-auto flex w-[calc(100%-1.5rem)] max-w-xl items-center gap-3 rounded-lg border border-border bg-card/95 px-3.5 py-2.5 backdrop-blur-md">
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

      <button
        type="button"
        onClick={togglePlayback}
        aria-label={isPlaying ? s.pause : s.play}
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground transition-colors hover:bg-primary/90 cursor-pointer"
      >
        {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
      </button>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <Radio className="h-3.5 w-3.5 shrink-0 text-accent-cyan" aria-hidden="true" />
          <p className="truncate text-sm font-medium text-foreground">{playingStation.name}</p>
        </div>
        <p className="truncate text-xs text-muted-foreground">
          {streamError
            ? s.liveRadioStreamError
            : buffering
              ? s.buffering
              : [
                  playingStation.country,
                  playingStation.codec,
                  playingStation.bitrate > 0 ? `${playingStation.bitrate} kbps` : '',
                ]
                  .filter(Boolean)
                  .join(' · ')}
        </p>
      </div>

      <div className="hidden items-center gap-1.5 sm:flex">
        <button
          type="button"
          onClick={() => setVolume(volume > 0 ? 0 : 0.75)}
          aria-label="Mute toggle"
          className="flex h-8 w-8 items-center justify-center rounded text-muted-foreground hover:bg-accent hover:text-foreground cursor-pointer"
        >
          {volume === 0 ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
        </button>
        <input
          type="range"
          min={0}
          max={1}
          step={0.05}
          value={volume}
          onChange={(e) => setVolume(Number(e.target.value))}
          aria-label="Volume"
          className="h-1 w-20 cursor-pointer accent-primary"
        />
      </div>

      <button
        type="button"
        onClick={stopRadio}
        aria-label={s.stop}
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded text-muted-foreground hover:bg-accent hover:text-foreground cursor-pointer"
      >
        <Square className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
