import {
  ArrowLeftRight,
  ChevronDown,
  Clock,
  Compass,
  RotateCcw,
  Ruler,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';
import {useMemo, useState} from 'react';
import {useI18n} from '@/hooks/useI18n';
import {computeMultiStopRoute, formatFlightDuration} from '@/lib/geo/measure';
import {useAtlasStore} from '@/store/useAtlasStore';

const STOP_LETTERS = 'ABCDEFGHIJ';

export function MeasureToolBar() {
  const {isRtl} = useI18n();
  const measureMode = useAtlasStore((s) => s.measureMode);
  const measurePoints = useAtlasStore((s) => s.measurePoints);
  const undoLastMeasurePoint = useAtlasStore((s) => s.undoLastMeasurePoint);
  const removeMeasurePoint = useAtlasStore((s) => s.removeMeasurePoint);
  const swapMeasurePoints = useAtlasStore((s) => s.swapMeasurePoints);
  const clearMeasurePoints = useAtlasStore((s) => s.clearMeasurePoints);
  const setMeasureMode = useAtlasStore((s) => s.setMeasureMode);

  const [legsOpen, setLegsOpen] = useState(false);

  const route = useMemo(() => {
    if (measurePoints.length < 2) return null;
    return computeMultiStopRoute(measurePoints);
  }, [measurePoints]);

  if (!measureMode) return null;

  const stopLabel = (idx: number) => STOP_LETTERS[idx] ?? String(idx + 1);
  const lastLeg = route?.legs[route.legs.length - 1] ?? null;

  return (
    <div className="pointer-events-auto flex w-[min(calc(100vw-1.5rem),580px)] flex-col gap-2 rounded-xl border border-cyan-400/45 bg-card/95 px-3.5 py-2.5 shadow-xl backdrop-blur-xl">
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-cyan-500/20 text-cyan-400">
            <Ruler className="h-3.5 w-3.5" />
          </span>
          <span className="truncate text-xs font-semibold text-foreground">
            {measurePoints.length === 0
              ? isRtl
                ? 'اضغط لإضافة النقطة (A) — يدعم حتى 10 محطات'
                : 'Click map to place stop A (up to 10 stops)'
              : measurePoints.length === 1
                ? isRtl
                  ? 'اضغط لإضافة المحطة (B) لرسم المسار الجوي'
                  : 'Click map to place stop B'
                : isRtl
                  ? `مسار متعدد النقاط (${measurePoints.length} محطات) — اضغط لإضافة ${stopLabel(measurePoints.length)}`
                  : `Multi-stop route (${measurePoints.length} stops) — click to add ${measurePoints.length < 10 ? stopLabel(measurePoints.length) : 'max'}`}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          {measurePoints.length > 0 && (
            <button
              type="button"
              onClick={undoLastMeasurePoint}
              title={isRtl ? 'تراجع عن آخر نقطة' : 'Undo last stop'}
              aria-label={isRtl ? 'تراجع عن آخر نقطة' : 'Undo last stop'}
              className="rounded-md p-1 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground cursor-pointer"
            >
              <Undo2 className="h-3.5 w-3.5" />
            </button>
          )}
          {route && (
            <button
              type="button"
              onClick={swapMeasurePoints}
              title={isRtl ? 'عكس اتجاه المسار' : 'Reverse route'}
              aria-label={isRtl ? 'عكس اتجاه المسار' : 'Reverse route'}
              className="rounded-md p-1 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground cursor-pointer"
            >
              <ArrowLeftRight className="h-3.5 w-3.5" />
            </button>
          )}
          {measurePoints.length > 0 && (
            <button
              type="button"
              onClick={() => {
                clearMeasurePoints();
                setLegsOpen(false);
              }}
              title={isRtl ? 'مسح المسار بالكامل' : 'Clear route'}
              aria-label={isRtl ? 'مسح المسار' : 'Clear route'}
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

      {route && (
        <>
          <div className="grid grid-cols-3 gap-2 border-t border-border/60 pt-2">
            <div className="flex flex-col">
              <span className="text-[10px] text-muted-foreground">
                {isRtl ? 'إجمالي المسافة' : 'Total Distance'}
              </span>
              <span dir="ltr" className="font-mono text-sm font-bold text-cyan-400 tabular-nums">
                {Math.round(route.totalDistanceKm).toLocaleString(isRtl ? 'ar-EG' : 'en-US')}{' '}
                <span className="text-[10px] font-medium text-muted-foreground">km</span>
              </span>
              <span dir="ltr" className="font-mono text-[10px] text-muted-foreground tabular-nums">
                {Math.round(route.totalDistanceNm).toLocaleString()} nm ·{' '}
                {Math.round(route.totalDistanceMi).toLocaleString()} mi
              </span>
            </div>

            <div className="flex flex-col border-x border-border/50 px-2">
              <span className="flex items-center gap-1 text-[10px] text-muted-foreground">
                <Compass className="h-3 w-3 text-cyan-400" />
                {isRtl
                  ? route.legs.length > 1
                    ? 'اتجاه آخر جزء'
                    : 'الاتجاه الأولي'
                  : route.legs.length > 1
                    ? 'Last Leg Bearing'
                    : 'Initial Bearing'}
              </span>
              <span dir="ltr" className="font-mono text-sm font-bold text-foreground tabular-nums">
                {lastLeg ? `${Math.round(lastLeg.bearingDeg)}°` : '—'}
              </span>
              <span className="text-[10px] text-muted-foreground">
                {lastLeg ? (isRtl ? lastLeg.cardinalAr : lastLeg.cardinalEn) : ''}
              </span>
            </div>

            <div className="flex flex-col">
              <span className="flex items-center gap-1 text-[10px] text-muted-foreground">
                <Clock className="h-3 w-3 text-amber-400" />
                {isRtl ? 'إجمالي الطيران' : 'Total Flight'}
              </span>
              <span className="text-sm font-bold text-amber-400">
                {formatFlightDuration(route.totalFlightMinutes, isRtl)}
              </span>
              <span dir="ltr" className="font-mono text-[10px] text-muted-foreground tabular-nums">
                {route.legs.length} {isRtl ? 'أجزاء' : route.legs.length === 1 ? 'leg' : 'legs'}
              </span>
            </div>
          </div>

          {/* Expandable per-leg breakdown */}
          {route.legs.length > 0 && (
            <div className="border-t border-border/50 pt-1.5">
              <button
                type="button"
                onClick={() => setLegsOpen((p) => !p)}
                className="flex w-full items-center justify-between text-[11px] font-medium text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <span>
                  {isRtl
                    ? `تفاصيل المحطات والمسافات (${measurePoints.length})`
                    : `Stop-by-stop breakdown (${measurePoints.length} stops)`}
                </span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform ${legsOpen ? 'rotate-180' : ''}`}
                />
              </button>

              {legsOpen && (
                <ul className="saqr-scroll mt-1.5 max-h-32 space-y-1 overflow-y-auto pe-1 text-[11px]">
                  {route.legs.map((leg, i) => (
                    <li
                      key={`${i}-${leg.distanceKm}`}
                      className="flex items-center justify-between gap-2 rounded-md bg-background/55 px-2 py-1"
                    >
                      <span dir="ltr" className="font-mono font-semibold text-cyan-400">
                        {stopLabel(i)} → {stopLabel(i + 1)}
                      </span>
                      <span dir="ltr" className="font-mono text-foreground tabular-nums">
                        {Math.round(leg.distanceKm).toLocaleString()} km
                      </span>
                      <span dir="ltr" className="font-mono text-muted-foreground tabular-nums">
                        {Math.round(leg.bearingDeg)}° · {formatFlightDuration(leg.flightMinutes, isRtl)}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeMeasurePoint(i + 1)}
                        aria-label={`Remove stop ${stopLabel(i + 1)}`}
                        className="rounded p-0.5 text-muted-foreground hover:text-rose-500 cursor-pointer"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
