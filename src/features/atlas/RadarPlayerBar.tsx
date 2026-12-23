import {CloudRain, Pause, Play, SkipBack, SkipForward, X} from 'lucide-react';
import {useI18n} from '@/hooks/useI18n';
import type {RainViewerFrame} from '@/types/atlas';

interface RadarPlayerBarProps {
  frames: RainViewerFrame[];
  frameIndex: number;
  isPlaying: boolean;
  onTogglePlay: () => void;
  onChangeIndex: (idx: number) => void;
  onClose: () => void;
}

export function RadarPlayerBar({
  frames,
  frameIndex,
  isPlaying,
  onTogglePlay,
  onChangeIndex,
  onClose,
}: RadarPlayerBarProps) {
  const {isRtl} = useI18n();
  if (frames.length === 0) return null;

  const safeIdx = Math.min(Math.max(frameIndex, 0), frames.length - 1);
  const current = frames[safeIdx];
  const label = new Date(current.time * 1000).toLocaleTimeString(isRtl ? 'ar-EG' : 'en-US', {
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <div className="pointer-events-auto flex w-[min(calc(100vw-1.5rem),380px)] items-center gap-2 rounded-xl border border-sky-400/40 bg-card/92 px-3 py-2 shadow-lg backdrop-blur-xl">
      <CloudRain className="h-4 w-4 shrink-0 text-sky-400" />
      <button
        type="button"
        onClick={() => onChangeIndex((safeIdx - 1 + frames.length) % frames.length)}
        aria-label={isRtl ? 'الإطار السابق' : 'Previous frame'}
        className="rounded p-1 text-muted-foreground hover:bg-accent hover:text-foreground cursor-pointer"
      >
        <SkipBack className="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        onClick={onTogglePlay}
        aria-label={isPlaying ? (isRtl ? 'إيقاف' : 'Pause') : isRtl ? 'تشغيل' : 'Play'}
        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-sky-500/20 text-sky-400 hover:bg-sky-500 hover:text-white transition-colors cursor-pointer"
      >
        {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
      </button>
      <button
        type="button"
        onClick={() => onChangeIndex((safeIdx + 1) % frames.length)}
        aria-label={isRtl ? 'الإطار التالي' : 'Next frame'}
        className="rounded p-1 text-muted-foreground hover:bg-accent hover:text-foreground cursor-pointer"
      >
        <SkipForward className="h-3.5 w-3.5" />
      </button>

      <input
        type="range"
        min={0}
        max={frames.length - 1}
        value={safeIdx}
        onChange={(e) => onChangeIndex(Number(e.target.value))}
        className="h-1 flex-1 cursor-pointer accent-sky-400"
        aria-label={isRtl ? 'الوقت الزمني للرادار' : 'Radar timeline'}
      />

      <span dir="ltr" className="shrink-0 font-mono text-[11px] font-semibold text-sky-300 tabular-nums">
        {label}
      </span>

      <button
        type="button"
        onClick={onClose}
        aria-label={isRtl ? 'إخفاء الرادار' : 'Hide radar'}
        className="rounded p-1 text-muted-foreground hover:bg-accent hover:text-foreground cursor-pointer"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
