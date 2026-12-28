import type {GeoJSONSource, Map as MapLibreMap, MapLayerMouseEvent} from 'maplibre-gl';
import {type MutableRefObject, useEffect, useRef} from 'react';
import {CATEGORY_META, type MilitaryCategory} from '@/data/military-systems';
import {buildGeoJsonCircle, buildTrackSegments} from '@/lib/military/simulator-engine';
import {useMilitarySimStore} from '@/store/useMilitarySimStore';

const SIM_IDS = {
  rangeSrc: 'saqr-sim-ranges',
  rangeFill: 'saqr-sim-ranges-fill',
  rangeLine: 'saqr-sim-ranges-line',
  routeSrc: 'saqr-sim-routes',
  routeLine: 'saqr-sim-routes-line',
  trailSrc: 'saqr-sim-trails',
  trailLine: 'saqr-sim-trails-line',
  pinsSrc: 'saqr-sim-pins',
  pinsCircle: 'saqr-sim-pins-circle',
  fxSrc: 'saqr-sim-fx',
  fxFill: 'saqr-sim-fx-fill',
  fxLine: 'saqr-sim-fx-line',
  unitsSrc: 'saqr-sim-units',
  unitsSymbol: 'saqr-sim-units-symbol',
  unitsLabel: 'saqr-sim-units-label',
} as const;

const SIM_ICON_SVG: Record<MilitaryCategory, string> = {
  aircraft:
    '<path d="M16 3 L19 13 L29 19 L29 22 L19 19 L19 25 L22 28 L22 30 L16 28 L10 30 L10 28 L13 25 L13 19 L3 22 L3 19 L13 13 Z" fill="COLOR" stroke="#0f172a" stroke-width="1.3" stroke-linejoin="round"/>',
  drone:
    '<g stroke="#0f172a" stroke-width="1.2"><line x1="8" y1="8" x2="24" y2="24" stroke="COLOR" stroke-width="2.6"/><line x1="24" y1="8" x2="8" y2="24" stroke="COLOR" stroke-width="2.6"/><circle cx="8" cy="8" r="4" fill="COLOR"/><circle cx="24" cy="8" r="4" fill="COLOR"/><circle cx="8" cy="24" r="4" fill="COLOR"/><circle cx="24" cy="24" r="4" fill="COLOR"/><rect x="13" y="13" width="6" height="6" rx="1.5" fill="#fff"/></g>',
  missile:
    '<path d="M16 2 L20 11 L20 22 L24 27 L20 27 L16 29 L12 27 L8 27 L12 22 L12 11 Z" fill="COLOR" stroke="#0f172a" stroke-width="1.3" stroke-linejoin="round"/>',
  artillery:
    '<g stroke="#0f172a" stroke-width="1.3"><rect x="7" y="18" width="18" height="9" rx="2.5" fill="COLOR"/><line x1="16" y1="18" x2="25" y2="6" stroke="COLOR" stroke-width="4" stroke-linecap="round"/><circle cx="11" cy="27" r="3" fill="#1e293b"/><circle cx="21" cy="27" r="3" fill="#1e293b"/></g>',
  ground:
    '<g stroke="#0f172a" stroke-width="1.3"><rect x="5" y="14" width="22" height="12" rx="3" fill="COLOR"/><rect x="10" y="9" width="12" height="7" rx="2" fill="COLOR"/><line x1="21" y1="12" x2="29" y2="12" stroke="COLOR" stroke-width="3" stroke-linecap="round"/></g>',
  naval:
    '<path d="M16 3 L22 14 L20 26 L16 29 L12 26 L10 14 Z" fill="COLOR" stroke="#0f172a" stroke-width="1.3" stroke-linejoin="round"/>',
  'air-defense':
    '<g stroke="#0f172a" stroke-width="1.3"><circle cx="16" cy="16" r="10" fill="none" stroke="COLOR" stroke-width="2.5"/><path d="M16 6 L19 16 L16 20 L13 16 Z" fill="COLOR"/><circle cx="16" cy="16" r="2.5" fill="#fff"/></g>',
};

function registerSimIcons(map: MapLibreMap): void {
  const categories = Object.keys(CATEGORY_META) as MilitaryCategory[];
  for (const cat of categories) {
    const iconId = `saqr-sim-icon-${cat}`;
    if (map.hasImage(iconId)) continue;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">${SIM_ICON_SVG[cat].replaceAll('COLOR', CATEGORY_META[cat].color)}</svg>`;
    const img = new Image(32, 32);
    img.onload = () => {
      if (!map.hasImage(iconId)) {
        try {
          map.addImage(iconId, img, {pixelRatio: 1});
        } catch {
          // Map disposed or already registered
        }
      }
    };
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  }
}

function ensureSimLayers(map: MapLibreMap): void {
  const emptyFc: GeoJSON.FeatureCollection = {type: 'FeatureCollection', features: []};
  const ensureSource = (id: string) => {
    if (!map.getSource(id)) {
      map.addSource(id, {type: 'geojson', data: emptyFc});
    }
  };

  ensureSource(SIM_IDS.rangeSrc);
  ensureSource(SIM_IDS.routeSrc);
  ensureSource(SIM_IDS.trailSrc);
  ensureSource(SIM_IDS.pinsSrc);
  ensureSource(SIM_IDS.fxSrc);
  ensureSource(SIM_IDS.unitsSrc);

  if (!map.getLayer(SIM_IDS.rangeFill)) {
    map.addLayer({
      id: SIM_IDS.rangeFill,
      type: 'fill',
      source: SIM_IDS.rangeSrc,
      paint: {
        'fill-color': ['get', 'color'],
        'fill-opacity': 0.06,
      },
    });
  }
  if (!map.getLayer(SIM_IDS.rangeLine)) {
    map.addLayer({
      id: SIM_IDS.rangeLine,
      type: 'line',
      source: SIM_IDS.rangeSrc,
      paint: {
        'line-color': ['get', 'color'],
        'line-width': 1.2,
        'line-opacity': 0.55,
        'line-dasharray': [4, 3],
      },
    });
  }
  if (!map.getLayer(SIM_IDS.routeLine)) {
    map.addLayer({
      id: SIM_IDS.routeLine,
      type: 'line',
      source: SIM_IDS.routeSrc,
      paint: {
        'line-color': ['get', 'color'],
        'line-width': 2,
        'line-opacity': 0.72,
        'line-dasharray': [5, 4],
      },
    });
  }
  if (!map.getLayer(SIM_IDS.trailLine)) {
    map.addLayer({
      id: SIM_IDS.trailLine,
      type: 'line',
      source: SIM_IDS.trailSrc,
      paint: {
        'line-color': ['get', 'color'],
        'line-width': 2.6,
        'line-opacity': 0.9,
      },
    });
  }
  if (!map.getLayer(SIM_IDS.fxFill)) {
    map.addLayer({
      id: SIM_IDS.fxFill,
      type: 'fill',
      source: SIM_IDS.fxSrc,
      paint: {
        'fill-color': ['get', 'color'],
        'fill-opacity': ['get', 'fillOpacity'],
      },
    });
  }
  if (!map.getLayer(SIM_IDS.fxLine)) {
    map.addLayer({
      id: SIM_IDS.fxLine,
      type: 'line',
      source: SIM_IDS.fxSrc,
      paint: {
        'line-color': ['get', 'strokeColor'],
        'line-width': ['get', 'lineWidth'],
        'line-opacity': ['get', 'lineOpacity'],
      },
    });
  }
  if (!map.getLayer(SIM_IDS.pinsCircle)) {
    map.addLayer({
      id: SIM_IDS.pinsCircle,
      type: 'circle',
      source: SIM_IDS.pinsSrc,
      paint: {
        'circle-radius': ['case', ['==', ['get', 'kind'], 'dest'], 5.5, 4.5],
        'circle-color': ['get', 'color'],
        'circle-stroke-width': 2,
        'circle-stroke-color': '#0f172a',
      },
    });
  }
  if (!map.getLayer(SIM_IDS.unitsSymbol)) {
    map.addLayer({
      id: SIM_IDS.unitsSymbol,
      type: 'symbol',
      source: SIM_IDS.unitsSrc,
      layout: {
        'icon-image': ['concat', 'saqr-sim-icon-', ['get', 'category']],
        'icon-size': ['case', ['get', 'selected'], 1.15, 0.95],
        'icon-rotate': ['get', 'headingDeg'],
        'icon-rotation-alignment': 'map',
        'icon-allow-overlap': true,
        'icon-ignore-placement': true,
      },
    });
  }
  if (!map.getLayer(SIM_IDS.unitsLabel)) {
    map.addLayer({
      id: SIM_IDS.unitsLabel,
      type: 'symbol',
      source: SIM_IDS.unitsSrc,
      layout: {
        'text-field': ['get', 'callsign'],
        'text-size': 10,
        'text-offset': [0, 1.9],
        'text-anchor': 'top',
        'text-allow-overlap': false,
      },
      paint: {
        'text-color': '#f8fafc',
        'text-halo-color': 'rgba(15, 23, 42, 0.88)',
        'text-halo-width': 1.5,
      },
    });
  }
}

export function useMilitarySimulatorMapLayer({
  mapRef,
  containerRef,
  styleReadyRef,
  styleRevision,
}: {
  mapRef: MutableRefObject<MapLibreMap | null>;
  containerRef: MutableRefObject<HTMLDivElement | null>;
  styleReadyRef: MutableRefObject<boolean>;
  styleRevision: number;
}): void {
  const units = useMilitarySimStore((s) => s.units);
  const effects = useMilitarySimStore((s) => s.effects);
  const selectedUnitId = useMilitarySimStore((s) => s.selectedUnitId);
  const showRangeRings = useMilitarySimStore((s) => s.showRangeRings);
  const showTrails = useMilitarySimStore((s) => s.showTrails);
  const isPlaying = useMilitarySimStore((s) => s.isPlaying);
  const placementMode = useMilitarySimStore((s) => s.placementMode);
  const stepSimulation = useMilitarySimStore((s) => s.stepSimulation);
  const deployUnit = useMilitarySimStore((s) => s.deployUnit);
  const selectUnit = useMilitarySimStore((s) => s.selectUnit);

  const lastFrameRef = useRef<number | null>(null);

  // Register layers & drag-and-drop dropzone on the existing MapLibre container
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const handleDragOver = (e: DragEvent) => {
      if (e.dataTransfer?.types.includes('application/x-saqr-sim-system')) {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'copy';
      }
    };

    const handleDrop = (e: DragEvent) => {
      const systemId = e.dataTransfer?.getData('application/x-saqr-sim-system');
      const map = mapRef.current;
      if (!systemId || !map) return;
      e.preventDefault();
      const rect = container.getBoundingClientRect();
      const lngLat = map.unproject([e.clientX - rect.left, e.clientY - rect.top]);
      deployUnit(systemId, [lngLat.lng, lngLat.lat]);
    };

    container.addEventListener('dragover', handleDragOver);
    container.addEventListener('drop', handleDrop);
    return () => {
      container.removeEventListener('dragover', handleDragOver);
      container.removeEventListener('drop', handleDrop);
    };
  }, [containerRef, mapRef, deployUnit]);

  // Update cursor during simulator placement modes
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !styleReadyRef.current) return;
    if (placementMode.kind !== 'idle') {
      map.getCanvas().style.cursor = 'crosshair';
    } else if (!map.getCanvas().style.cursor || map.getCanvas().style.cursor === 'crosshair') {
      map.getCanvas().style.cursor = '';
    }
  }, [mapRef, styleReadyRef, placementMode, styleRevision]);

  // Bind click selection on deployed unit markers (only when not placing)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !styleReadyRef.current) return;
    ensureSimLayers(map);
    registerSimIcons(map);

    const onUnitClick = (e: MapLayerMouseEvent) => {
      const currentPlacement = useMilitarySimStore.getState().placementMode;
      if (currentPlacement.kind !== 'idle') return;
      const unitId = e.features?.[0]?.properties?.id;
      if (typeof unitId === 'string' && unitId) {
        selectUnit(unitId);
        useMilitarySimStore.getState().setOpen(true);
        useMilitarySimStore.getState().setActiveTab('control');
      }
    };

    map.on('click', SIM_IDS.unitsSymbol, onUnitClick);
    return () => {
      map.off('click', SIM_IDS.unitsSymbol, onUnitClick);
    };
  }, [mapRef, styleReadyRef, styleRevision, selectUnit]);

  // Smooth requestAnimationFrame simulation & visual FX tick (only active when playing or FX alive)
  useEffect(() => {
    const needsLoop = isPlaying || effects.length > 0;
    if (!needsLoop) {
      lastFrameRef.current = null;
      return;
    }

    let rafId = 0;
    let lastStoreTick = 0;
    const loop = (nowPerf: number) => {
      if (lastFrameRef.current === null) {
        lastFrameRef.current = nowPerf;
      }
      // Cap store updates to ~20 fps for ultra-smooth canvas rendering with minimal React overhead
      if (nowPerf - lastStoreTick >= 50) {
        const dtSec = Math.min(0.2, (nowPerf - lastFrameRef.current) / 1000);
        lastFrameRef.current = nowPerf;
        lastStoreTick = nowPerf;
        stepSimulation(dtSec, Date.now());
      }
      rafId = window.requestAnimationFrame(loop);
    };
    rafId = window.requestAnimationFrame(loop);
    return () => {
      window.cancelAnimationFrame(rafId);
      lastFrameRef.current = null;
    };
  }, [isPlaying, effects.length, stepSimulation]);

  // Push GeoJSON updates into MapLibre sources
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !styleReadyRef.current) return;
    ensureSimLayers(map);
    registerSimIcons(map);

    const rangeFeatures: GeoJSON.Feature[] = [];
    const routeFeatures: GeoJSON.Feature[] = [];
    const trailFeatures: GeoJSON.Feature[] = [];
    const pinFeatures: GeoJSON.Feature[] = [];
    const unitFeatures: GeoJSON.Feature[] = [];

    for (const unit of units) {
      const catColor = CATEGORY_META[unit.category].color;

      if (showRangeRings) {
        rangeFeatures.push({
          type: 'Feature',
          properties: {id: unit.id, color: catColor},
          geometry: {
            type: 'Polygon',
            coordinates: [buildGeoJsonCircle(unit.origin, unit.rangeKm, 56)],
          },
        });
        if (
          unit.controlLinkRangeKm &&
          unit.controlLinkRangeKm > 0 &&
          Math.abs(unit.controlLinkRangeKm - unit.rangeKm) > 1
        ) {
          rangeFeatures.push({
            type: 'Feature',
            properties: {
              id: `${unit.id}-rc`,
              color: unit.linkActive === false ? '#ef4444' : '#06b6d4',
            },
            geometry: {
              type: 'Polygon',
              coordinates: [buildGeoJsonCircle(unit.origin, unit.controlLinkRangeKm, 48)],
            },
          });
        }
      }

      if (unit.destination) {
        const segments = buildTrackSegments(unit.origin, unit.destination, 40);
        for (const seg of segments) {
          routeFeatures.push({
            type: 'Feature',
            properties: {
              id: unit.id,
              color: unit.inRange ? catColor : '#ef4444',
            },
            geometry: {type: 'LineString', coordinates: seg},
          });
        }
        pinFeatures.push({
          type: 'Feature',
          properties: {kind: 'dest', color: unit.inRange ? '#f97316' : '#ef4444'},
          geometry: {type: 'Point', coordinates: unit.destination},
        });
      }

      pinFeatures.push({
        type: 'Feature',
        properties: {kind: 'origin', color: catColor},
        geometry: {type: 'Point', coordinates: unit.origin},
      });

      if (showTrails && unit.trail.length >= 2) {
        trailFeatures.push({
          type: 'Feature',
          properties: {id: unit.id, color: catColor},
          geometry: {type: 'LineString', coordinates: unit.trail},
        });
      }

      unitFeatures.push({
        type: 'Feature',
        properties: {
          id: unit.id,
          callsign: unit.callsign,
          category: unit.category,
          headingDeg: unit.headingDeg,
          selected: unit.id === selectedUnitId,
        },
        geometry: {type: 'Point', coordinates: unit.position},
      });
    }

    // Cinematic multi-ring arrival impact FX (strictly illustrative visual rings)
    const nowMs = Date.now();
    const fxFeatures: GeoJSON.Feature[] = [];
    for (const fx of effects) {
      const elapsed = nowMs - fx.createdAtMs;
      if (elapsed < 0 || elapsed >= fx.durationMs) continue;
      const t = elapsed / fx.durationMs;
      const easeOut = 1 - Math.pow(1 - t, 3);
      const isExplosionStyle = fx.category === 'missile' || fx.category === 'artillery';
      const outerRadius = Math.max(2, fx.radiusKm * (0.18 + 0.82 * easeOut));
      const innerRadius = Math.max(1, fx.radiusKm * (0.08 + 0.45 * easeOut));

      // Outer shockwave ring
      fxFeatures.push({
        type: 'Feature',
        properties: {
          color: isExplosionStyle ? '#f97316' : CATEGORY_META[fx.category].color,
          strokeColor: isExplosionStyle ? '#ef4444' : CATEGORY_META[fx.category].color,
          fillOpacity: Math.max(0, (1 - t) * 0.22),
          lineOpacity: Math.max(0, (1 - t) * 0.9),
          lineWidth: 2.5 - t * 1.4,
        },
        geometry: {
          type: 'Polygon',
          coordinates: [buildGeoJsonCircle([fx.lon, fx.lat], outerRadius, 40)],
        },
      });
      // Inner core flash fading faster
      if (t < 0.7) {
        const innerFade = 1 - t / 0.7;
        fxFeatures.push({
          type: 'Feature',
          properties: {
            color: isExplosionStyle ? '#fef08a' : '#e0f2fe',
            strokeColor: isExplosionStyle ? '#f97316' : CATEGORY_META[fx.category].color,
            fillOpacity: innerFade * 0.55,
            lineOpacity: innerFade * 0.8,
            lineWidth: 1.5,
          },
          geometry: {
            type: 'Polygon',
            coordinates: [buildGeoJsonCircle([fx.lon, fx.lat], innerRadius, 28)],
          },
        });
      }
    }

    (map.getSource(SIM_IDS.rangeSrc) as GeoJSONSource | undefined)?.setData({
      type: 'FeatureCollection',
      features: rangeFeatures,
    });
    (map.getSource(SIM_IDS.routeSrc) as GeoJSONSource | undefined)?.setData({
      type: 'FeatureCollection',
      features: routeFeatures,
    });
    (map.getSource(SIM_IDS.trailSrc) as GeoJSONSource | undefined)?.setData({
      type: 'FeatureCollection',
      features: trailFeatures,
    });
    (map.getSource(SIM_IDS.pinsSrc) as GeoJSONSource | undefined)?.setData({
      type: 'FeatureCollection',
      features: pinFeatures,
    });
    (map.getSource(SIM_IDS.fxSrc) as GeoJSONSource | undefined)?.setData({
      type: 'FeatureCollection',
      features: fxFeatures,
    });
    (map.getSource(SIM_IDS.unitsSrc) as GeoJSONSource | undefined)?.setData({
      type: 'FeatureCollection',
      features: unitFeatures,
    });
  }, [
    mapRef,
    styleReadyRef,
    styleRevision,
    units,
    effects,
    selectedUnitId,
    showRangeRings,
    showTrails,
  ]);
}
