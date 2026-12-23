import {ArrowLeftRight, Compass, Clock, RotateCcw, Ruler, X} from 'lucide-react';
import {useMemo} from 'react';
import {useI18n} from '@/hooks/useI18n';
import {computeFlightMeasure, formatFlightDuration} from '@/lib/geo/measure';
import {useAtlasStore} from '@/store/useAtlasStore';

export function MeasureToolBar() {
  const {isRtl} = useI18n();
  const measureMode = useAtlasStore((s) => s.measureMode);
  const measurePoints = useAtlasStore((s) => s.measurePoints);
  const swapMeasurePoints = useAtlasStore((s) => s.swapMeasurePoints);
  const clearMeasurePoints = useAtlasStore((s) => s.clearMeasurePoints);
  const setMeasureMode = useAtlasStore((s) => s.setMeasureMode);

  const result = useMemo(() => {
    if (measurePoints.length !== 2) return null;
    return computeFlightMeasure(measurePoints[0], measurePoints[1]);
  }, [measurePoints]);

  if (!measureMode) return null;

  return (
    <div className="pointer-events-auto flex w-[min(calc(100vw-1.5rem),540px)] flex-col gap-2 rounded-xl border border-cyan-400/45 bg-card/94 px-3.5 py-2.5 shadow-xl backdrop-blur-xl">
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-cyan-500/20 text-cyan-400">
            <Ruler className="h-3.5 w-3.5" />
          </span>
          <span className="truncate text-xs font-semibold text-foreground">
            {measurePoints.length === 0
              ? isRtl
                ? 'اضغط على النقطة الأولى (A) على الخريطة'
                : 'Click point A on the map'
              : measurePoints.length === 1
                ? isRtl
                  ? 'اضغط على النقطة الثانية (B) لرسم المسار الجوي'
                  : 'Click point B to draw great-circle route'
                : isRtl
                  ? 'مسار جوي مباشر (A → B) — اضغط مجدداً لبدء قياس جديد'
                  : 'Great-circle flight path (A → B) — click map to start new'}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          {result && (
            <button
              type="button"
              onClick={swapMeasurePoints}
              title={isRtl ? 'عكس الاتجاه (B → A)' : 'Reverse bearing (B → A)'}
              aria-label={isRtl ? 'عكس الاتجاه' : 'Reverse direction'}
              className="rounded-md p-1 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground cursor-pointer"
            >
              <ArrowLeftRight className="h-3.5 w-3.5" />
            </button>
          )}
          {measurePoints.length > 0 && (
            <button
              type="button"
              onClick={clearMeasurePoints}
              title={isRtl ? 'مسح النقاط' : 'Clear points'}
              aria-label={isRtl ? 'مسح النقاط' : 'Clear points'}
              className="rounded-md p-1 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setMeasureMode(false)}
            title={isRtl ? 'إغلاق أداة القياس' : 'Close measure tool'}
            aria-label={isRtl ? 'إغلاق أداة القياس' : 'Close measure tool'}
            className="rounded-md p-1 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {result && (
        <div className="grid grid-cols-3 gap-2 border-t border-border/60 pt-2">
          <div className="flex flex-col">
            <span className="text-[10px] text-muted-foreground">
              {isRtl ? 'المسافة' : 'Distance'}
            </span>
            <span dir="ltr" className="font-mono text-sm font-bold text-cyan-400 tabular-nums">
              {Math.round(result.distanceKm).toLocaleString(isRtl ? 'ar-EG' : 'en-US')}{' '}
              <span className="text-[10px] font-medium text-muted-foreground">km</span>
            </span>
            <span dir="ltr" className="font-mono text-[10px] text-muted-foreground tabular-nums">
              {Math.round(result.distanceNm).toLocaleString()} nm · {Math.round(result.distanceMi).toLocaleString()} mi
            </span>
          </div>

          <div className="flex flex-col border-x border-border/50 px-2">
            <span className="flex items-center gap-1 text-[10px] text-muted-foreground">
              <Compass className="h-3 w-3 text-cyan-400" />
              {isRtl ? 'الاتجاه الأولي' : 'Initial Bearing'}
            </span>
            <span dir="ltr" className="font-mono text-sm font-bold text-foreground tabular-nums">
              {Math.round(result.bearingDeg)}°
            </span>
            <span className="text-[10px] text-muted-foreground">
              {isRtl ? result.cardinalAr : result.cardinalEn}
            </span>
          </div>

          <div className="flex flex-col">
            <span className="flex items-center gap-1 text-[10px] text-muted-foreground">
              <Clock className="h-3 w-3 text-amber-400" />
              {isRtl ? 'وقت الطيران التقريبي' : 'Est. Flight Time'}
            </span>
            <span className="text-sm font-bold text-amber-400">
              {formatFlightDuration(result.flightMinutes, isRtl)}
            </span>
            <span dir="ltr" className="font-mono text-[10px] text-muted-foreground tabular-nums">
              ~{result.cruiseSpeedKmh} km/h
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
