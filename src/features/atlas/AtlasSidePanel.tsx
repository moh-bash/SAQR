import {
  Activity,
  AlertTriangle,
  Anchor,
  BatteryCharging,
  Bell,
  Bookmark,
  Cable,
  Camera,
  Check,
  CloudRain,
  Compass,
  ExternalLink,
  Flame,
  Globe2,
  KeyRound,
  Landmark,
  Leaf,
  Map as MapIcon,
  Moon,
  Mountain,
  Orbit,
  Plane,
  PlaneLanding,
  Radio,
  RefreshCw,
  Satellite,
  Ship,
  SunMoon,
  TrainFront,
  Trash2,
  Volume2,
  Waves,
  Wind,
  X,
  Zap,
} from 'lucide-react';
import {useMemo, useState} from 'react';
import {PWAInstallButton} from '@/components/pwa/PWAInstallButton';
import {Button} from '@/components/ui/button';
import {Input} from '@/components/ui/input';
import {playGentlePrayerChime} from '@/features/atlas/PrayerReminderWatcher';
import {UserApiKeysSettings} from '@/features/atlas/UserApiKeysSettings';
import {useI18n} from '@/hooks/useI18n';
import {ATLAS_STRINGS} from '@/i18n/atlas-strings';
import {MAP_STYLE_PRESETS} from '@/lib/map/map-styles';
import {cn} from '@/lib/utils/cn';
import {OptionalLayerError} from '@/services/adapters/optional-layers.adapter';
import {SOURCE_REGISTRY} from '@/services/sources/source-registry';
import {useAtlasStore} from '@/store/useAtlasStore';
import {useFavoritesStore} from '@/store/useFavoritesStore';
import {usePreferencesStore} from '@/store/usePreferencesStore';
import {useUserApiKeysStore} from '@/store/useUserApiKeysStore';
import type {
  AtlasLayerId,
  CountryProfile,
  OwmTileMode,
  RegionFilter,
  StreamConnectionState,
  TimeWindowFilter,
} from '@/types/atlas';
import type {MapStylePresetId} from '@/types/map';
import type {LanguageMode, ThemeMode, UnitSystem} from '@/types/preferences';

interface AtlasSidePanelProps {
  countries: CountryProfile[];
  selectedCountryRadioCount: number;
  selectedCountryCameraCount: number;
  aircraftCount: number;
  aircraftLoading: boolean;
  aircraftError: boolean;
  aircraftUpdatedAt: number;
  vesselCount: number;
  vesselStatus: StreamConnectionState;
  vesselStatusNote?: string;
  vesselUpdatedAt: number;
  earthquakesCount: number;
  earthquakesLoading: boolean;
  disastersCount: number;
  disastersLoading: boolean;
  issActive: boolean;
  issLoading: boolean;
  satellitesCount: number;
  satellitesLoading: boolean;
  radarFramesCount: number;
  radarLoading: boolean;
  windCount: number;
  windLoading: boolean;
  heritageCount: number;
  heritageLoading: boolean;
  biodiversityCount: number;
  biodiversityLoading: boolean;
  cablesCount: number;
  cablesLoading: boolean;
  powerPlantsCount: number;
  powerPlantsLoading: boolean;
  airportsCount: number;
  airportsLoading: boolean;
  portsCount: number;
  portsLoading: boolean;
  adminBoundariesCount: number;
  adminBoundariesLoading: boolean;
  waqiCount?: number;
  waqiLoading?: boolean;
  waqiError?: unknown;
  onRetryWaqi?: () => void;
  firesCount?: number;
  firesLoading?: boolean;
  firesError?: unknown;
  onRetryFires?: () => void;
  evCount?: number;
  evLoading?: boolean;
  evError?: unknown;
  onRetryEv?: () => void;
  onRefreshAircraft: () => void;
  onRefreshShips: () => void;
}

const OPACITY_SUPPORTED = new Set<AtlasLayerId>([
  'terminator',
  'radar',
  'wind',
  'jetStream',
  'nightLights',
  'seamap',
  'railways',
  'terrain',
  'topo',
  'owmWeather',
  'cables',
  'earthquakes',
  'heritage',
  'biodiversity',
  'satelliteImagery',
  'adminBoundaries',
]);

export function AtlasSidePanel({
  countries,
  selectedCountryRadioCount,
  selectedCountryCameraCount,
  aircraftCount,
  aircraftLoading,
  aircraftError,
  aircraftUpdatedAt,
  vesselCount,
  vesselStatus,
  vesselStatusNote,
  vesselUpdatedAt,
  earthquakesCount,
  earthquakesLoading,
  disastersCount,
  disastersLoading,
  issActive,
  issLoading,
  satellitesCount,
  satellitesLoading,
  radarFramesCount,
  radarLoading,
  windCount,
  windLoading,
  heritageCount,
  heritageLoading,
  biodiversityCount,
  biodiversityLoading,
  cablesCount,
  cablesLoading,
  powerPlantsCount,
  powerPlantsLoading,
  airportsCount,
  airportsLoading,
  portsCount,
  portsLoading,
  adminBoundariesCount,
  adminBoundariesLoading,
  waqiCount = 0,
  waqiLoading = false,
  waqiError,
  onRetryWaqi,
  firesCount = 0,
  firesLoading = false,
  firesError,
  onRetryFires,
  evCount = 0,
  evLoading = false,
  evError,
  onRetryEv,
  onRefreshAircraft,
  onRefreshShips,
}: AtlasSidePanelProps) {
  const {language, setLanguage, isRtl, t} = useI18n();
  const s = ATLAS_STRINGS[language];

  const activePanel = useAtlasStore((state) => state.activePanel);
  const setActivePanel = useAtlasStore((state) => state.setActivePanel);
  const layers = useAtlasStore((state) => state.layers);
  const layerOpacity = useAtlasStore((state) => state.layerOpacity);
  const owmMode = useAtlasStore((state) => state.owmMode);
  const setOwmMode = useAtlasStore((state) => state.setOwmMode);
  const savedPresets = useAtlasStore((state) => state.savedPresets);
  const timeWindow = useAtlasStore((state) => state.timeWindow);
  const toggleLayer = useAtlasStore((state) => state.toggleLayer);
  const setLayerOpacity = useAtlasStore((state) => state.setLayerOpacity);
  const applyPresetLayers = useAtlasStore((state) => state.applyPresetLayers);
  const saveCurrentPreset = useAtlasStore((state) => state.saveCurrentPreset);
  const deletePreset = useAtlasStore((state) => state.deletePreset);
  const setTimeWindow = useAtlasStore((state) => state.setTimeWindow);
  const regionFilter = useAtlasStore((state) => state.regionFilter);
  const setRegionFilter = useAtlasStore((state) => state.setRegionFilter);
  const countryFilterIso2 = useAtlasStore((state) => state.countryFilterIso2);
  const setCountryFilterIso2 = useAtlasStore((state) => state.setCountryFilterIso2);
  const selectCountry = useAtlasStore((state) => state.selectCountry);
  const requestFlyTo = useAtlasStore((state) => state.requestFlyTo);

  const mapStylePreset = usePreferencesStore((state) => state.mapStylePreset);
  const setMapStylePreset = usePreferencesStore((state) => state.setMapStylePreset);
  const userApiKeys = useUserApiKeysStore((state) => state.keys);
  const openApiKeysSettings = () => {
    setActivePanel('settings');
    window.setTimeout(() => {
      document.getElementById('settings-user-api-keys')?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    }, 60);
  };
  const showMapCoordinates = usePreferencesStore((state) => state.showMapCoordinates);
  const setShowMapCoordinates = usePreferencesStore((state) => state.setShowMapCoordinates);
  const theme = usePreferencesStore((state) => state.theme);
  const setTheme = usePreferencesStore((state) => state.setTheme);
  const unitSystem = usePreferencesStore((state) => state.unitSystem);
  const setUnitSystem = usePreferencesStore((state) => state.setUnitSystem);
  const resetPreferences = usePreferencesStore((state) => state.resetPreferences);

  const [presetName, setPresetName] = useState('');

  const filteredCountries = useMemo(() => {
    const base =
      regionFilter === 'all'
        ? countries
        : countries.filter((c) => c.region === regionFilter);
    return base.slice(0, 90);
  }, [countries, regionFilter]);

  if (activePanel === 'none') {
    return null;
  }

  const regions: RegionFilter[] = ['all', 'Africa', 'Americas', 'Asia', 'Europe', 'Oceania'];
  const timeWindows: TimeWindowFilter[] = ['1h', '24h', '7d', '30d'];

  const builtInPresets: Array<{
    id: string;
    labelEn: string;
    labelAr: string;
    layers: Partial<Record<AtlasLayerId, boolean>>;
  }> = [
    {
      id: 'aviation',
      labelEn: 'Aviation',
      labelAr: 'طيران',
      layers: {boundaries: true, terminator: true, aircraft: true, airports: true},
    },
    {
      id: 'maritime',
      labelEn: 'Maritime',
      labelAr: 'بحري',
      layers: {boundaries: true, ships: true, ports: true, cables: true},
    },
    {
      id: 'weather',
      labelEn: 'Weather',
      labelAr: 'طقس',
      layers: {boundaries: true, terminator: true, radar: true, wind: true},
    },
    {
      id: 'space',
      labelEn: 'Space & Nature',
      labelAr: 'فضاء وطبيعة',
      layers: {
        boundaries: true,
        terminator: true,
        satellites: true,
        earthquakes: true,
        disasters: true,
      },
    },
    {
      id: 'clear',
      labelEn: 'Minimal',
      labelAr: 'بسيط',
      layers: {boundaries: true, terminator: true},
    },
  ];

  const activeTotal = Object.values(layers).filter(Boolean).length;

  return (
    <aside
      aria-label="Atlas control panel"
      className="pointer-events-auto flex max-h-[calc(100dvh-10rem)] w-[calc(100vw-1.5rem)] max-w-[324px] flex-col overflow-hidden rounded-xl border border-border bg-card/95 shadow-xl backdrop-blur-md"
    >
      <div className="flex items-start justify-between gap-2 border-b border-border px-4 py-3">
        <div>
          <h2 className="flex items-center gap-2 font-display text-sm font-semibold text-foreground">
            <span>
              {activePanel === 'layers' && s.layers.title}
              {activePanel === 'filters' && s.filters.title}
              {activePanel === 'settings' && t.settings.title}
              {activePanel === 'sources' && s.sources.title}
            </span>
            {activePanel === 'layers' && (
              <span className="rounded bg-primary/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-primary">
                {activeTotal}
              </span>
            )}
          </h2>
          <p className="mt-0.5 text-[11px] text-muted-foreground">
            {activePanel === 'layers' &&
              (isRtl ? 'اضغط على أي طبقة لتفعيلها أو إخفائها مباشرة' : 'Click any layer card to toggle instantly')}
            {activePanel === 'filters' && s.filters.subtitle}
            {activePanel === 'settings' && t.settings.language.description}
            {activePanel === 'sources' && s.sources.subtitle}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setActivePanel('none')}
          aria-label={s.closePanel}
          className="rounded p-1 text-muted-foreground hover:bg-accent hover:text-foreground cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="saqr-scroll flex-1 space-y-4 overflow-y-auto p-3.5">
        {activePanel === 'layers' && (
          <>
            {/* Quick & Saved Presets */}
            <section className="space-y-2">
              <p className="px-0.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/85">
                {isRtl ? 'مجموعات طبقات جاهزة ومحفوظة' : 'Layer Presets & Favorites'}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {builtInPresets.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => applyPresetLayers(p.layers)}
                    className="rounded-md border border-border bg-background/60 px-2 py-1 text-[10.5px] font-medium text-foreground transition-colors hover:border-primary/60 hover:bg-accent cursor-pointer"
                  >
                    {isRtl ? p.labelAr : p.labelEn}
                  </button>
                ))}
              </div>
              {savedPresets.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {savedPresets.map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center gap-1 rounded-md border border-cyan-400/30 bg-cyan-500/10 px-2 py-0.5 text-[10.5px]"
                    >
                      <button
                        type="button"
                        onClick={() => applyPresetLayers(p.layers)}
                        className="font-medium text-cyan-200 hover:underline cursor-pointer"
                      >
                        <Bookmark className="me-1 inline h-2.5 w-2.5" />
                        {p.name}
                      </button>
                      <button
                        type="button"
                        onClick={() => deletePreset(p.id)}
                        aria-label="Delete preset"
                        className="text-muted-foreground hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="h-2.5 w-2.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
              <div className="flex items-center gap-1.5">
                <Input
                  value={presetName}
                  onChange={(e) => setPresetName(e.target.value)}
                  placeholder={isRtl ? 'احفظ الطبقات الحالية كـ مفضلة…' : 'Save current layers as preset…'}
                  className="h-7 text-[11px]"
                />
                <Button
                  size="sm"
                  variant="outline"
                  className="h-7 shrink-0 px-2.5 text-[10.5px]"
                  disabled={!presetName.trim()}
                  onClick={() => {
                    saveCurrentPreset(presetName);
                    setPresetName('');
                  }}
                >
                  {isRtl ? 'حفظ' : 'Save'}
                </Button>
              </div>
            </section>

            {/* Time Window Selector for live events */}
            <section className="space-y-1.5 border-y border-border/70 py-2.5">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/85">
                {isRtl ? 'الفترة الزمنية (الزلازل والكوارث)' : 'Time Window (Quakes & Events)'}
              </p>
              <div className="grid grid-cols-4 gap-1 rounded-md border border-border bg-muted/50 p-0.5">
                {timeWindows.map((tw) => (
                  <button
                    key={tw}
                    type="button"
                    onClick={() => setTimeWindow(tw)}
                    className={cn(
                      'rounded py-1 font-mono text-[10.5px] font-medium transition-colors cursor-pointer',
                      timeWindow === tw
                        ? 'bg-card text-foreground shadow-sm'
                        : 'text-muted-foreground hover:text-foreground',
                    )}
                  >
                    {tw}
                  </button>
                ))}
              </div>
            </section>

            {/* Group 1: Atmosphere & Time */}
            <LayerGroup title={isRtl ? 'الغلاف الجوي والوقت' : 'Atmosphere & Time'}>
              <LayerCard
                layerId="terminator"
                active={layers.terminator}
                accentClass="border-amber-300/60 bg-amber-300/10"
                dotClass="bg-amber-300"
                icon={<SunMoon className="h-4 w-4 text-amber-300" />}
                label={s.layers.terminator.label}
                desc={s.layers.terminator.desc}
                opacity={layerOpacity.terminator ?? 0.34}
                onOpacityChange={(v) => setLayerOpacity('terminator', v)}
                onToggle={() => toggleLayer('terminator')}
                isRtl={isRtl}
              />

              <LayerCard
                layerId="radar"
                active={layers.radar}
                accentClass="border-sky-400/60 bg-sky-400/10"
                dotClass="bg-sky-400"
                icon={<CloudRain className="h-4 w-4 text-sky-400" />}
                label={s.layers.radar.label}
                desc={s.layers.radar.desc}
                badge={
                  layers.radar
                    ? radarLoading
                      ? s.layers.loading
                      : radarFramesCount > 0
                        ? `${radarFramesCount}f`
                        : '—'
                    : undefined
                }
                opacity={layerOpacity.radar ?? 0.68}
                onOpacityChange={(v) => setLayerOpacity('radar', v)}
                onToggle={() => toggleLayer('radar')}
                isRtl={isRtl}
              />

              <LayerCard
                layerId="wind"
                active={layers.wind}
                accentClass="border-purple-400/60 bg-purple-400/10"
                dotClass="bg-purple-400"
                icon={<Wind className="h-4 w-4 text-purple-400" />}
                label={s.layers.wind.label}
                desc={s.layers.wind.desc}
                badge={
                  layers.wind
                    ? windLoading
                      ? s.layers.loading
                      : s.layers.activeCount(windCount)
                    : undefined
                }
                opacity={layerOpacity.wind ?? 0.9}
                onOpacityChange={(v) => setLayerOpacity('wind', v)}
                onToggle={() => toggleLayer('wind')}
                isRtl={isRtl}
              />

              <LayerCard
                layerId="satelliteImagery"
                active={layers.satelliteImagery}
                accentClass="border-emerald-400/60 bg-emerald-400/10"
                dotClass="bg-emerald-400"
                icon={<Satellite className="h-4 w-4 text-emerald-400" />}
                label={s.layers.satelliteImagery.label}
                desc={s.layers.satelliteImagery.desc}
                badge={layers.satelliteImagery ? 'GIBS' : undefined}
                opacity={layerOpacity.satelliteImagery ?? 0.78}
                onOpacityChange={(v) => setLayerOpacity('satelliteImagery', v)}
                onToggle={() => toggleLayer('satelliteImagery')}
                isRtl={isRtl}
              />

              <LayerCard
                layerId="jetStream"
                active={layers.jetStream}
                accentClass="border-indigo-400/60 bg-indigo-400/10"
                dotClass="bg-indigo-400"
                icon={<Compass className="h-4 w-4 text-indigo-400" />}
                label={s.layers.jetStream.label}
                desc={s.layers.jetStream.desc}
                badge={
                  layers.jetStream
                    ? windLoading
                      ? s.layers.loading
                      : '250hPa'
                    : undefined
                }
                opacity={layerOpacity.jetStream ?? 0.9}
                onOpacityChange={(v) => setLayerOpacity('jetStream', v)}
                onToggle={() => toggleLayer('jetStream')}
                isRtl={isRtl}
              />

              <LayerCard
                layerId="nightLights"
                active={layers.nightLights}
                accentClass="border-amber-400/60 bg-amber-400/10"
                dotClass="bg-amber-400"
                icon={<Moon className="h-4 w-4 text-amber-400" />}
                label={s.layers.nightLights.label}
                desc={s.layers.nightLights.desc}
                badge={layers.nightLights ? 'VIIRS' : undefined}
                opacity={layerOpacity.nightLights ?? 0.82}
                onOpacityChange={(v) => setLayerOpacity('nightLights', v)}
                onToggle={() => toggleLayer('nightLights')}
                isRtl={isRtl}
              />

              <LayerCard
                layerId="boundaries"
                active={layers.boundaries}
                accentClass="border-primary/60 bg-primary/10"
                dotClass="bg-primary"
                icon={<Globe2 className="h-4 w-4 text-primary" />}
                label={s.layers.boundaries.label}
                desc={s.layers.boundaries.desc}
                onToggle={() => toggleLayer('boundaries')}
                isRtl={isRtl}
              />

              <LayerCard
                layerId="adminBoundaries"
                active={layers.adminBoundaries}
                accentClass="border-sky-400/60 bg-sky-400/10"
                dotClass="bg-sky-400"
                icon={<MapIcon className="h-4 w-4 text-sky-400" />}
                label={s.layers.adminBoundaries.label}
                desc={s.layers.adminBoundaries.desc}
                badge={
                  layers.adminBoundaries
                    ? adminBoundariesLoading
                      ? s.layers.loading
                      : adminBoundariesCount > 0
                        ? s.layers.activeCount(adminBoundariesCount)
                        : 'ADM1'
                    : undefined
                }
                opacity={layerOpacity.adminBoundaries ?? 0.65}
                onOpacityChange={(v) => setLayerOpacity('adminBoundaries', v)}
                onToggle={() => toggleLayer('adminBoundaries')}
                isRtl={isRtl}
              />
            </LayerGroup>

            {/* Group 2: Live Motion & Space */}
            <LayerGroup title={isRtl ? 'الحركة المباشرة والفضاء' : 'Live Motion & Space'}>
              <LayerCard
                layerId="aircraft"
                active={layers.aircraft}
                accentClass="border-amber-400/60 bg-amber-400/10"
                dotClass="bg-amber-400"
                icon={<Plane className="h-4 w-4 text-amber-400" />}
                label={s.layers.aircraft.label}
                desc={s.layers.aircraft.desc}
                badge={
                  layers.aircraft
                    ? aircraftLoading && aircraftCount === 0
                      ? s.layers.loading
                      : aircraftError && aircraftCount === 0
                        ? '!'
                        : `${aircraftCount}`
                    : undefined
                }
                onToggle={() => toggleLayer('aircraft')}
                isRtl={isRtl}
                extra={
                  layers.aircraft && (
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[10.5px] text-muted-foreground">
                        <span>
                          {aircraftUpdatedAt > 0
                            ? new Date(aircraftUpdatedAt).toLocaleTimeString()
                            : s.layers.loading}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onRefreshAircraft();
                          }}
                          className="inline-flex items-center gap-1 text-primary hover:underline cursor-pointer"
                        >
                          <RefreshCw className="h-3 w-3" />
                          {s.refreshAircraft}
                        </button>
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {[
                          {label: isRtl ? 'الشرق الأوسط' : 'MENA', lat: 29.0, lon: 41.0, zoom: 5.0},
                          {label: isRtl ? 'أوروبا' : 'Europe', lat: 48.5, lon: 10.0, zoom: 5.2},
                          {label: isRtl ? 'أمريكا' : 'US East', lat: 39.5, lon: -77.0, zoom: 5.2},
                          {label: isRtl ? 'شرق آسيا' : 'Asia', lat: 31.2, lon: 121.0, zoom: 5.0},
                        ].map((hub) => (
                          <button
                            key={hub.label}
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              requestFlyTo(hub.lon, hub.lat, hub.zoom);
                            }}
                            className="rounded border border-border bg-card/80 px-1.5 py-0.5 text-[10px] font-medium hover:border-amber-400 hover:text-amber-400 cursor-pointer"
                          >
                            {hub.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )
                }
              />

              <LayerCard
                layerId="ships"
                active={layers.ships}
                accentClass="border-emerald-400/60 bg-emerald-400/10"
                dotClass="bg-emerald-400"
                icon={<Ship className="h-4 w-4 text-emerald-400" />}
                label={s.layers.ships.label}
                desc={s.layers.ships.desc}
                badge={layers.ships ? `${vesselCount}` : undefined}
                onToggle={() => toggleLayer('ships')}
                isRtl={isRtl}
                extra={
                  layers.ships && (
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[10.5px] text-muted-foreground">
                        <span
                          className={cn(
                            vesselStatus === 'connected' && 'text-emerald-400',
                            vesselStatus === 'error' && vesselCount === 0 && 'text-rose-400',
                          )}
                        >
                          {vesselUpdatedAt > 0
                            ? new Date(vesselUpdatedAt).toLocaleTimeString()
                            : vesselStatusNote || s.layers.streamConnecting}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onRefreshShips();
                          }}
                          className="inline-flex items-center gap-1 text-primary hover:underline cursor-pointer"
                        >
                          <RefreshCw className="h-3 w-3" />
                          {s.refreshShips}
                        </button>
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {[
                          {label: s.inspector.balticHub, lat: 59.8, lon: 22.8, zoom: 6.2},
                          {label: s.inspector.suezHub, lat: 30.4, lon: 32.35, zoom: 7.2},
                          {label: s.inspector.gibraltarHub, lat: 36.0, lon: -5.4, zoom: 7.2},
                          {label: s.inspector.singaporeHub, lat: 1.22, lon: 103.85, zoom: 7.5},
                        ].map((hub) => (
                          <button
                            key={hub.label}
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              requestFlyTo(hub.lon, hub.lat, hub.zoom);
                            }}
                            className="rounded border border-border bg-card/80 px-1.5 py-0.5 text-[10px] font-medium hover:border-emerald-400 hover:text-emerald-400 cursor-pointer"
                          >
                            {hub.label}
                          </button>
                        ))}
                      </div>
                      <UserKeyPrompt
                        configured={Boolean(userApiKeys.aisstream)}
                        signupUrl="https://aisstream.io/"
                        isRtl={isRtl}
                        onOpenSettings={openApiKeysSettings}
                        configuredNote={
                          isRtl ? 'مفعّل: بث عالمي مباشر عبر AISStream.io' : 'Live global feed active via AISStream.io'
                        }
                        unconfiguredNote={
                          isRtl ? 'تغطية عالمية إضافية بمفتاح مجاني:' : 'Optional global upgrade via free key:'
                        }
                      />
                    </div>
                  )
                }
              />

              <LayerCard
                layerId="satellites"
                active={layers.satellites}
                accentClass="border-cyan-300/60 bg-cyan-300/10"
                dotClass="bg-cyan-300"
                icon={<Orbit className="h-4 w-4 text-cyan-300" />}
                label={s.layers.satellites.label}
                desc={s.layers.satellites.desc}
                badge={
                  layers.satellites
                    ? satellitesLoading || (issLoading && satellitesCount === 0)
                      ? '…'
                      : satellitesCount > 0
                        ? `${satellitesCount}`
                        : issActive
                          ? 'ISS'
                          : '—'
                    : undefined
                }
                onToggle={() => toggleLayer('satellites')}
                isRtl={isRtl}
              />
            </LayerGroup>

            {/* Group 3: Hazards & Nature */}
            <LayerGroup title={isRtl ? 'المخاطر والطبيعة' : 'Hazards & Nature'}>
              <LayerCard
                layerId="earthquakes"
                active={layers.earthquakes}
                accentClass="border-rose-400/60 bg-rose-400/10"
                dotClass="bg-rose-400"
                icon={<Activity className="h-4 w-4 text-rose-400" />}
                label={s.layers.earthquakes.label}
                desc={s.layers.earthquakes.desc}
                badge={
                  layers.earthquakes
                    ? earthquakesLoading
                      ? '…'
                      : `${earthquakesCount}`
                    : undefined
                }
                opacity={layerOpacity.earthquakes ?? 0.9}
                onOpacityChange={(v) => setLayerOpacity('earthquakes', v)}
                onToggle={() => toggleLayer('earthquakes')}
                isRtl={isRtl}
              />

              <LayerCard
                layerId="disasters"
                active={layers.disasters}
                accentClass="border-orange-400/60 bg-orange-400/10"
                dotClass="bg-orange-400"
                icon={<Flame className="h-4 w-4 text-orange-400" />}
                label={s.layers.disasters.label}
                desc={s.layers.disasters.desc}
                badge={
                  layers.disasters ? (disastersLoading ? '…' : `${disastersCount}`) : undefined
                }
                onToggle={() => toggleLayer('disasters')}
                isRtl={isRtl}
              />

              <LayerCard
                layerId="biodiversity"
                active={layers.biodiversity}
                accentClass="border-lime-400/60 bg-lime-400/10"
                dotClass="bg-lime-400"
                icon={<Leaf className="h-4 w-4 text-lime-400" />}
                label={s.layers.biodiversity.label}
                desc={s.layers.biodiversity.desc}
                badge={
                  layers.biodiversity
                    ? biodiversityLoading
                      ? '…'
                      : `${biodiversityCount}`
                    : undefined
                }
                opacity={layerOpacity.biodiversity ?? 0.85}
                onOpacityChange={(v) => setLayerOpacity('biodiversity', v)}
                onToggle={() => toggleLayer('biodiversity')}
                isRtl={isRtl}
              />
            </LayerGroup>

            {/* Group 4: Heritage, Infrastructure & Media */}
            <LayerGroup title={isRtl ? 'التراث والبنية والإعلام' : 'Heritage, Infrastructure & Media'}>
              <LayerCard
                layerId="heritage"
                active={layers.heritage}
                accentClass="border-amber-300/60 bg-amber-300/10"
                dotClass="bg-amber-300"
                icon={<Landmark className="h-4 w-4 text-amber-300" />}
                label={s.layers.heritage.label}
                desc={s.layers.heritage.desc}
                badge={layers.heritage ? (heritageLoading ? '…' : `${heritageCount}`) : undefined}
                opacity={layerOpacity.heritage ?? 0.95}
                onOpacityChange={(v) => setLayerOpacity('heritage', v)}
                onToggle={() => toggleLayer('heritage')}
                isRtl={isRtl}
              />

              <LayerCard
                layerId="cables"
                active={layers.cables}
                accentClass="border-indigo-400/60 bg-indigo-400/10"
                dotClass="bg-indigo-400"
                icon={<Cable className="h-4 w-4 text-indigo-400" />}
                label={s.layers.cables.label}
                desc={s.layers.cables.desc}
                badge={layers.cables ? (cablesLoading ? '…' : `${cablesCount}`) : undefined}
                opacity={layerOpacity.cables ?? 0.78}
                onOpacityChange={(v) => setLayerOpacity('cables', v)}
                onToggle={() => toggleLayer('cables')}
                isRtl={isRtl}
              />

              <LayerCard
                layerId="powerPlants"
                active={layers.powerPlants}
                accentClass="border-yellow-400/60 bg-yellow-400/10"
                dotClass="bg-yellow-400"
                icon={<Zap className="h-4 w-4 text-yellow-400" />}
                label={s.layers.powerPlants.label}
                desc={s.layers.powerPlants.desc}
                badge={
                  layers.powerPlants ? (powerPlantsLoading ? '…' : `${powerPlantsCount}`) : undefined
                }
                onToggle={() => toggleLayer('powerPlants')}
                isRtl={isRtl}
              />

              <LayerCard
                layerId="airports"
                active={layers.airports}
                accentClass="border-sky-400/60 bg-sky-400/10"
                dotClass="bg-sky-400"
                icon={<PlaneLanding className="h-4 w-4 text-sky-400" />}
                label={s.layers.airports.label}
                desc={s.layers.airports.desc}
                badge={layers.airports ? (airportsLoading ? '…' : `${airportsCount}`) : undefined}
                onToggle={() => toggleLayer('airports')}
                isRtl={isRtl}
              />

              <LayerCard
                layerId="ports"
                active={layers.ports}
                accentClass="border-teal-400/60 bg-teal-400/10"
                dotClass="bg-teal-400"
                icon={<Anchor className="h-4 w-4 text-teal-400" />}
                label={s.layers.ports.label}
                desc={s.layers.ports.desc}
                badge={layers.ports ? (portsLoading ? '…' : `${portsCount}`) : undefined}
                onToggle={() => toggleLayer('ports')}
                isRtl={isRtl}
              />

              <LayerCard
                layerId="radio"
                active={layers.radio}
                accentClass="border-cyan-400/60 bg-cyan-400/10"
                dotClass="bg-cyan-400"
                icon={<Radio className="h-4 w-4 text-accent-cyan" />}
                label={s.layers.radio.label}
                desc={s.layers.radio.desc}
                badge={
                  layers.radio && selectedCountryRadioCount > 0
                    ? `${selectedCountryRadioCount}`
                    : undefined
                }
                onToggle={() => toggleLayer('radio')}
                isRtl={isRtl}
              />

              <LayerCard
                layerId="cameras"
                active={layers.cameras}
                accentClass="border-purple-400/60 bg-purple-400/10"
                dotClass="bg-purple-400"
                icon={<Camera className="h-4 w-4 text-purple-400" />}
                label={s.layers.cameras.label}
                desc={s.layers.cameras.desc}
                badge={
                  layers.cameras && selectedCountryCameraCount > 0
                    ? `${selectedCountryCameraCount}`
                    : undefined
                }
                onToggle={() => toggleLayer('cameras')}
                isRtl={isRtl}
              />
            </LayerGroup>

            {/* Group 5: Navigation & Terrain (100% Free, No API Key) */}
            <LayerGroup title={isRtl ? 'الملاحة والسكك والتضاريس' : 'Navigation, Rail & Terrain'}>
              <LayerCard
                layerId="seamap"
                active={layers.seamap}
                accentClass="border-cyan-400/60 bg-cyan-400/10"
                dotClass="bg-cyan-400"
                icon={<Waves className="h-4 w-4 text-cyan-400" />}
                label={s.layers.seamap.label}
                desc={s.layers.seamap.desc}
                badge={layers.seamap ? 'OSM' : undefined}
                opacity={layerOpacity.seamap ?? 0.9}
                onOpacityChange={(v) => setLayerOpacity('seamap', v)}
                onToggle={() => toggleLayer('seamap')}
                isRtl={isRtl}
              />

              <LayerCard
                layerId="railways"
                active={layers.railways}
                accentClass="border-orange-400/60 bg-orange-400/10"
                dotClass="bg-orange-400"
                icon={<TrainFront className="h-4 w-4 text-orange-400" />}
                label={s.layers.railways.label}
                desc={s.layers.railways.desc}
                badge={layers.railways ? 'Rail' : undefined}
                opacity={layerOpacity.railways ?? 0.85}
                onOpacityChange={(v) => setLayerOpacity('railways', v)}
                onToggle={() => toggleLayer('railways')}
                isRtl={isRtl}
              />

              <LayerCard
                layerId="terrain"
                active={layers.terrain}
                accentClass="border-stone-400/60 bg-stone-400/10"
                dotClass="bg-stone-400"
                icon={<Mountain className="h-4 w-4 text-stone-400" />}
                label={s.layers.terrain.label}
                desc={s.layers.terrain.desc}
                badge={layers.terrain ? 'DEM' : undefined}
                opacity={layerOpacity.terrain ?? 0.6}
                onOpacityChange={(v) => setLayerOpacity('terrain', v)}
                onToggle={() => toggleLayer('terrain')}
                isRtl={isRtl}
              />

              <LayerCard
                layerId="topo"
                active={layers.topo}
                accentClass="border-lime-400/60 bg-lime-400/10"
                dotClass="bg-lime-400"
                icon={<MapIcon className="h-4 w-4 text-lime-400" />}
                label={s.layers.topo.label}
                desc={s.layers.topo.desc}
                badge={layers.topo ? 'Topo' : undefined}
                opacity={layerOpacity.topo ?? 0.7}
                onOpacityChange={(v) => setLayerOpacity('topo', v)}
                onToggle={() => toggleLayer('topo')}
                isRtl={isRtl}
              />
            </LayerGroup>

            {/* Group 6: Optional Layers (User-Owned Free API Keys) */}
            <LayerGroup
              title={
                isRtl
                  ? 'طبقات اختيارية (بمفاتيحك المجانية)'
                  : 'Optional Layers (Your Free API Keys)'
              }
            >
              <LayerCard
                layerId="waqiAqi"
                active={layers.waqiAqi && Boolean(userApiKeys.waqi)}
                disabled={!userApiKeys.waqi}
                accentClass="border-emerald-400/60 bg-emerald-400/10"
                dotClass="bg-emerald-400"
                icon={<Leaf className="h-4 w-4 text-emerald-400" />}
                label={s.layers.waqiAqi.label}
                desc={s.layers.waqiAqi.desc}
                badge={
                  userApiKeys.waqi
                    ? layers.waqiAqi
                      ? waqiLoading
                        ? '…'
                        : `${waqiCount}`
                      : undefined
                    : isRtl
                      ? 'مفتاح'
                      : 'Key'
                }
                onToggle={() => toggleLayer('waqiAqi')}
                isRtl={isRtl}
                extra={
                  !userApiKeys.waqi ? (
                    <UserKeyPrompt
                      configured={false}
                      signupUrl="https://aqicn.org/data-platform/token/"
                      isRtl={isRtl}
                      onOpenSettings={openApiKeysSettings}
                    />
                  ) : layers.waqiAqi && waqiError ? (
                    <OptionalErrorNotice
                      error={waqiError}
                      isRtl={isRtl}
                      onRetry={onRetryWaqi}
                      onOpenSettings={openApiKeysSettings}
                    />
                  ) : undefined
                }
              />

              <LayerCard
                layerId="activeFires"
                active={layers.activeFires && Boolean(userApiKeys.firms)}
                disabled={!userApiKeys.firms}
                accentClass="border-rose-400/60 bg-rose-400/10"
                dotClass="bg-rose-400"
                icon={<Flame className="h-4 w-4 text-rose-400" />}
                label={s.layers.activeFires.label}
                desc={s.layers.activeFires.desc}
                badge={
                  userApiKeys.firms
                    ? layers.activeFires
                      ? firesLoading
                        ? '…'
                        : `${firesCount}`
                      : undefined
                    : isRtl
                      ? 'مفتاح'
                      : 'Key'
                }
                onToggle={() => toggleLayer('activeFires')}
                isRtl={isRtl}
                extra={
                  !userApiKeys.firms ? (
                    <UserKeyPrompt
                      configured={false}
                      signupUrl="https://firms.modaps.eosdis.nasa.gov/api/map_key/"
                      isRtl={isRtl}
                      onOpenSettings={openApiKeysSettings}
                    />
                  ) : layers.activeFires && firesError ? (
                    <OptionalErrorNotice
                      error={firesError}
                      isRtl={isRtl}
                      onRetry={onRetryFires}
                      onOpenSettings={openApiKeysSettings}
                    />
                  ) : undefined
                }
              />

              <LayerCard
                layerId="owmWeather"
                active={layers.owmWeather && Boolean(userApiKeys.owm)}
                disabled={!userApiKeys.owm}
                accentClass="border-sky-400/60 bg-sky-400/10"
                dotClass="bg-sky-400"
                icon={<CloudRain className="h-4 w-4 text-sky-400" />}
                label={s.layers.owmWeather.label}
                desc={s.layers.owmWeather.desc}
                badge={
                  userApiKeys.owm
                    ? layers.owmWeather
                      ? 'OWM'
                      : undefined
                    : isRtl
                      ? 'مفتاح'
                      : 'Key'
                }
                opacity={layerOpacity.owmWeather ?? 0.65}
                onOpacityChange={(v) => setLayerOpacity('owmWeather', v)}
                onToggle={() => toggleLayer('owmWeather')}
                isRtl={isRtl}
                extra={
                  userApiKeys.owm ? (
                    layers.owmWeather ? (
                      <div className="grid grid-cols-2 gap-1">
                        {(
                          [
                            {id: 'precipitation_new', ar: 'أمطار', en: 'Rain'},
                            {id: 'clouds_new', ar: 'سحب', en: 'Clouds'},
                            {id: 'pressure_new', ar: 'ضغط جوي', en: 'Pressure'},
                            {id: 'wind_new', ar: 'رياح', en: 'Wind'},
                          ] as Array<{id: OwmTileMode; ar: string; en: string}>
                        ).map((mode) => (
                          <button
                            key={mode.id}
                            type="button"
                            onClick={() => setOwmMode(mode.id)}
                            className={cn(
                              'rounded border px-2 py-1 text-[10px] font-medium transition-colors cursor-pointer',
                              owmMode === mode.id
                                ? 'border-sky-400 bg-sky-500/20 text-sky-700 dark:text-sky-200'
                                : 'border-border bg-background/50 text-muted-foreground hover:text-foreground',
                            )}
                          >
                            {isRtl ? mode.ar : mode.en}
                          </button>
                        ))}
                      </div>
                    ) : undefined
                  ) : (
                    <UserKeyPrompt
                      configured={false}
                      signupUrl="https://openweathermap.org/api"
                      isRtl={isRtl}
                      onOpenSettings={openApiKeysSettings}
                    />
                  )
                }
              />

              <LayerCard
                layerId="evChargers"
                active={layers.evChargers && Boolean(userApiKeys.openchargemap)}
                disabled={!userApiKeys.openchargemap}
                accentClass="border-green-400/60 bg-green-400/10"
                dotClass="bg-green-400"
                icon={<BatteryCharging className="h-4 w-4 text-green-400" />}
                label={s.layers.evChargers.label}
                desc={s.layers.evChargers.desc}
                badge={
                  userApiKeys.openchargemap
                    ? layers.evChargers
                      ? evLoading
                        ? '…'
                        : `${evCount}`
                      : undefined
                    : isRtl
                      ? 'مفتاح'
                      : 'Key'
                }
                onToggle={() => toggleLayer('evChargers')}
                isRtl={isRtl}
                extra={
                  !userApiKeys.openchargemap ? (
                    <UserKeyPrompt
                      configured={false}
                      signupUrl="https://openchargemap.org/site/develop/api"
                      isRtl={isRtl}
                      onOpenSettings={openApiKeysSettings}
                    />
                  ) : layers.evChargers && evError ? (
                    <OptionalErrorNotice
                      error={evError}
                      isRtl={isRtl}
                      onRetry={onRetryEv}
                      onOpenSettings={openApiKeysSettings}
                    />
                  ) : undefined
                }
              />
            </LayerGroup>

            <div className="space-y-2 border-t border-border pt-3">
              <p className="text-xs font-medium text-foreground">{s.layers.basemap}</p>
              <div className="grid grid-cols-3 gap-1 rounded-md border border-border bg-muted/60 p-0.5">
                {(Object.keys(MAP_STYLE_PRESETS) as MapStylePresetId[]).map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setMapStylePreset(preset)}
                    className={cn(
                      'rounded px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer',
                      mapStylePreset === preset
                        ? 'bg-card text-foreground'
                        : 'text-muted-foreground hover:text-foreground',
                    )}
                  >
                    {t.preferencesDialog.mapPresets[preset]}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}

        {activePanel === 'filters' && (
          <>
            <div className="space-y-2">
              <p className="text-xs font-medium text-foreground">{s.filters.regionLabel}</p>
              <div className="flex flex-wrap gap-1.5">
                {regions.map((reg) => (
                  <button
                    key={reg}
                    type="button"
                    onClick={() => setRegionFilter(reg)}
                    className={cn(
                      'rounded border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer',
                      regionFilter === reg
                        ? 'border-primary bg-accent text-foreground'
                        : 'border-border text-muted-foreground hover:text-foreground',
                    )}
                  >
                    {s.filters.regions[reg]}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowMapCoordinates(!showMapCoordinates)}
              className={cn(
                'flex w-full items-center justify-between rounded-lg border px-3 py-2.5 text-xs transition-colors cursor-pointer',
                showMapCoordinates
                  ? 'border-primary/60 bg-primary/10 text-foreground'
                  : 'border-border bg-background/40 text-muted-foreground hover:text-foreground',
              )}
            >
              <span>{s.filters.coordsToggle}</span>
              {showMapCoordinates && <Check className="h-3.5 w-3.5 text-primary" />}
            </button>

            {countryFilterIso2 && (
              <div className="flex items-center justify-between rounded-md border border-amber-400/40 bg-amber-400/10 px-2.5 py-1.5 text-[11px] text-amber-200">
                <span>
                  {isRtl ? `تصفية حسب الدولة: ${countryFilterIso2}` : `Filtered country: ${countryFilterIso2}`}
                </span>
                <button
                  type="button"
                  onClick={() => setCountryFilterIso2(null)}
                  className="hover:underline cursor-pointer"
                >
                  {isRtl ? 'إلغاء' : 'Clear'}
                </button>
              </div>
            )}

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-foreground">{s.filters.countriesListTitle}</span>
                <span className="font-mono text-[11px] text-muted-foreground">
                  {s.filters.showingCountries(filteredCountries.length)}
                </span>
              </div>
              <ul className="space-y-1">
                {filteredCountries.map((country) => {
                  const isFiltered = countryFilterIso2 === country.cca2;
                  return (
                    <li key={country.cca3} className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          selectCountry(country.ccn3 || country.cca3, 'info', country.nameCommon);
                          requestFlyTo(country.latlng[1], country.latlng[0], 4.5);
                        }}
                        className="flex min-w-0 flex-1 items-center gap-2 rounded-md px-2 py-1.5 text-start text-xs transition-colors hover:bg-accent cursor-pointer"
                      >
                        {country.flagPng && (
                          <img
                            src={country.flagPng}
                            alt=""
                            referrerPolicy="no-referrer"
                            className="h-3.5 w-5 shrink-0 rounded-[2px] border border-border object-cover"
                          />
                        )}
                        <span className="truncate font-medium text-foreground">
                          {isRtl ? country.nameArabic : country.nameCommon}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setCountryFilterIso2(isFiltered ? null : country.cca2)}
                        title={isRtl ? 'تصفية الطبقات لهذه الدولة' : 'Filter overlays to this country'}
                        className={cn(
                          'shrink-0 rounded border px-1.5 py-0.5 text-[9.5px] cursor-pointer',
                          isFiltered
                            ? 'border-amber-400 bg-amber-400/20 text-amber-200'
                            : 'border-border text-muted-foreground hover:text-foreground',
                        )}
                      >
                        {isFiltered ? (isRtl ? 'مفعّل' : 'On') : isRtl ? 'فلتر' : 'Filter'}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          </>
        )}

        {activePanel === 'settings' && (
          <div className="space-y-4">
            <div className="space-y-2">
              <p className="text-xs font-medium text-foreground">{t.settings.language.title}</p>
              <div className="grid grid-cols-2 gap-1.5">
                {(['en', 'ar'] as LanguageMode[]).map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => setLanguage(lang)}
                    className={cn(
                      'rounded-md border px-2.5 py-2 text-xs font-medium transition-colors cursor-pointer',
                      language === lang
                        ? 'border-primary bg-accent text-foreground'
                        : 'border-border text-muted-foreground hover:text-foreground',
                    )}
                  >
                    {lang === 'en' ? 'English (LTR)' : 'العربية (RTL)'}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-medium text-foreground">{t.settings.appearance.title}</p>
              <div className="grid grid-cols-3 gap-1 rounded-md border border-border bg-muted/50 p-0.5">
                {(['dark', 'light', 'system'] as ThemeMode[]).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setTheme(mode)}
                    className={cn(
                      'rounded px-2 py-1.5 text-xs font-medium transition-colors cursor-pointer',
                      theme === mode
                        ? 'bg-card text-foreground'
                        : 'text-muted-foreground hover:text-foreground',
                    )}
                  >
                    {t.preferencesDialog.themes[mode]}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-medium text-foreground">{t.preferencesDialog.unitsLabel}</p>
              <div className="grid grid-cols-2 gap-1 rounded-md border border-border bg-muted/50 p-0.5">
                {(['metric', 'imperial'] as UnitSystem[]).map((unit) => (
                  <button
                    key={unit}
                    type="button"
                    onClick={() => setUnitSystem(unit)}
                    className={cn(
                      'rounded px-2 py-1.5 text-xs font-medium transition-colors cursor-pointer',
                      unitSystem === unit
                        ? 'bg-card text-foreground'
                        : 'text-muted-foreground hover:text-foreground',
                    )}
                  >
                    {t.preferencesDialog.units[unit]}
                  </button>
                ))}
              </div>
            </div>

            <PrayerReminderSettings isRtl={isRtl} />

            <UserApiKeysSettings isRtl={isRtl} />

            <PWAInstallButton />

            <Button variant="outline" size="sm" className="w-full" onClick={resetPreferences}>
              {t.settings.resetDefaults}
            </Button>
          </div>
        )}

        {activePanel === 'sources' && (
          <div className="space-y-3">
            <p className="rounded-md border border-border bg-muted/40 p-2.5 text-[11px] leading-relaxed text-muted-foreground">
              {s.sources.noBackendNote}
            </p>
            <ul className="divide-y divide-border text-xs">
              {SOURCE_REGISTRY.map((src) => (
                <li key={src.id} className="space-y-0.5 py-2.5 first:pt-0">
                  <a
                    href={src.documentationUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="font-medium text-foreground hover:text-primary hover:underline"
                  >
                    {src.name}
                  </a>
                  <p className="text-[11px] text-muted-foreground">
                    {src.provider} · {src.license}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </aside>
  );
}

function PrayerReminderSettings({isRtl}: {isRtl: boolean}) {
  const prayerReminder = useFavoritesStore((s) => s.prayerReminder);
  const setPrayerReminder = useFavoritesStore((s) => s.setPrayerReminder);
  const favoriteCitiesCount = useFavoritesStore((s) => s.favoriteCities.length);
  const [notifStatus, setNotifStatus] = useState<string | null>(() =>
    typeof Notification !== 'undefined' ? Notification.permission : 'unsupported',
  );

  const requestBrowserPermission = async () => {
    if (typeof Notification === 'undefined') {
      setNotifStatus('unsupported');
      return;
    }
    try {
      const res = await Notification.requestPermission();
      setNotifStatus(res);
      if (res === 'granted') {
        setPrayerReminder({browserNotify: true, enabled: true});
      }
    } catch {
      setNotifStatus('denied');
    }
  };

  return (
    <div className="space-y-2.5 rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <Bell className="h-3.5 w-3.5 text-emerald-400" />
          <p className="text-xs font-medium text-foreground">
            {isRtl ? 'تنبيهات أوقات الصلاة' : 'Prayer Reminders'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setPrayerReminder({enabled: !prayerReminder.enabled})}
          className={cn(
            'rounded-md border px-2 py-0.5 text-[10.5px] font-semibold transition-colors cursor-pointer',
            prayerReminder.enabled
              ? 'border-emerald-400 bg-emerald-500/20 text-emerald-300'
              : 'border-border bg-card text-muted-foreground hover:text-foreground',
          )}
        >
          {prayerReminder.enabled ? (isRtl ? 'مفعّل' : 'On') : isRtl ? 'معطّل' : 'Off'}
        </button>
      </div>

      <p className="text-[10.5px] leading-snug text-muted-foreground">
        {favoriteCitiesCount > 0
          ? isRtl
            ? `يتم تذكيرك بصلاة مدنك المثبتة في المفضلة (${favoriteCitiesCount}).`
            : `Reminds you before prayers for your ${favoriteCitiesCount} pinned city/cities.`
          : isRtl
            ? 'ثبّت مدينة واحدة على الأقل (زر النجمة ★) داخل تبويب الصلاة لتفعيل التنبيهات.'
            : 'Pin at least one city (★) inside the Prayer tab to receive reminders.'}
      </p>

      {prayerReminder.enabled && (
        <div className="space-y-2 border-t border-border/50 pt-2">
          <div className="space-y-1">
            <span className="text-[10px] text-muted-foreground">
              {isRtl ? 'التنبيه قبل الأذان بـ' : 'Remind before prayer'}
            </span>
            <div className="grid grid-cols-4 gap-1">
              {[0, 5, 10, 15].map((mins) => (
                <button
                  key={mins}
                  type="button"
                  onClick={() => setPrayerReminder({leadMinutes: mins})}
                  className={cn(
                    'rounded border py-1 font-mono text-[10px] font-medium transition-colors cursor-pointer',
                    prayerReminder.leadMinutes === mins
                      ? 'border-emerald-400 bg-emerald-500/20 text-emerald-300'
                      : 'border-border bg-background/50 text-muted-foreground hover:text-foreground',
                  )}
                >
                  {mins === 0 ? (isRtl ? 'الأذان' : '0m') : `${mins}m`}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setPrayerReminder({soundEnabled: !prayerReminder.soundEnabled})}
              className={cn(
                'flex flex-1 items-center justify-center gap-1 rounded border py-1.5 text-[10.5px] font-medium transition-colors cursor-pointer',
                prayerReminder.soundEnabled
                  ? 'border-emerald-400/60 bg-emerald-500/15 text-foreground'
                  : 'border-border text-muted-foreground hover:text-foreground',
              )}
            >
              <Volume2 className="h-3 w-3" />
              {isRtl ? 'نغمة هادئة' : 'Soft chime'}
            </button>
            <button
              type="button"
              onClick={() => playGentlePrayerChime()}
              className="rounded border border-border bg-background/60 px-2.5 py-1.5 text-[10.5px] text-muted-foreground hover:text-foreground cursor-pointer"
            >
              {isRtl ? 'تجربة' : 'Test'}
            </button>
          </div>

          {notifStatus !== 'unsupported' && (
            <button
              type="button"
              onClick={() => {
                if (notifStatus === 'granted') {
                  setPrayerReminder({browserNotify: !prayerReminder.browserNotify});
                } else {
                  requestBrowserPermission();
                }
              }}
              className={cn(
                'w-full rounded border py-1.5 text-[10.5px] font-medium transition-colors cursor-pointer',
                prayerReminder.browserNotify && notifStatus === 'granted'
                  ? 'border-emerald-400/60 bg-emerald-500/15 text-emerald-300'
                  : 'border-border bg-background/40 text-muted-foreground hover:text-foreground',
              )}
            >
              {notifStatus === 'granted'
                ? prayerReminder.browserNotify
                  ? isRtl
                    ? 'إشعارات المتصفح: مفعّلة'
                    : 'Browser notifications: On'
                  : isRtl
                    ? 'إشعارات المتصفح: متوقفة'
                    : 'Browser notifications: Off'
                : isRtl
                  ? 'السماح بإشعارات المتصفح'
                  : 'Allow browser notifications'}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function LayerGroup({title, children}: {title: string; children: React.ReactNode}) {
  return (
    <div className="space-y-1.5">
      <p className="px-0.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/85">
        {title}
      </p>
      <div className="space-y-1.5">{children}</div>
    </div>
  );
}

function OptionalErrorNotice({
  error,
  isRtl,
  onRetry,
  onOpenSettings,
}: {
  error: unknown;
  isRtl: boolean;
  onRetry?: () => void;
  onOpenSettings?: () => void;
}) {
  const isTyped = error instanceof OptionalLayerError;
  const kind = isTyped ? error.kind : 'network';
  const retrySec = isTyped ? error.retryAfterSeconds : undefined;

  let text: string;
  if (kind === 'invalid-key') {
    text = isRtl
      ? 'مفتاح API غير صالح أو منتهي الصلاحية. عدّله من الإعدادات.'
      : 'Invalid or expired API key. Update it in Settings.';
  } else if (kind === 'rate-limited') {
    text = retrySec
      ? isRtl
        ? `تم بلوغ الحد الأقصى للطلبات. أعد المحاولة بعد ${retrySec} ثانية.`
        : `Rate limit exceeded. Retry in ${retrySec}s.`
      : isRtl
        ? 'تم بلوغ الحد الأقصى للطلبات (quota/429). حاول لاحقاً.'
        : 'Rate limit or quota exceeded (429). Try again later.';
  } else {
    text = isRtl
      ? 'تعذّر جلب البيانات حالياً. تحقق من الاتصال ثم أعد المحاولة.'
      : 'Unable to load feed right now. Check connection and retry.';
  }

  return (
    <div
      className={cn(
        'flex items-start justify-between gap-2 rounded-md border px-2 py-1.5 text-[10px] leading-snug',
        kind === 'rate-limited'
          ? 'border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-200'
          : 'border-rose-500/40 bg-rose-500/10 text-rose-800 dark:text-rose-200',
      )}
    >
      <span className="flex items-start gap-1.5">
        <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0" />
        <span>{text}</span>
      </span>
      {kind === 'invalid-key' && onOpenSettings ? (
        <button
          type="button"
          onClick={onOpenSettings}
          className="shrink-0 font-semibold underline hover:opacity-80 cursor-pointer"
        >
          {isRtl ? 'الإعدادات' : 'Settings'}
        </button>
      ) : onRetry && kind !== 'invalid-key' ? (
        <button
          type="button"
          onClick={onRetry}
          className="shrink-0 font-semibold underline hover:opacity-80 cursor-pointer"
        >
          {isRtl ? 'إعادة' : 'Retry'}
        </button>
      ) : null}
    </div>
  );
}

function UserKeyPrompt({
  configured,
  signupUrl,
  isRtl,
  onOpenSettings,
  configuredNote,
  unconfiguredNote,
}: {
  configured: boolean;
  signupUrl: string;
  isRtl: boolean;
  onOpenSettings: () => void;
  configuredNote?: string;
  unconfiguredNote?: string;
}) {
  if (configured) {
    return configuredNote ? (
      <div className="flex items-center gap-1.5 text-[10px] text-emerald-700 dark:text-emerald-300">
        <KeyRound className="h-3 w-3 shrink-0" />
        <span>{configuredNote}</span>
      </div>
    ) : null;
  }
  return (
    <div className="flex flex-wrap items-center justify-between gap-1.5 text-[10px] text-muted-foreground">
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onOpenSettings();
        }}
        className="inline-flex items-center gap-1 font-medium text-amber-700 hover:underline dark:text-amber-300 cursor-pointer"
      >
        <KeyRound className="h-3 w-3 shrink-0" />
        <span>{unconfiguredNote ?? (isRtl ? 'أضف مفتاحك من الإعدادات' : 'Add your key in Settings')}</span>
      </button>
      <a
        href={signupUrl}
        target="_blank"
        rel="noopener noreferrer"
        onClick={(e) => e.stopPropagation()}
        className="inline-flex items-center gap-0.5 font-medium text-primary hover:underline"
      >
        <span>{isRtl ? 'مفتاح مجاني' : 'Free key'}</span>
        <ExternalLink className="h-2.5 w-2.5" />
      </a>
    </div>
  );
}

function LayerCard({
  layerId,
  active,
  disabled = false,
  accentClass,
  dotClass,
  icon,
  label,
  desc,
  badge,
  opacity,
  onOpacityChange,
  onToggle,
  extra,
  isRtl,
}: {
  layerId: AtlasLayerId;
  active: boolean;
  disabled?: boolean;
  accentClass: string;
  dotClass: string;
  icon: React.ReactNode;
  label: string;
  desc: string;
  badge?: string;
  opacity?: number;
  onOpacityChange?: (value: number) => void;
  onToggle: () => void;
  extra?: React.ReactNode;
  isRtl: boolean;
}) {
  const showOpacity =
    !disabled && active && OPACITY_SUPPORTED.has(layerId) && typeof opacity === 'number' && onOpacityChange;

  return (
    <div
      role="button"
      tabIndex={disabled ? -1 : 0}
      aria-pressed={active}
      aria-disabled={disabled}
      onClick={() => {
        if (!disabled) onToggle();
      }}
      onKeyDown={(e) => {
        if (!disabled && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          onToggle();
        }
      }}
      className={cn(
        'group rounded-lg border p-2.5 transition-all select-none',
        disabled ? 'cursor-default opacity-90' : 'cursor-pointer',
        active
          ? `${accentClass} shadow-sm`
          : 'border-border/80 bg-background/35 hover:border-border hover:bg-background/65',
      )}
    >
      <div className="flex items-start gap-2.5">
        <div
          className={cn(
            'mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md border transition-colors',
            active ? 'border-white/20 bg-background/60' : 'border-border/70 bg-card/50 opacity-75 group-hover:opacity-100',
          )}
        >
          {icon}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <p className={cn('truncate text-xs font-medium', active ? 'text-foreground' : 'text-foreground/85')}>
              {label}
            </p>
            <div className="flex shrink-0 items-center gap-1.5">
              {badge && (
                <span dir="ltr" className="rounded bg-background/70 px-1.5 py-0.5 font-mono text-[9.5px] font-semibold text-foreground/90 tabular-nums">
                  {badge}
                </span>
              )}
              <span
                aria-hidden="true"
                className={cn(
                  'h-2 w-2 rounded-full transition-all',
                  active ? `${dotClass} ring-2 ring-white/25` : 'bg-muted-foreground/30',
                )}
              />
            </div>
          </div>
          <p className="mt-0.5 text-[10.5px] leading-snug text-muted-foreground">{desc}</p>
        </div>
      </div>

      {showOpacity && (
        <div
          className="mt-2 flex items-center gap-2 border-t border-border/50 pt-2"
          onClick={(e) => e.stopPropagation()}
        >
          <span className="text-[9.5px] text-muted-foreground whitespace-nowrap">
            {isRtl ? 'الشفافية' : 'Opacity'}
          </span>
          <input
            type="range"
            min={0.15}
            max={1}
            step={0.05}
            value={opacity}
            onChange={(e) => onOpacityChange(Number(e.target.value))}
            className="h-1 flex-1 cursor-pointer accent-primary"
            aria-label={`${label} opacity`}
          />
          <span dir="ltr" className="w-7 text-end font-mono text-[9.5px] text-muted-foreground tabular-nums">
            {Math.round(opacity * 100)}%
          </span>
        </div>
      )}

      {extra && (
        <div className="mt-2 border-t border-border/50 pt-2" onClick={(e) => e.stopPropagation()}>
          {extra}
        </div>
      )}
    </div>
  );
}
