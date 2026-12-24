import {
  Cloud,
  Columns2,
  Download,
  Leaf,
  Pause,
  Play,
  Satellite,
  SkipBack,
  SkipForward,
  Snowflake,
  Thermometer,
  Wind,
  X,
} from 'lucide-react';
import {useI18n} from '@/hooks/useI18n';
import {cn} from '@/lib/utils/cn';
import {GIBS_LAYER_SPECS} from '@/services/adapters/gibs.adapter';
import type {GibsFrame, GibsLayerMode} from '@/types/atlas';

interface GibsPlayerBarProps {
  mode: GibsLayerMode;
  onModeChange: (mode: GibsLayerMode) => void;
  frames: GibsFrame[];
  frameIndex: number;
  isPlaying: boolean;
  onTogglePlay: () => void;
  onChangeIndex: (idx: number) => void;
  swipeEnabled: boolean;
  onToggleSwipe: () => void;
  beforeIndex: number;
  onBeforeIndexChange: (idx: number) => void;
  onExportComparison?: () => void;
  exportingComparison?: boolean;
  onClose: () => void;
}

const MODE_OPTIONS: Array<{id: GibsLayerMode; icon: typeof Leaf}> = [
  {id: 'ndvi', icon: Leaf},
  {id: 'snow', icon: Snowflake},
  {id: 'truecolor', icon: Satellite},
  {id: 'sst', icon: Thermometer},
  {id: 'dust', icon: Wind},
  {id: 'cloud', icon: Cloud},
];

export function GibsPlayerBar({
  mode,
  onModeChange,
  frames,
  frameIndex,
  isPlaying,
  onTogglePlay,
  onChangeIndex,
  swipeEnabled,
  onToggleSwipe,
  beforeIndex,
  onBeforeIndexChange,
  onExportComparison,
  exportingComparison = false,
  onClose,
}: GibsPlayerBarProps) {
  const {isRtl} = useI18n();
  if (frames.length === 0) return null;

  const safeIdx = Math.min(Math.max(frameIndex, 0), frames.length - 1);
  const safeBeforeIdx = Math.min(Math.max(beforeIndex, 0), frames.length - 1);
  const current = frames[safeIdx];

  return (
    <div className="pointer-events-auto flex w-[min(calc(100vw-1.5rem),640px)] flex-col gap-2 rounded-xl border border-emerald-400/40 bg-card/94 px-3 py-2.5 shadow-xl backdrop-blur-xl">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1">
          {MODE_OPTIONS.map(({id, icon: Icon}) => {
            const spec = GIBS_LAYER_SPECS[id];
            const active = mode === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onModeChange(id)}
                className={cn(
                  'inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10.5px] font-medium transition-colors cursor-pointer',
                  active
                    ? 'border-emerald-400/70 bg-emerald-500/20 text-emerald-500 dark:text-emerald-300'
                    : 'border-border/70 bg-background/40 text-muted-foreground hover:text-foreground',
                )}
              >
                <Icon className="h-3 w-3" />
                <span>{isRtl ? spec.shortAr : spec.shortEn}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onToggleSwipe}
            className={cn(
              'inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10.5px] font-medium transition-colors cursor-pointer',
              swipeEnabled
                ? 'border-sky-400/70 bg-sky-500/20 text-sky-600 dark:text-sky-300'
                : 'border-border/70 bg-background/40 text-muted-foreground hover:text-foreground',
            )}
          >
            <Columns2 className="h-3 w-3" />
            <span>{isRtl ? 'مقارنة بسلايدر' : 'Split Compare'}</span>
          </button>

          {swipeEnabled && onExportComparison && (
            <button
              type="button"
              disabled={exportingComparison}
              onClick={onExportComparison}
              title={isRtl ? 'تنزيل صورة مقارنة (قبل/بعد)' : 'Download comparison PNG'}
              aria-label={isRtl ? 'تنزيل صورة مقارنة' : 'Download comparison PNG'}
              className="flex h-6 w-6 items-center justify-center rounded-md border border-emerald-400/50 bg-emerald-500/15 text-emerald-500 transition-colors hover:bg-emerald-500/25 cursor-pointer disabled:opacity-50"
            >
              <Download className="h-3 w-3" />
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            aria-label={isRtl ? 'إخفاء الأرشيف الفضائي' : 'Hide satellite archive'}
            className="rounded p-1 text-muted-foreground hover:bg-accent hover:text-foreground cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {swipeEnabled ? (
        <div className="grid grid-cols-2 gap-2 border-t border-border/50 pt-2 text-[11px]">
          <label className="flex flex-col gap-1">
            <span className="font-medium text-emerald-600 dark:text-emerald-300">
              {isRtl ? 'قبل (يسار الفاصل)' : 'Before (Left)'}
            </span>
            <select
              value={safeBeforeIdx}
              onChange={(e) => onBeforeIndexChange(Number(e.target.value))}
              className="h-7 rounded-md border border-border bg-background/80 px-2 text-[11px] text-foreground outline-none focus:border-emerald-400"
            >
              {frames.map((f, idx) => (
                <option key={f.date} value={idx}>
                  {isRtl ? f.labelAr : f.labelEn}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-medium text-sky-600 dark:text-sky-300">
              {isRtl ? 'بعد (يمين الفاصل)' : 'After (Right)'}
            </span>
            <select
              value={safeIdx}
              onChange={(e) => onChangeIndex(Number(e.target.value))}
              className="h-7 rounded-md border border-border bg-background/80 px-2 text-[11px] text-foreground outline-none focus:border-sky-400"
            >
              {frames.map((f, idx) => (
                <option key={f.date} value={idx}>
                  {isRtl ? f.labelAr : f.labelEn}
                </option>
              ))}
            </select>
          </label>
        </div>
      ) : (
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onChangeIndex((safeIdx - 1 + frames.length) % frames.length)}
            aria-label={isRtl ? 'الشهر السابق' : 'Previous month'}
            className="rounded p-1 text-muted-foreground hover:bg-accent hover:text-foreground cursor-pointer"
          >
            <SkipBack className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onTogglePlay}
            aria-label={isPlaying ? (isRtl ? 'إيقاف' : 'Pause') : isRtl ? 'تشغيل' : 'Play'}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-500/20 text-emerald-500 transition-colors hover:bg-emerald-500 hover:text-white cursor-pointer"
          >
            {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
          </button>
          <button
            type="button"
            onClick={() => onChangeIndex((safeIdx + 1) % frames.length)}
            aria-label={isRtl ? 'الشهر التالي' : 'Next month'}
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
            className="h-1 flex-1 cursor-pointer accent-emerald-400"
            aria-label={isRtl ? 'الجدول الزمني للصور الفضائية' : 'Satellite imagery timeline'}
          />

          <span
            className="min-w-[68px] shrink-0 text-end font-mono text-[11px] font-semibold text-emerald-600 dark:text-emerald-300 tabular-nums"
            dir={isRtl ? 'rtl' : 'ltr'}
          >
            {isRtl ? current.labelAr : current.labelEn}
          </span>
        </div>
      )}
    </div>
  );
}
