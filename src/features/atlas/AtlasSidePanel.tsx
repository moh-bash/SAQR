import {
  Activity,
  Anchor,
  Cable,
  Camera,
  Flame,
  Globe2,
  Orbit,
  Plane,
  PlaneLanding,
  Radio,
  RefreshCw,
  Ship,
  X,
  Zap,
} from 'lucide-react';
import {useMemo} from 'react';
import {Button} from '@/components/ui/button';
import {Switch} from '@/components/ui/switch';
import {useI18n} from '@/hooks/useI18n';
import {ATLAS_STRINGS} from '@/i18n/atlas-strings';
import {MAP_STYLE_PRESETS} from '@/lib/map/map-styles';
import {cn} from '@/lib/utils/cn';
import {SOURCE_REGISTRY} from '@/services/sources/source-registry';
import {useAtlasStore} from '@/store/useAtlasStore';
import {usePreferencesStore} from '@/store/usePreferencesStore';
import type {CountryProfile, RegionFilter, StreamConnectionState} from '@/types/atlas';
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
  cablesCount: number;
  cablesLoading: boolean;
  powerPlantsCount: number;
  powerPlantsLoading: boolean;
  airportsCount: number;
  airportsLoading: boolean;
  portsCount: number;
  portsLoading: boolean;
  onRefreshAircraft: () => void;
  onRefreshShips: () => void;
}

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
  cablesCount,
  cablesLoading,
  powerPlantsCount,
  powerPlantsLoading,
  airportsCount,
  airportsLoading,
  portsCount,
  portsLoading,
  onRefreshAircraft,
  onRefreshShips,
}: AtlasSidePanelProps) {
  const {language, setLanguage, isRtl, t} = useI18n();
  const s = ATLAS_STRINGS[language];

  const activePanel = useAtlasStore((state) => state.activePanel);
  const setActivePanel = useAtlasStore((state) => state.setActivePanel);
  const layers = useAtlasStore((state) => state.layers);
  const toggleLayer = useAtlasStore((state) => state.toggleLayer);
  const regionFilter = useAtlasStore((state) => state.regionFilter);
  const setRegionFilter = useAtlasStore((state) => state.setRegionFilter);
  const selectCountry = useAtlasStore((state) => state.selectCountry);
  const requestFlyTo = useAtlasStore((state) => state.requestFlyTo);

  const mapStylePreset = usePreferencesStore((state) => state.mapStylePreset);
  const setMapStylePreset = usePreferencesStore((state) => state.setMapStylePreset);
  const showMapCoordinates = usePreferencesStore((state) => state.showMapCoordinates);
  const setShowMapCoordinates = usePreferencesStore((state) => state.setShowMapCoordinates);
  const theme = usePreferencesStore((state) => state.theme);
  const setTheme = usePreferencesStore((state) => state.setTheme);
  const unitSystem = usePreferencesStore((state) => state.unitSystem);
  const setUnitSystem = usePreferencesStore((state) => state.setUnitSystem);
  const resetPreferences = usePreferencesStore((state) => state.resetPreferences);

  const filteredCountries = useMemo(() => {
    const base =
      regionFilter === 'all'
        ? countries
        : countries.filter((c) => c.region === regionFilter);
    return base.slice(0, 80);
  }, [countries, regionFilter]);

  if (activePanel === 'none') {
    return null;
  }

  const regions: RegionFilter[] = ['all', 'Africa', 'Americas', 'Asia', 'Europe', 'Oceania'];

  return (
    <aside
      aria-label="Atlas control panel"
      className="pointer-events-auto flex max-h-[calc(100dvh-10rem)] w-[calc(100vw-1.5rem)] max-w-[304px] flex-col overflow-hidden rounded-lg border border-border bg-card/95 backdrop-blur-md"
    >
      <div className="flex items-start justify-between gap-2 border-b border-border px-4 py-3">
        <div>
          <h2 className="font-display text-sm font-semibold text-foreground">
            {activePanel === 'layers' && s.layers.title}
            {activePanel === 'filters' && s.filters.title}
            {activePanel === 'settings' && t.settings.title}
            {activePanel === 'sources' && s.sources.title}
          </h2>
          <p className="mt-0.5 text-[11px] text-muted-foreground">
            {activePanel === 'layers' && s.layers.subtitle}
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

      <div className="flex-1 overflow-y-auto p-3.5 space-y-4">
        {activePanel === 'layers' && (
          <>
            <div className="space-y-2.5">
              {/* Country boundaries */}
              <div className="flex items-start justify-between gap-3 rounded-md border border-border bg-background/40 p-2.5">
                <div className="flex items-start gap-2.5">
                  <Globe2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  <div>
                    <p className="text-xs font-medium text-foreground">{s.layers.boundaries.label}</p>
                    <p className="text-[11px] text-muted-foreground">{s.layers.boundaries.desc}</p>
                  </div>
                </div>
                <Switch checked={layers.boundaries} onCheckedChange={() => toggleLayer('boundaries')} />
              </div>

              {/* Selected Country Radio Pins */}
              <div className="space-y-1.5 rounded-md border border-border bg-background/40 p-2.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <Radio className="mt-0.5 h-4 w-4 shrink-0 text-accent-cyan" />
                    <div>
                      <p className="text-xs font-medium text-foreground">{s.layers.radio.label}</p>
                      <p className="text-[11px] text-muted-foreground">{s.layers.radio.desc}</p>
                    </div>
                  </div>
                  <Switch checked={layers.radio} onCheckedChange={() => toggleLayer('radio')} />
                </div>
                {layers.radio && selectedCountryRadioCount > 0 && (
                  <p className="border-t border-border/70 pt-2 text-[11px] text-muted-foreground">
                    {s.layers.activeCount(selectedCountryRadioCount)}
                  </p>
                )}
              </div>

              {/* Selected Country Public Cameras */}
              <div className="space-y-1.5 rounded-md border border-border bg-background/40 p-2.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <Camera className="mt-0.5 h-4 w-4 shrink-0 text-purple-400" />
                    <div>
                      <p className="text-xs font-medium text-foreground">{s.layers.cameras.label}</p>
                      <p className="text-[11px] text-muted-foreground">{s.layers.cameras.desc}</p>
                    </div>
                  </div>
                  <Switch checked={layers.cameras} onCheckedChange={() => toggleLayer('cameras')} />
                </div>
                {layers.cameras && selectedCountryCameraCount > 0 && (
                  <p className="border-t border-border/70 pt-2 text-[11px] text-muted-foreground">
                    {s.layers.activeCount(selectedCountryCameraCount)}
                  </p>
                )}
              </div>

              {/* Live aircraft */}
              <div className="space-y-2 rounded-md border border-border bg-background/40 p-2.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <Plane className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                    <div>
                      <p className="text-xs font-medium text-foreground">{s.layers.aircraft.label}</p>
                      <p className="text-[11px] text-muted-foreground">{s.layers.aircraft.desc}</p>
                    </div>
                  </div>
                  <Switch checked={layers.aircraft} onCheckedChange={() => toggleLayer('aircraft')} />
                </div>
                {layers.aircraft && (
                  <div className="space-y-2 border-t border-border/70 pt-2 text-[11px] text-muted-foreground">
                    <div className="flex items-center justify-between gap-2">
                      <span className={aircraftError ? 'text-rose-400' : ''}>
                        {aircraftLoading
                          ? s.layers.loading
                          : aircraftError
                            ? s.layers.errorFetch
                            : s.layers.activeCount(aircraftCount)}
                      </span>
                      <button
                        type="button"
                        onClick={onRefreshAircraft}
                        className="inline-flex items-center gap-1 text-primary hover:underline cursor-pointer"
                      >
                        <RefreshCw className="h-3 w-3" />
                        {s.refreshAircraft}
                      </button>
                    </div>
                    {aircraftUpdatedAt > 0 && !aircraftError && (
                      <p dir="ltr" className="font-mono text-[10px] text-muted-foreground/80">
                        {isRtl ? 'آخر تحديث:' : 'Updated:'}{' '}
                        {new Date(aircraftUpdatedAt).toLocaleTimeString()}
                      </p>
                    )}
                    <div className="flex flex-wrap gap-1">
                      {[
                        {label: isRtl ? 'أوروبا' : 'Europe', lat: 48.5, lon: 10.0},
                        {label: isRtl ? 'الشرق الأوسط' : 'Middle East', lat: 26.5, lon: 48.0},
                        {label: isRtl ? 'مصر' : 'Egypt', lat: 30.0, lon: 31.2},
                        {label: isRtl ? 'أمريكا' : 'US East', lat: 39.5, lon: -77.0},
                      ].map((hub) => (
                        <button
                          key={hub.label}
                          type="button"
                          onClick={() => requestFlyTo(hub.lon, hub.lat, 5.2)}
                          className="rounded border border-border bg-card/70 px-1.5 py-0.5 text-[10px] font-medium text-foreground transition-colors hover:border-amber-400 hover:text-amber-400 cursor-pointer"
                        >
                          {hub.label}
                        </button>
                      ))}
                    </div>
                    <p>{s.layers.aircraftHint}</p>
                  </div>
                )}
              </div>

              {/* Live ships */}
              <div className="space-y-2 rounded-md border border-border bg-background/40 p-2.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <Ship className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                    <div>
                      <p className="text-xs font-medium text-foreground">{s.layers.ships.label}</p>
                      <p className="text-[11px] text-muted-foreground">{s.layers.ships.desc}</p>
                    </div>
                  </div>
                  <Switch checked={layers.ships} onCheckedChange={() => toggleLayer('ships')} />
                </div>
                {layers.ships && (
                  <div className="space-y-2 border-t border-border/70 pt-2 text-[11px] text-muted-foreground">
                    <div className="flex items-start justify-between gap-2">
                      <p
                        className={cn(
                          vesselStatus === 'connected' && 'text-emerald-400',
                          vesselStatus === 'error' && vesselCount === 0 && 'text-rose-400',
                        )}
                      >
                        {vesselCount > 0
                          ? s.layers.activeCount(vesselCount)
                          : vesselStatus === 'connecting'
                            ? s.layers.streamConnecting
                            : vesselStatus === 'connected'
                              ? s.layers.streamConnected
                              : vesselStatus === 'error'
                                ? vesselStatusNote || s.layers.streamError
                                : s.layers.streamWaiting}
                      </p>
                      <button
                        type="button"
                        onClick={onRefreshShips}
                        className="inline-flex shrink-0 items-center gap-1 text-primary hover:underline cursor-pointer"
                      >
                        <RefreshCw className="h-3 w-3" />
                        {s.refreshShips}
                      </button>
                    </div>
                    {vesselUpdatedAt > 0 && (
                      <p dir="ltr" className="font-mono text-[10px] text-muted-foreground/80">
                        {isRtl ? 'آخر تحديث:' : 'Updated:'}{' '}
                        {new Date(vesselUpdatedAt).toLocaleTimeString()}
                      </p>
                    )}
                    <div className="flex flex-wrap gap-1">
                      {[
                        {label: s.inspector.balticHub, lat: 59.8, lon: 22.8, zoom: 6.2},
                        {label: s.inspector.channelHub, lat: 50.8, lon: 1.0, zoom: 7.0},
                        {label: s.inspector.suezHub, lat: 30.4, lon: 32.35, zoom: 7.2},
                        {label: s.inspector.gibraltarHub, lat: 36.0, lon: -5.4, zoom: 7.2},
                        {label: s.inspector.singaporeHub, lat: 1.22, lon: 103.85, zoom: 7.5},
                      ].map((hub) => (
                        <button
                          key={hub.label}
                          type="button"
                          onClick={() => requestFlyTo(hub.lon, hub.lat, hub.zoom)}
                          className="rounded border border-border bg-card/70 px-1.5 py-0.5 text-[10px] font-medium text-foreground transition-colors hover:border-emerald-400 hover:text-emerald-400 cursor-pointer"
                        >
                          {hub.label}
                        </button>
                      ))}
                    </div>
                    <p>{s.layers.shipsHint}</p>
                  </div>
                )}
              </div>

              {/* Earthquakes (USGS) */}
              <div className="space-y-1.5 rounded-md border border-border bg-background/40 p-2.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <Activity className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                    <div>
                      <p className="text-xs font-medium text-foreground">{s.layers.earthquakes.label}</p>
                      <p className="text-[11px] text-muted-foreground">{s.layers.earthquakes.desc}</p>
                    </div>
                  </div>
                  <Switch checked={layers.earthquakes} onCheckedChange={() => toggleLayer('earthquakes')} />
                </div>
                {layers.earthquakes && (
                  <p className="border-t border-border/70 pt-2 text-[11px] text-muted-foreground">
                    {earthquakesLoading ? s.layers.loading : s.layers.activeCount(earthquakesCount)}
                  </p>
                )}
              </div>

              {/* Natural Disasters (NASA EONET) */}
              <div className="space-y-1.5 rounded-md border border-border bg-background/40 p-2.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <Flame className="mt-0.5 h-4 w-4 shrink-0 text-orange-400" />
                    <div>
                      <p className="text-xs font-medium text-foreground">{s.layers.disasters.label}</p>
                      <p className="text-[11px] text-muted-foreground">{s.layers.disasters.desc}</p>
                    </div>
                  </div>
                  <Switch checked={layers.disasters} onCheckedChange={() => toggleLayer('disasters')} />
                </div>
                {layers.disasters && (
                  <p className="border-t border-border/70 pt-2 text-[11px] text-muted-foreground">
                    {disastersLoading ? s.layers.loading : s.layers.activeCount(disastersCount)}
                  </p>
                )}
              </div>

              {/* Live ISS Satellite & Orbit */}
              <div className="space-y-1.5 rounded-md border border-border bg-background/40 p-2.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <Orbit className="mt-0.5 h-4 w-4 shrink-0 text-cyan-300" />
                    <div>
                      <p className="text-xs font-medium text-foreground">{s.layers.satellites.label}</p>
                      <p className="text-[11px] text-muted-foreground">{s.layers.satellites.desc}</p>
                    </div>
                  </div>
                  <Switch checked={layers.satellites} onCheckedChange={() => toggleLayer('satellites')} />
                </div>
                {layers.satellites && (
                  <p className="border-t border-border/70 pt-2 text-[11px] text-muted-foreground">
                    {issLoading ? s.layers.loading : issActive ? 'ISS (ZARYA) · Live' : s.layers.errorFetch}
                  </p>
                )}
              </div>

              {/* Submarine Internet Cables */}
              <div className="space-y-1.5 rounded-md border border-border bg-background/40 p-2.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <Cable className="mt-0.5 h-4 w-4 shrink-0 text-indigo-400" />
                    <div>
                      <p className="text-xs font-medium text-foreground">{s.layers.cables.label}</p>
                      <p className="text-[11px] text-muted-foreground">{s.layers.cables.desc}</p>
                    </div>
                  </div>
                  <Switch checked={layers.cables} onCheckedChange={() => toggleLayer('cables')} />
                </div>
                {layers.cables && (
                  <p className="border-t border-border/70 pt-2 text-[11px] text-muted-foreground">
                    {cablesLoading ? s.layers.loading : s.layers.activeCount(cablesCount)}
                  </p>
                )}
              </div>

              {/* Major Power Plants (WRI) */}
              <div className="space-y-1.5 rounded-md border border-border bg-background/40 p-2.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <Zap className="mt-0.5 h-4 w-4 shrink-0 text-yellow-400" />
                    <div>
                      <p className="text-xs font-medium text-foreground">{s.layers.powerPlants.label}</p>
                      <p className="text-[11px] text-muted-foreground">{s.layers.powerPlants.desc}</p>
                    </div>
                  </div>
                  <Switch checked={layers.powerPlants} onCheckedChange={() => toggleLayer('powerPlants')} />
                </div>
                {layers.powerPlants && (
                  <p className="border-t border-border/70 pt-2 text-[11px] text-muted-foreground">
                    {powerPlantsLoading ? s.layers.loading : s.layers.activeCount(powerPlantsCount)}
                  </p>
                )}
              </div>

              {/* Major Airports */}
              <div className="space-y-1.5 rounded-md border border-border bg-background/40 p-2.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <PlaneLanding className="mt-0.5 h-4 w-4 shrink-0 text-sky-400" />
                    <div>
                      <p className="text-xs font-medium text-foreground">{s.layers.airports.label}</p>
                      <p className="text-[11px] text-muted-foreground">{s.layers.airports.desc}</p>
                    </div>
                  </div>
                  <Switch checked={layers.airports} onCheckedChange={() => toggleLayer('airports')} />
                </div>
                {layers.airports && (
                  <p className="border-t border-border/70 pt-2 text-[11px] text-muted-foreground">
                    {airportsLoading ? s.layers.loading : s.layers.activeCount(airportsCount)}
                  </p>
                )}
              </div>

              {/* Major Seaports */}
              <div className="space-y-1.5 rounded-md border border-border bg-background/40 p-2.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <Anchor className="mt-0.5 h-4 w-4 shrink-0 text-teal-400" />
                    <div>
                      <p className="text-xs font-medium text-foreground">{s.layers.ports.label}</p>
                      <p className="text-[11px] text-muted-foreground">{s.layers.ports.desc}</p>
                    </div>
                  </div>
                  <Switch checked={layers.ports} onCheckedChange={() => toggleLayer('ports')} />
                </div>
                {layers.ports && (
                  <p className="border-t border-border/70 pt-2 text-[11px] text-muted-foreground">
                    {portsLoading ? s.layers.loading : s.layers.activeCount(portsCount)}
                  </p>
                )}
              </div>
            </div>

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

            <div className="flex items-center justify-between border-y border-border py-2.5">
              <span className="text-xs text-foreground">{s.filters.coordsToggle}</span>
              <Switch checked={showMapCoordinates} onCheckedChange={setShowMapCoordinates} />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-foreground">{s.filters.countriesListTitle}</span>
                <span className="font-mono text-[11px] text-muted-foreground">
                  {s.filters.showingCountries(filteredCountries.length)}
                </span>
              </div>
              <ul className="space-y-1">
                {filteredCountries.map((country) => (
                  <li key={country.cca3}>
                    <button
                      type="button"
                      onClick={() => {
                        if (country.ccn3) {
                          selectCountry(country.ccn3, 'info');
                          requestFlyTo(country.latlng[1], country.latlng[0], 4.5);
                        }
                      }}
                      className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-start text-xs transition-colors hover:bg-accent cursor-pointer"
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
                  </li>
                ))}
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
