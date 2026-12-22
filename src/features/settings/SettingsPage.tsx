import {Languages, RotateCcw} from 'lucide-react';
import {PageContainer} from '@/components/shared/PageContainer';
import {CorsStatusText, SourceStatusText} from '@/components/shared/SourceStatusText';
import {Button} from '@/components/ui/button';
import {Card, CardContent, CardDescription, CardHeader, CardTitle} from '@/components/ui/card';
import {Switch} from '@/components/ui/switch';
import {APP_CONFIG} from '@/config/app.config';
import {useDataSources} from '@/hooks/useDataSources';
import {useDocumentTitle} from '@/hooks/useDocumentTitle';
import {useI18n} from '@/hooks/useI18n';
import {MAP_STYLE_PRESETS} from '@/lib/map/map-styles';
import {cn} from '@/lib/utils/cn';
import {usePreferencesStore} from '@/store/usePreferencesStore';
import type {MapStylePresetId} from '@/types/map';
import type {DateFormatPreference, LanguageMode, ThemeMode, UnitSystem} from '@/types/preferences';

export function SettingsPage() {
  const {t, language, setLanguage} = useI18n();
  useDocumentTitle(t.settings.title);

  const {summary} = useDataSources();

  const theme = usePreferencesStore((state) => state.theme);
  const setTheme = usePreferencesStore((state) => state.setTheme);
  const unitSystem = usePreferencesStore((state) => state.unitSystem);
  const setUnitSystem = usePreferencesStore((state) => state.setUnitSystem);
  const dateFormat = usePreferencesStore((state) => state.dateFormat);
  const setDateFormat = usePreferencesStore((state) => state.setDateFormat);
  const mapStylePreset = usePreferencesStore((state) => state.mapStylePreset);
  const setMapStylePreset = usePreferencesStore((state) => state.setMapStylePreset);
  const showMapCoordinates = usePreferencesStore((state) => state.showMapCoordinates);
  const setShowMapCoordinates = usePreferencesStore((state) => state.setShowMapCoordinates);
  const sidebarCollapsed = usePreferencesStore((state) => state.sidebarCollapsed);
  const setSidebarCollapsed = usePreferencesStore((state) => state.setSidebarCollapsed);
  const resetPreferences = usePreferencesStore((state) => state.resetPreferences);

  const languages: LanguageMode[] = ['en', 'ar'];
  const themes: ThemeMode[] = ['dark', 'light', 'system'];
  const dateFormats: DateFormatPreference[] = ['medium', 'iso', 'relative'];
  const units: UnitSystem[] = ['metric', 'imperial'];

  return (
    <PageContainer>
      <div className="flex flex-col gap-3 border-b border-border pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <h1 className="font-display text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            {t.settings.title}
          </h1>
          <p className="max-w-2xl text-sm text-muted-foreground">{t.settings.description}</p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={resetPreferences}
          className="self-start sm:self-auto"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          {t.settings.resetDefaults}
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Languages className="h-4 w-4 text-primary" aria-hidden="true" />
                <CardTitle>{t.settings.language.title}</CardTitle>
              </div>
              <CardDescription>{t.settings.language.description}</CardDescription>
            </CardHeader>
            <CardContent>
              <div
                role="group"
                aria-label={t.settings.language.title}
                className="grid grid-cols-1 gap-2 sm:grid-cols-2"
              >
                {languages.map((lang) => {
                  const option = t.settings.language.options[lang];
                  const active = language === lang;
                  return (
                    <button
                      key={lang}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setLanguage(lang)}
                      className={cn(
                        'flex flex-col items-start gap-1 rounded-md border p-3.5 text-start transition-colors cursor-pointer',
                        active
                          ? 'border-primary bg-accent text-foreground'
                          : 'border-border bg-background/40 text-muted-foreground hover:bg-accent/60 hover:text-foreground',
                      )}
                    >
                      <div className="flex w-full items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-foreground">
                          {option.native}
                        </span>
                        <span className="font-mono text-[11px] uppercase text-muted-foreground">
                          {lang === 'ar' ? 'RTL' : 'LTR'}
                        </span>
                      </div>
                      <span className="text-xs text-muted-foreground">{option.description}</span>
                    </button>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t.settings.appearance.title}</CardTitle>
              <CardDescription>
                {t.settings.appearance.descriptionPrefix}{' '}
                <code dir="ltr" className="font-mono text-xs text-foreground">
                  {APP_CONFIG.storageKeys.preferences}
                </code>
                .
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {themes.map((mode) => {
                  const item = t.settings.appearance.themes[mode];
                  return (
                    <button
                      key={mode}
                      type="button"
                      aria-pressed={theme === mode}
                      onClick={() => setTheme(mode)}
                      className={cn(
                        'flex flex-col items-start gap-1 rounded-md border p-3 text-start transition-colors cursor-pointer',
                        theme === mode
                          ? 'border-primary bg-accent text-foreground'
                          : 'border-border bg-background/40 text-muted-foreground hover:bg-accent/60 hover:text-foreground',
                      )}
                    >
                      <span className="text-sm font-medium text-foreground">{item.label}</span>
                      <span className="text-xs text-muted-foreground">{item.description}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between gap-4 border-t border-border pt-4">
                <div>
                  <p className="text-sm font-medium text-foreground">
                    {t.settings.appearance.collapseSidebarTitle}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {t.settings.appearance.collapseSidebarDescription}
                  </p>
                </div>
                <Switch
                  checked={sidebarCollapsed}
                  onCheckedChange={setSidebarCollapsed}
                  aria-label={t.settings.appearance.collapseSidebarTitle}
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t.settings.mapDefaults.title}</CardTitle>
              <CardDescription>{t.settings.mapDefaults.description}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                {(Object.keys(MAP_STYLE_PRESETS) as MapStylePresetId[]).map((presetKey) => {
                  const preset = MAP_STYLE_PRESETS[presetKey];
                  const localizedPreset = t.map.presets[presetKey];
                  const active = mapStylePreset === presetKey;
                  return (
                    <button
                      key={presetKey}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setMapStylePreset(presetKey)}
                      className={cn(
                        'flex w-full items-start justify-between gap-4 rounded-md border p-3 text-start transition-colors cursor-pointer',
                        active
                          ? 'border-primary bg-accent'
                          : 'border-border bg-background/40 hover:bg-accent/60',
                      )}
                    >
                      <div className="space-y-0.5">
                        <p className="text-sm font-medium text-foreground">
                          {localizedPreset.label}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {localizedPreset.description}
                        </p>
                      </div>
                      <span className="shrink-0 text-[11px] text-muted-foreground">
                        {preset.isOfflineSafe
                          ? t.settings.mapDefaults.offlineSafe
                          : t.settings.mapDefaults.publicTiles}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between gap-4 border-t border-border pt-4">
                <div>
                  <p className="text-sm font-medium text-foreground">
                    {t.settings.mapDefaults.showCoordsTitle}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {t.settings.mapDefaults.showCoordsDescription}
                  </p>
                </div>
                <Switch
                  checked={showMapCoordinates}
                  onCheckedChange={setShowMapCoordinates}
                  aria-label={t.settings.mapDefaults.showCoordsTitle}
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t.settings.units.title}</CardTitle>
              <CardDescription>{t.settings.units.description}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="space-y-2">
                <p className="text-xs font-medium text-foreground">
                  {t.settings.units.distanceLabel}
                </p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {units.map((unit) => (
                    <button
                      key={unit}
                      type="button"
                      aria-pressed={unitSystem === unit}
                      onClick={() => setUnitSystem(unit)}
                      className={cn(
                        'rounded-md border px-3 py-2 text-start text-xs font-medium transition-colors cursor-pointer',
                        unitSystem === unit
                          ? 'border-primary bg-accent text-foreground'
                          : 'border-border text-muted-foreground hover:bg-accent/60 hover:text-foreground',
                      )}
                    >
                      {unit === 'metric'
                        ? t.settings.units.metricLabel
                        : t.settings.units.imperialLabel}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-medium text-foreground">
                  {t.settings.units.dateFormatLabel}
                </p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {dateFormats.map((fmt) => (
                    <button
                      key={fmt}
                      type="button"
                      aria-pressed={dateFormat === fmt}
                      onClick={() => setDateFormat(fmt)}
                      className={cn(
                        'rounded-md border px-3 py-2 text-start text-xs font-medium transition-colors cursor-pointer',
                        dateFormat === fmt
                          ? 'border-primary bg-accent text-foreground'
                          : 'border-border text-muted-foreground hover:bg-accent/60 hover:text-foreground',
                      )}
                    >
                      {t.settings.units.dateFormats[fmt]}
                    </button>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6 lg:col-span-5">
          <Card>
            <CardHeader>
              <CardTitle>{t.settings.architecture.title}</CardTitle>
              <CardDescription>{t.settings.architecture.description}</CardDescription>
            </CardHeader>
            <CardContent>
              <dl className="divide-y divide-border text-sm">
                <div className="flex items-center justify-between gap-2 py-2.5 first:pt-0">
                  <dt className="text-muted-foreground">{t.settings.architecture.executionModel}</dt>
                  <dd className="text-xs font-medium text-foreground">
                    {t.settings.architecture.executionModelValue}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2 py-2.5">
                  <dt className="text-muted-foreground">{t.settings.architecture.backendProxy}</dt>
                  <dd className="text-xs font-medium text-foreground">{t.common.none}</dd>
                </div>
                <div className="flex items-center justify-between gap-2 py-2.5">
                  <dt className="text-muted-foreground">{t.settings.architecture.databaseAuth}</dt>
                  <dd className="text-xs font-medium text-foreground">{t.common.none}</dd>
                </div>
                <div className="flex items-center justify-between gap-2 py-2.5">
                  <dt className="text-muted-foreground">{t.settings.architecture.storage}</dt>
                  <dd className="text-xs font-medium text-foreground">
                    {t.settings.architecture.storageValue}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2 py-2.5">
                  <dt className="text-muted-foreground">
                    {t.settings.architecture.registeredSources}
                  </dt>
                  <dd className="font-mono text-xs text-foreground tabular-nums">
                    {t.settings.architecture.registeredSourcesValue(
                      summary.total,
                      summary.connected,
                    )}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2 py-2.5">
                  <dt className="text-muted-foreground">{t.settings.architecture.corsCandidates}</dt>
                  <dd className="font-mono text-xs text-foreground tabular-nums">
                    {t.settings.architecture.corsCandidatesValue(
                      summary.corsSupported,
                      summary.total,
                    )}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2 py-2.5 last:pb-0">
                  <dt className="text-muted-foreground">{t.settings.architecture.statusBaseline}</dt>
                  <dd>
                    <SourceStatusText status="planned" />
                  </dd>
                </div>
              </dl>
              <div className="mt-4 border-t border-border pt-3 text-xs leading-relaxed text-muted-foreground">
                {t.settings.architecture.footnotePrefix} <CorsStatusText cors="supported" />{' '}
                {t.settings.architecture.footnoteMiddle}{' '}
                <span dir="ltr" className="font-mono text-foreground">
                  DATA_SOURCES.md
                </span>
                {t.settings.architecture.footnoteSuffix}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </PageContainer>
  );
}
