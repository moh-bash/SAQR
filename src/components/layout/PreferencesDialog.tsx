import {Link} from 'react-router-dom';
import {Button} from '@/components/ui/button';
import {
  Dialog,
  DialogDescription,
  DialogHeader,
  DialogPanel,
  DialogTitle,
} from '@/components/ui/dialog';
import {Switch} from '@/components/ui/switch';
import {useI18n} from '@/hooks/useI18n';
import {MAP_STYLE_PRESETS} from '@/lib/map/map-styles';
import {cn} from '@/lib/utils/cn';
import {useAppStore} from '@/store/useAppStore';
import {usePreferencesStore} from '@/store/usePreferencesStore';
import type {MapStylePresetId} from '@/types/map';
import type {LanguageMode, ThemeMode, UnitSystem} from '@/types/preferences';

export function PreferencesDialog() {
  const {t, language, setLanguage} = useI18n();
  const open = useAppStore((state) => state.preferencesOpen);
  const setOpen = useAppStore((state) => state.setPreferencesOpen);

  const theme = usePreferencesStore((state) => state.theme);
  const setTheme = usePreferencesStore((state) => state.setTheme);
  const unitSystem = usePreferencesStore((state) => state.unitSystem);
  const setUnitSystem = usePreferencesStore((state) => state.setUnitSystem);
  const mapStylePreset = usePreferencesStore((state) => state.mapStylePreset);
  const setMapStylePreset = usePreferencesStore((state) => state.setMapStylePreset);
  const showMapCoordinates = usePreferencesStore((state) => state.showMapCoordinates);
  const setShowMapCoordinates = usePreferencesStore((state) => state.setShowMapCoordinates);

  const languages: {id: LanguageMode; label: string}[] = [
    {id: 'en', label: 'English'},
    {id: 'ar', label: 'العربية'},
  ];
  const themes: ThemeMode[] = ['dark', 'light', 'system'];
  const units: UnitSystem[] = ['metric', 'imperial'];

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogPanel className="max-w-md">
        <DialogHeader>
          <DialogTitle>{t.preferencesDialog.title}</DialogTitle>
          <DialogDescription>{t.preferencesDialog.description}</DialogDescription>
        </DialogHeader>

        <div className="space-y-5">
          <div className="space-y-2">
            <label className="text-xs font-medium text-foreground">
              {t.preferencesDialog.languageLabel}
            </label>
            <div className="grid grid-cols-2 gap-1 rounded-md border border-border bg-muted/50 p-1">
              {languages.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setLanguage(item.id)}
                  className={cn(
                    'rounded px-2 py-1.5 text-xs font-medium transition-colors cursor-pointer',
                    language === item.id
                      ? 'bg-card text-foreground'
                      : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-medium text-foreground">
              {t.preferencesDialog.appearanceLabel}
            </label>
            <div className="grid grid-cols-3 gap-1 rounded-md border border-border bg-muted/50 p-1">
              {themes.map((mode) => (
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
            <label className="text-xs font-medium text-foreground">
              {t.preferencesDialog.unitsLabel}
            </label>
            <div className="grid grid-cols-2 gap-1 rounded-md border border-border bg-muted/50 p-1">
              {units.map((unit) => (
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

          <div className="space-y-2">
            <label className="text-xs font-medium text-foreground">
              {t.preferencesDialog.mapStyleLabel}
            </label>
            <div className="grid grid-cols-3 gap-1 rounded-md border border-border bg-muted/50 p-1">
              {(Object.keys(MAP_STYLE_PRESETS) as MapStylePresetId[]).map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setMapStylePreset(preset)}
                  className={cn(
                    'rounded px-2 py-1.5 text-xs font-medium transition-colors cursor-pointer',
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

          <div className="flex items-center justify-between gap-4 border-t border-border pt-4">
            <div>
              <p className="text-xs font-medium text-foreground">
                {t.preferencesDialog.coordsLabel}
              </p>
              <p className="text-xs text-muted-foreground">
                {t.preferencesDialog.coordsDescription}
              </p>
            </div>
            <Switch
              checked={showMapCoordinates}
              onCheckedChange={setShowMapCoordinates}
              aria-label={t.preferencesDialog.coordsLabel}
            />
          </div>

          <div className="flex items-center justify-between border-t border-border pt-4">
            <Button asChild variant="outline" size="sm" onClick={() => setOpen(false)}>
              <Link to="/settings">{t.preferencesDialog.allSettings}</Link>
            </Button>
            <Button size="sm" onClick={() => setOpen(false)}>
              {t.common.done}
            </Button>
          </div>
        </div>
      </DialogPanel>
    </Dialog>
  );
}
