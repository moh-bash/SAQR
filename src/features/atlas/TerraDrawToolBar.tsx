import {useMemo, useState} from 'react';
import area from '@turf/area';
import length from '@turf/length';
import {
  Activity,
  Anchor,
  ChevronDown,
  ChevronUp,
  Circle,
  Download,
  Flame,
  Landmark,
  MapPin,
  Minus,
  MousePointer2,
  Pentagon,
  Pencil,
  Plane,
  PlaneLanding,
  Ship,
  Square,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import {
  analyzeEntitiesInPolygons,
  extractPolygons,
  type SpatialDatasets,
} from '@/lib/geo/spatial-analysis';
import {useAtlasStore} from '@/store/useAtlasStore';
import type {LanguageMode} from '@/types/preferences';

export type TerraDrawToolMode =
  | 'select'
  | 'point'
  | 'linestring'
  | 'polygon'
  | 'rectangle'
  | 'circle'
  | 'freehand';

type AnalysisCategory =
  | 'airports'
  | 'earthquakes'
  | 'heritage'
  | 'aircraft'
  | 'vessels'
  | 'powerPlants'
  | 'ports'
  | 'disasters';

interface TerraDrawToolBarProps {
  language: LanguageMode;
  activeMode: TerraDrawToolMode;
  onModeChange: (mode: TerraDrawToolMode) => void;
  features: GeoJSON.Feature[];
  datasets: SpatialDatasets;
  datasetsLoading?: boolean;
  onClearAll: () => void;
  onExportGeoJson: () => void;
  onClose: () => void;
}

function computeStats(features: GeoJSON.Feature[]) {
  let totalAreaM2 = 0;
  let totalLengthKm = 0;
  let polygons = 0;
  let lines = 0;
  let points = 0;

  for (const f of features) {
    if (!f.geometry) continue;
    const t = f.geometry.type;
    if (t === 'Point' || t === 'MultiPoint') {
      points += 1;
    } else if (t === 'LineString' || t === 'MultiLineString') {
      lines += 1;
      try {
        totalLengthKm += length(f as GeoJSON.Feature<GeoJSON.LineString | GeoJSON.MultiLineString>, {
          units: 'kilometers',
        });
      } catch {
        // Ignore invalid geometries while sketching
      }
    } else if (t === 'Polygon' || t === 'MultiPolygon') {
      polygons += 1;
      try {
        totalAreaM2 += area(f as GeoJSON.Feature<GeoJSON.Polygon | GeoJSON.MultiPolygon>);
      } catch {
        // Ignore invalid geometries while sketching
      }
    }
  }

  return {
    count: features.length,
    points,
    lines,
    polygons,
    totalAreaKm2: totalAreaM2 / 1_000_000,
    totalAreaM2,
    totalLengthKm,
  };
}

export function TerraDrawToolBar({
  language,
  activeMode,
  onModeChange,
  features,
  datasets,
  datasetsLoading = false,
  onClearAll,
  onExportGeoJson,
  onClose,
}: TerraDrawToolBarProps) {
  const isRtl = language === 'ar';
  const [analysisExpanded, setAnalysisExpanded] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<AnalysisCategory | null>(null);

  const requestFlyTo = useAtlasStore((s) => s.requestFlyTo);
  const selectAirport = useAtlasStore((s) => s.selectAirport);
  const selectEarthquake = useAtlasStore((s) => s.selectEarthquake);
  const selectHeritage = useAtlasStore((s) => s.selectHeritage);
  const selectAircraft = useAtlasStore((s) => s.selectAircraft);
  const selectVessel = useAtlasStore((s) => s.selectVessel);
  const selectPowerPlant = useAtlasStore((s) => s.selectPowerPlant);
  const selectPort = useAtlasStore((s) => s.selectPort);
  const selectDisaster = useAtlasStore((s) => s.selectDisaster);

  const stats = useMemo(() => computeStats(features), [features]);
  const hasPolygons = useMemo(() => extractPolygons(features).length > 0, [features]);
  const analysis = useMemo(
    () => (hasPolygons ? analyzeEntitiesInPolygons(features, datasets) : null),
    [datasets, features, hasPolygons],
  );

  const tools: Array<{id: TerraDrawToolMode; label: string; icon: typeof MousePointer2}> = [
    {id: 'select', label: isRtl ? 'تحديد' : 'Select', icon: MousePointer2},
    {id: 'point', label: isRtl ? 'نقطة' : 'Point', icon: MapPin},
    {id: 'linestring', label: isRtl ? 'خط' : 'Line', icon: Minus},
    {id: 'polygon', label: isRtl ? 'مضلع' : 'Polygon', icon: Pentagon},
    {id: 'rectangle', label: isRtl ? 'مستطيل' : 'Box', icon: Square},
    {id: 'circle', label: isRtl ? 'دائرة' : 'Circle', icon: Circle},
    {id: 'freehand', label: isRtl ? 'حر' : 'Free', icon: Pencil},
  ];

  const categories: Array<{
    id: AnalysisCategory;
    label: string;
    count: number;
    icon: typeof PlaneLanding;
    color: string;
  }> = analysis
    ? [
        {id: 'airports', label: isRtl ? 'مطارات' : 'Airports', count: analysis.airports.length, icon: PlaneLanding, color: 'text-sky-500 dark:text-sky-400'},
        {id: 'earthquakes', label: isRtl ? 'زلازل' : 'Quakes', count: analysis.earthquakes.length, icon: Activity, color: 'text-rose-500 dark:text-rose-400'},
        {id: 'heritage', label: isRtl ? 'تراث' : 'Heritage', count: analysis.heritage.length, icon: Landmark, color: 'text-amber-500 dark:text-amber-400'},
        {id: 'aircraft', label: isRtl ? 'طائرات' : 'Aircraft', count: analysis.aircraft.length, icon: Plane, color: 'text-cyan-500 dark:text-cyan-400'},
        {id: 'vessels', label: isRtl ? 'سفن' : 'Vessels', count: analysis.vessels.length, icon: Ship, color: 'text-emerald-500 dark:text-emerald-400'},
        {id: 'powerPlants', label: isRtl ? 'طاقة' : 'Power', count: analysis.powerPlants.length, icon: Zap, color: 'text-yellow-500 dark:text-yellow-400'},
        {id: 'ports', label: isRtl ? 'موانئ' : 'Ports', count: analysis.ports.length, icon: Anchor, color: 'text-teal-500 dark:text-teal-400'},
        {id: 'disasters', label: isRtl ? 'كوارث' : 'Disasters', count: analysis.disasters.length, icon: Flame, color: 'text-orange-500 dark:text-orange-400'},
      ]
    : [];

  const areaLabel =
    stats.totalAreaKm2 >= 1
      ? `${stats.totalAreaKm2.toLocaleString(undefined, {maximumFractionDigits: 2})} km²`
      : `${Math.round(stats.totalAreaM2).toLocaleString()} m²`;

  const lengthLabel =
    stats.totalLengthKm >= 1
      ? `${stats.totalLengthKm.toLocaleString(undefined, {maximumFractionDigits: 2})} km`
      : `${Math.round(stats.totalLengthKm * 1000).toLocaleString()} m`;

  const selectedItems = useMemo(() => {
    if (!analysis || !selectedCategory) return [];
    switch (selectedCategory) {
      case 'airports':
        return analysis.airports.map((a) => ({
          id: a.id,
          title: a.name,
          sub: a.iata ?? a.icao ?? '',
          onClick: () => {
            requestFlyTo(a.lon, a.lat, 8.5);
            selectAirport(a);
          },
        }));
      case 'earthquakes':
        return analysis.earthquakes.map((q) => ({
          id: q.id,
          title: q.place,
          sub: `M ${q.magnitude.toFixed(1)}`,
          onClick: () => {
            requestFlyTo(q.lon, q.lat, 7);
            selectEarthquake(q);
          },
        }));
      case 'heritage':
        return analysis.heritage.map((h) => ({
          id: h.id,
          title: isRtl && h.nameAr ? h.nameAr : h.nameEn,
          sub: h.dateInscribed ?? '',
          onClick: () => {
            requestFlyTo(h.lon, h.lat, 8);
            selectHeritage(h);
          },
        }));
      case 'aircraft':
        return analysis.aircraft.map((a) => ({
          id: a.hex,
          title: a.callsign || a.hex,
          sub: a.altitudeFt ? `${Math.round(a.altitudeFt)} ft` : '',
          onClick: () => {
            requestFlyTo(a.lon, a.lat, 7.5);
            selectAircraft(a);
          },
        }));
      case 'vessels':
        return analysis.vessels.map((v) => ({
          id: v.mmsi,
          title: v.name || v.mmsi,
          sub: v.destination ?? '',
          onClick: () => {
            requestFlyTo(v.lon, v.lat, 8.5);
            selectVessel(v);
          },
        }));
      case 'powerPlants':
        return analysis.powerPlants.map((p) => ({
          id: p.id,
          title: p.name,
          sub: `${Math.round(p.capacityMw)} MW`,
          onClick: () => {
            requestFlyTo(p.lon, p.lat, 8);
            selectPowerPlant(p);
          },
        }));
      case 'ports':
        return analysis.ports.map((p) => ({
          id: p.id,
          title: p.name,
          sub: 'PORT',
          onClick: () => {
            requestFlyTo(p.lon, p.lat, 8.5);
            selectPort(p);
          },
        }));
      case 'disasters':
        return analysis.disasters.map((d) => ({
          id: d.id,
          title: d.title,
          sub: d.categoryTitle,
          onClick: () => {
            requestFlyTo(d.lon, d.lat, 6.5);
            selectDisaster(d);
          },
        }));
    }
  }, [
    analysis,
    isRtl,
    requestFlyTo,
    selectAircraft,
    selectAirport,
    selectDisaster,
    selectEarthquake,
    selectHeritage,
    selectPort,
    selectPowerPlant,
    selectVessel,
    selectedCategory,
  ]);

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      className="pointer-events-auto flex w-[min(96vw,740px)] flex-col gap-2 rounded-2xl border border-border/80 bg-card/94 p-2.5 shadow-2xl backdrop-blur-xl"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1">
          {tools.map(({id, label, icon: Icon}) => {
            const active = activeMode === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onModeChange(id)}
                title={label}
                aria-pressed={active}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? 'bg-primary text-primary-foreground shadow-sm'
                    : 'text-foreground/80 hover:bg-accent hover:text-foreground'
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">{label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onExportGeoJson}
            disabled={stats.count === 0}
            title={isRtl ? 'تصدير GeoJSON' : 'Export GeoJSON'}
            className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-border/80 bg-background/60 px-2.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-accent disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">GeoJSON</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory(null);
              onClearAll();
            }}
            disabled={stats.count === 0}
            title={isRtl ? 'مسح الكل' : 'Clear all'}
            className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-rose-500/30 bg-rose-500/10 px-2 py-1.5 text-xs font-medium text-rose-600 transition-colors hover:bg-rose-500/20 disabled:cursor-not-allowed disabled:opacity-40 dark:text-rose-400"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label={isRtl ? 'إغلاق أدوات الرسم' : 'Close drawing toolbar'}
            className="inline-flex cursor-pointer items-center justify-center rounded-xl p-1.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Live polygon stats & spatial analysis */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-1.5 text-[11px] text-muted-foreground">
        <span>
          {stats.count === 0
            ? isRtl
              ? 'ارسم مضلعاً أو دائرة أو مستطيلاً لتحليل المطارات والزلازل والتراث والطائرات داخله.'
              : 'Draw a polygon, circle, or box to analyze airports, quakes, heritage & traffic inside.'
            : isRtl
              ? `${stats.count} شكل (${stats.polygons} مضلع · ${stats.lines} خط · ${stats.points} نقطة)`
              : `${stats.count} drawn (${stats.polygons} poly · ${stats.lines} line · ${stats.points} pt)`}
        </span>

        <div className="flex items-center gap-3 font-mono text-[11px] font-medium text-foreground tabular-nums" dir="ltr">
          {stats.totalAreaM2 > 0 && <span>Area: {areaLabel}</span>}
          {stats.totalLengthKm > 0 && <span>Length: {lengthLabel}</span>}
          {analysis && (
            <button
              type="button"
              onClick={() => setAnalysisExpanded((v) => !v)}
              className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-border/70 bg-background/60 px-2 py-0.5 text-[10.5px] font-sans text-primary hover:bg-accent"
            >
              <span>
                {isRtl ? `تحليل (${analysis.totalCount})` : `Analysis (${analysis.totalCount})`}
              </span>
              {analysisExpanded ? (
                <ChevronDown className="h-3 w-3" aria-hidden="true" />
              ) : (
                <ChevronUp className="h-3 w-3" aria-hidden="true" />
              )}
            </button>
          )}
        </div>
      </div>

      {/* Inside-polygon live counts & expandable entity list */}
      {analysis && analysisExpanded && (
        <div className="space-y-2 border-t border-border/60 pt-2">
          <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-8">
            {categories.map(({id, label, count, icon: Icon, color}) => {
              const active = selectedCategory === id;
              return (
                <button
                  key={id}
                  type="button"
                  disabled={count === 0}
                  onClick={() => setSelectedCategory(active ? null : id)}
                  className={`flex flex-col items-center justify-center rounded-lg border px-1.5 py-1.5 text-center transition-colors ${
                    active
                      ? 'border-primary bg-primary/15 text-foreground'
                      : count > 0
                        ? 'cursor-pointer border-border/80 bg-background/70 hover:bg-accent'
                        : 'cursor-default border-border/40 bg-background/30 opacity-50'
                  }`}
                >
                  <Icon className={`h-3.5 w-3.5 ${color}`} aria-hidden="true" />
                  <span dir="ltr" className="mt-0.5 font-mono text-xs font-semibold text-foreground tabular-nums">
                    {count}
                  </span>
                  <span className="text-[9.5px] leading-none text-muted-foreground">{label}</span>
                </button>
              );
            })}
          </div>

          {datasetsLoading && (
            <p className="text-[10.5px] text-muted-foreground">
              {isRtl ? 'جارٍ تحميل بيانات المطارات والتراث والزلازل للتحليل…' : 'Loading airports, heritage & quakes for analysis…'}
            </p>
          )}

          {selectedCategory && selectedItems.length > 0 && (
            <ul className="saqr-scroll max-h-36 divide-y divide-border/60 overflow-y-auto rounded-lg border border-border/70 bg-background/75">
              {selectedItems.slice(0, 40).map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={item.onClick}
                    className="flex w-full cursor-pointer items-center justify-between gap-2 px-2.5 py-1.5 text-start text-xs hover:bg-accent/70"
                  >
                    <span className="truncate font-medium text-foreground">{item.title}</span>
                    {item.sub && (
                      <span dir="ltr" className="shrink-0 font-mono text-[10.5px] text-muted-foreground">
                        {item.sub}
                      </span>
                    )}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
