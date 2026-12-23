import {GripVertical} from 'lucide-react';
import {useEffect, useMemo, useRef, useState} from 'react';
import {buildGibsTileUrl, GIBS_LAYER_SPECS} from '@/services/adapters/gibs.adapter';
import type {GibsLayerMode} from '@/types/atlas';

function lonToTileX(lon: number, z: number): number {
  return ((lon + 180) / 360) * Math.pow(2, z);
}

function latToTileY(lat: number, z: number): number {
  const clamped = Math.max(-85.0511, Math.min(85.0511, lat));
  const rad = (clamped * Math.PI) / 180;
  return (
    ((1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2) *
    Math.pow(2, z)
  );
}

/**
 * Lightweight synchronized Web Mercator tile overlay clipped by a draggable vertical handle
 * to compare a "Before" NASA GIBS date against MapLibre's native "After" layer with ZERO extra WebGL context.
 */
export function GibsSwipeOverlay({
  mode,
  beforeDate,
  beforeLabel,
  afterLabel,
  lat,
  lon,
  zoom,
  splitPct,
  opacity = 0.85,
  onSplitChange,
}: {
  mode: GibsLayerMode;
  beforeDate: string;
  beforeLabel: string;
  afterLabel: string;
  lat: number;
  lon: number;
  zoom: number;
  splitPct: number;
  opacity?: number;
  onSplitChange: (pct: number) => void;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);
  const [size, setSize] = useState({w: 1280, h: 720});

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => setSize({w: el.clientWidth || 1280, h: el.clientHeight || 720});
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const handleMove = (e: PointerEvent) => {
      if (!draggingRef.current || !containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const pct = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 100;
      onSplitChange(Math.max(4, Math.min(96, pct)));
    };
    const handleUp = () => {
      draggingRef.current = false;
    };
    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
    };
  }, [onSplitChange]);

  const spec = GIBS_LAYER_SPECS[mode];
  const maxZ = spec.maxzoom;
  const tileZ = Math.max(1, Math.min(maxZ, Math.round(zoom)));
  const scaleFactor = Math.pow(2, zoom - tileZ);
  const tilePx = 256 * scaleFactor;
  const urlTemplate = useMemo(() => buildGibsTileUrl(spec, beforeDate), [spec, beforeDate]);

  const tiles = useMemo(() => {
    const n = Math.pow(2, tileZ);
    const centerTileX = lonToTileX(lon, tileZ);
    const centerTileY = latToTileY(lat, tileZ);
    const halfCols = Math.ceil(size.w / tilePx / 2) + 1;
    const halfRows = Math.ceil(size.h / tilePx / 2) + 1;
    const startX = Math.floor(centerTileX) - halfCols;
    const endX = Math.floor(centerTileX) + halfCols;
    const startY = Math.max(0, Math.floor(centerTileY) - halfRows);
    const endY = Math.min(n - 1, Math.floor(centerTileY) + halfRows);

    const out: Array<{key: string; src: string; left: number; top: number}> = [];
    for (let y = startY; y <= endY; y++) {
      for (let x = startX; x <= endX; x++) {
        const wrappedX = ((x % n) + n) % n;
        const left = size.w / 2 + (x - centerTileX) * tilePx;
        const top = size.h / 2 + (y - centerTileY) * tilePx;
        out.push({
          key: `${tileZ}-${x}-${y}`,
          src: urlTemplate
            .replace('{z}', String(tileZ))
            .replace('{x}', String(wrappedX))
            .replace('{y}', String(y)),
          left,
          top,
        });
      }
    }
    return out;
  }, [lat, lon, size.h, size.w, tilePx, tileZ, urlTemplate]);

  return (
    <div ref={containerRef} className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
      {/* Clipped BEFORE tiles layer */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          clipPath: `inset(0 ${100 - splitPct}% 0 0)`,
          opacity,
        }}
      >
        {tiles.map((t) => (
          <img
            key={t.key}
            src={t.src}
            alt=""
            draggable={false}
            referrerPolicy="no-referrer"
            className="absolute max-w-none select-none"
            style={{
              left: `${t.left}px`,
              top: `${t.top}px`,
              width: `${tilePx + 0.5}px`,
              height: `${tilePx + 0.5}px`,
            }}
          />
        ))}
      </div>

      {/* Before / After date corner badges */}
      <div
        dir="ltr"
        className="pointer-events-none absolute start-3 top-20 rounded-md border border-emerald-400/50 bg-slate-950/75 px-2.5 py-1 font-mono text-[11px] font-semibold text-emerald-300 backdrop-blur-md"
      >
        {beforeLabel}
      </div>
      <div
        dir="ltr"
        className="pointer-events-none absolute end-3 top-20 rounded-md border border-sky-400/50 bg-slate-950/75 px-2.5 py-1 font-mono text-[11px] font-semibold text-sky-300 backdrop-blur-md"
      >
        {afterLabel}
      </div>

      {/* Draggable vertical split divider */}
      <div
        role="slider"
        aria-label="Satellite comparison split slider"
        aria-valuemin={4}
        aria-valuemax={96}
        aria-valuenow={Math.round(splitPct)}
        tabIndex={0}
        onPointerDown={(e) => {
          e.preventDefault();
          draggingRef.current = true;
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft') onSplitChange(Math.max(4, splitPct - 3));
          if (e.key === 'ArrowRight') onSplitChange(Math.min(96, splitPct + 3));
        }}
        className="pointer-events-auto absolute inset-y-0 w-1 -translate-x-1/2 cursor-ew-resize bg-white/85 shadow-[0_0_16px_rgba(255,255,255,0.75)]"
        style={{left: `${splitPct}%`}}
      >
        <div className="absolute left-1/2 top-1/2 flex h-10 w-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-white/80 bg-slate-950/85 text-white shadow-xl backdrop-blur-md">
          <GripVertical className="h-4 w-4" aria-hidden="true" />
        </div>
      </div>
    </div>
  );
}
