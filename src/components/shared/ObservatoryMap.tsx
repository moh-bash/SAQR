import {AlertCircle, Compass, Layers, RefreshCw, RotateCcw} from 'lucide-react';
import {
  AttributionControl,
  Map as MapLibreMap,
  NavigationControl,
  type MapMouseEvent,
} from 'maplibre-gl';
import {useCallback, useEffect, useRef, useState} from 'react';
import {Button} from '@/components/ui/button';
import {APP_CONFIG} from '@/config/app.config';
import {useI18n} from '@/hooks/useI18n';
import {useTheme} from '@/hooks/useTheme';
import {PLANNED_MAP_LAYERS} from '@/lib/map/layer-utils';
import {MAP_STYLE_PRESETS, resolveMapStyle} from '@/lib/map/map-styles';
import {ensureMapLibreWorker} from '@/lib/map/ensure-worker';
import {cn} from '@/lib/utils/cn';
import {formatCoordinate} from '@/lib/utils/format';
import {usePreferencesStore} from '@/store/usePreferencesStore';
import type {GeoJsonLayerSpec, MapStatus, MapStylePresetId, MapViewState} from '@/types/map';

export interface ObservatoryMapProps {
  initialView?: MapViewState;
  stylePreset?: MapStylePresetId;
  layers?: readonly GeoJsonLayerSpec[];
  showControls?: boolean;
  className?: string;
  heightClassName?: string;
  onViewChange?: (view: MapViewState) => void;
}

function isWebGLSupported(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl2') || canvas.getContext('webgl') || canvas.getContext('experimental-webgl')),
    );
  } catch {
    return false;
  }
}

export function ObservatoryMap({
  initialView = APP_CONFIG.defaultMapView,
  stylePreset,
  layers = PLANNED_MAP_LAYERS,
  showControls = true,
  className,
  heightClassName = 'h-[420px] sm:h-[480px]',
  onViewChange,
}: ObservatoryMapProps) {
  const {t} = useI18n();
  const {isDark} = useTheme();
  const preferredStyle = usePreferencesStore((state) => state.mapStylePreset);
  const setPreferredStyle = usePreferencesStore((state) => state.setMapStylePreset);
  const showCoordinates = usePreferencesStore((state) => state.showMapCoordinates);

  const activePreset: MapStylePresetId = stylePreset ?? preferredStyle;

  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const fallbackAttemptedRef = useRef(false);

  const [status, setStatus] = useState<MapStatus>('initializing');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [usingFallbackStyle, setUsingFallbackStyle] = useState(false);
  const [layersOpen, setLayersOpen] = useState(false);
  const [pointerCoords, setPointerCoords] = useState<{lat: number; lng: number} | null>(null);
  const [viewZoom, setViewZoom] = useState<number>(initialView.zoom);

  const initMap = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;

    if (!isWebGLSupported()) {
      setStatus('error');
      setErrorMessage(t.map.webglUnavailable);
      return;
    }

    setStatus('initializing');
    setErrorMessage(null);
    setUsingFallbackStyle(false);
    fallbackAttemptedRef.current = false;

    if (mapRef.current) {
      mapRef.current.remove();
      mapRef.current = null;
    }

    try {
      ensureMapLibreWorker();
      const style = resolveMapStyle(activePreset, isDark);
      const map = new MapLibreMap({
        container,
        style,
        center: [initialView.longitude, initialView.latitude],
        zoom: initialView.zoom,
        bearing: initialView.bearing ?? 0,
        pitch: initialView.pitch ?? 0,
        attributionControl: false,
        renderWorldCopies: true,
        maxPitch: 60,
      });

      map.addControl(
        new AttributionControl({
          compact: false,
          customAttribution: usingFallbackStyle
            ? MAP_STYLE_PRESETS.graticule.attribution
            : MAP_STYLE_PRESETS[activePreset].attribution,
        }),
        'bottom-right',
      );

      map.addControl(
        new NavigationControl({
          visualizePitch: false,
          showCompass: true,
        }),
        'top-right',
      );

      map.on('load', () => {
        setStatus('ready');
      });

      map.on('error', () => {
        if (activePreset !== 'graticule' && !fallbackAttemptedRef.current) {
          fallbackAttemptedRef.current = true;
          setUsingFallbackStyle(true);
          map.setStyle(resolveMapStyle('graticule', isDark));
          setStatus('ready');
        }
      });

      map.on('mousemove', (event: MapMouseEvent) => {
        setPointerCoords({lat: event.lngLat.lat, lng: event.lngLat.lng});
      });

      map.on('mouseout', () => {
        setPointerCoords(null);
      });

      map.on('moveend', () => {
        const center = map.getCenter();
        const zoom = map.getZoom();
        setViewZoom(zoom);
        onViewChange?.({
          longitude: center.lng,
          latitude: center.lat,
          zoom,
          bearing: map.getBearing(),
          pitch: map.getPitch(),
        });
      });

      mapRef.current = map;
    } catch (error) {
      setStatus('error');
      setErrorMessage(
        error instanceof Error ? error.message : t.map.unavailableDefault,
      );
    }
  }, [activePreset, initialView.bearing, initialView.latitude, initialView.longitude, initialView.pitch, initialView.zoom, isDark, onViewChange, t.map.unavailableDefault, t.map.webglUnavailable, usingFallbackStyle]);

  useEffect(() => {
    initMap();
    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
    // Intentionally re-initialize only when preset or theme changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activePreset, isDark]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || typeof ResizeObserver === 'undefined') return;

    const observer = new ResizeObserver(() => {
      mapRef.current?.resize();
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  const handleResetView = () => {
    mapRef.current?.flyTo({
      center: [initialView.longitude, initialView.latitude],
      zoom: initialView.zoom,
      bearing: 0,
      pitch: 0,
      duration: 600,
    });
  };

  const handlePresetChange = (preset: MapStylePresetId) => {
    setPreferredStyle(preset);
  };

  return (
    <div
      className={cn(
        'relative flex w-full flex-col overflow-hidden rounded-lg border border-border bg-card',
        className,
      )}
    >
      {showControls && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-2.5">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Compass className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
            <span className="font-medium text-foreground">{t.map.engineTitle}</span>
            <span aria-hidden="true">·</span>
            <span>
              {usingFallbackStyle
                ? t.map.graticuleFallback
                : t.map.presets[activePreset].shortLabel}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <div
              role="group"
              aria-label={t.preferencesDialog.mapStyleLabel}
              className="flex items-center rounded-md border border-border bg-muted/60 p-0.5"
            >
              {(Object.keys(MAP_STYLE_PRESETS) as MapStylePresetId[]).map((presetKey) => {
                const isActive = activePreset === presetKey;
                return (
                  <button
                    key={presetKey}
                    type="button"
                    onClick={() => handlePresetChange(presetKey)}
                    className={cn(
                      'rounded px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer',
                      isActive
                        ? 'bg-card text-foreground'
                        : 'text-muted-foreground hover:text-foreground',
                    )}
                  >
                    {t.map.presets[presetKey].shortLabel}
                  </button>
                );
              })}
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => setLayersOpen((open) => !open)}
              aria-expanded={layersOpen}
              className="h-7 px-2.5 text-xs"
            >
              <Layers className="h-3.5 w-3.5" />
              {t.map.layersButton}
            </Button>

            <Button
              variant="outline"
              size="icon-sm"
              onClick={handleResetView}
              aria-label={t.map.resetView}
              title={t.map.resetView}
              className="h-7 w-7"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      )}

      <div className={cn('relative w-full', heightClassName)}>
        <div
          ref={containerRef}
          dir="ltr"
          className="h-full w-full cursor-crosshair"
          aria-label={t.map.canvasAria}
        />

        {status === 'initializing' && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-background/70">
            <p className="text-xs text-muted-foreground">{t.map.initializing}</p>
          </div>
        )}

        {status === 'error' && (
          <div
            role="alert"
            className="absolute inset-0 flex flex-col items-center justify-center bg-card px-6 text-center"
          >
            <AlertCircle className="mb-3 h-6 w-6 text-muted-foreground" aria-hidden="true" />
            <h3 className="font-display text-sm font-semibold text-foreground">
              {t.map.unavailableTitle}
            </h3>
            <p className="mt-1 max-w-md text-xs text-muted-foreground">
              {errorMessage ?? t.map.unavailableDefault}
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              <Button variant="outline" size="sm" onClick={initMap}>
                <RefreshCw className="h-3.5 w-3.5" />
                {t.map.retryMap}
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => handlePresetChange('graticule')}
              >
                {t.map.switchToGraticule}
              </Button>
            </div>
          </div>
        )}

        {showCoordinates && status === 'ready' && (
          <div
            dir="ltr"
            className="pointer-events-none absolute bottom-2 left-2 flex items-center gap-2 rounded border border-border bg-card/90 px-2.5 py-1 font-mono text-[11px] text-muted-foreground tabular-nums"
          >
            <span>
              {pointerCoords
                ? `${formatCoordinate(pointerCoords.lat, 'lat')}  ${formatCoordinate(pointerCoords.lng, 'lng')}`
                : `${formatCoordinate(initialView.latitude, 'lat')}  ${formatCoordinate(initialView.longitude, 'lng')}`}
            </span>
            <span aria-hidden="true">·</span>
            <span>z{viewZoom.toFixed(2)}</span>
          </div>
        )}

        {layersOpen && (
          <div className="absolute end-3 top-3 z-10 w-72 rounded-md border border-border bg-popover p-3">
            <div className="mb-2 flex items-center justify-between border-b border-border pb-2">
              <span className="text-xs font-semibold text-foreground">
                {t.map.preparedLayersTitle}
              </span>
              <span className="font-mono text-[11px] text-muted-foreground">
                {t.map.zeroActive}
              </span>
            </div>
            <ul className="space-y-2">
              {layers.map((layer) => (
                <li
                  key={layer.id}
                  className="flex flex-col gap-0.5 border-b border-border/60 pb-2 last:border-b-0 last:pb-0"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-foreground">
                      {t.map.layers[layer.id] ?? layer.label}
                    </span>
                    <span className="font-mono text-[11px] text-muted-foreground shrink-0">
                      {layer.plannedPhase}
                    </span>
                  </div>
                  <span className="text-[11px] text-muted-foreground">
                    {layer.geometryType}
                    {layer.cluster?.enabled ? ` · ${t.map.clusteringReady}` : ''}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
