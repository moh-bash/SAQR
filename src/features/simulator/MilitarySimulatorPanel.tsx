import {
  AlertTriangle,
  ArrowUp,
  BatteryCharging,
  CornerUpLeft,
  CornerUpRight,
  Crosshair,
  Download,
  Fuel,
  Info,
  LocateFixed,
  MapPin,
  Music,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Search,
  Shield,
  Signal,
  Trash2,
  Undo2,
  Upload,
  Volume2,
  VolumeX,
  WifiOff,
  X,
} from 'lucide-react';
import {useMemo, useState} from 'react';
import {
  CATEGORY_META,
  getMilitarySystemById,
  RANGE_TYPE_LABELS,
  type MilitaryCategory,
  type MilitarySystemSpec,
} from '@/data/military-systems';
import {CategoryIcon, WeaponSystemDetailModal} from '@/features/simulator/WeaponSystemDetailModal';
import {
  simulatorAudio,
  type AudioSlotStatus,
  type SimAudioSlot,
} from '@/lib/military/simulator-audio';
import {
  computeTotalDisclosedCost,
  formatSimDuration,
  type SimUnitStatus,
} from '@/lib/military/simulator-engine';
import {useWeaponPhoto} from '@/lib/military/weapon-photo-cache';
import {cn} from '@/lib/utils/cn';
import {formatNumber} from '@/lib/utils/format';
import {useAtlasStore} from '@/store/useAtlasStore';
import {getAllMilitarySystems, useMilitarySimStore} from '@/store/useMilitarySimStore';

const CATEGORIES: Array<'all' | MilitaryCategory> = [
  'all',
  'aircraft',
  'drone',
  'missile',
  'artillery',
  'ground',
  'naval',
  'air-defense',
];

const AUDIO_SLOT_LABELS: Record<SimAudioSlot, {ar: string; en: string}> = {
  aircraft: {ar: 'الطائرات', en: 'Aircraft'},
  drone: {ar: 'الدرونات', en: 'Drones'},
  missile: {ar: 'الصواريخ', en: 'Missiles'},
  artillery: {ar: 'المدفعية', en: 'Artillery'},
  impact: {ar: 'الانفجار/الوصول', en: 'Impact'},
};

const STATUS_META: Record<SimUnitStatus, {ar: string; en: string; cls: string}> = {
  idle: {ar: 'جاهزة', en: 'Ready', cls: 'text-muted-foreground'},
  moving: {ar: 'قيد الحركة', en: 'In transit', cls: 'text-sky-600 dark:text-sky-400'},
  paused: {ar: 'متوقفة مؤقتاً', en: 'Paused', cls: 'text-amber-600 dark:text-amber-400'},
  returning: {ar: 'عائدة للقاعدة', en: 'Returning', cls: 'text-indigo-600 dark:text-indigo-400'},
  arrived: {ar: 'وصلت للوجهة', en: 'Arrived', cls: 'text-emerald-600 dark:text-emerald-400'},
  'out-of-range': {ar: 'خارج المدى', en: 'Out of range', cls: 'text-rose-600 dark:text-rose-400'},
  'signal-lost': {ar: 'انقطع الاتصال (RC)', en: 'Signal lost', cls: 'text-rose-600 dark:text-rose-400'},
  'landed-no-fuel': {ar: 'هبوط لنفاد الطاقة', en: 'Landed (empty)', cls: 'text-rose-600 dark:text-rose-400'},
  returned: {ar: 'عادت للقاعدة', en: 'Returned', cls: 'text-emerald-600 dark:text-emerald-400'},
};

function WeaponLibraryThumb({system}: {system: MilitarySystemSpec}) {
  const {url} = useWeaponPhoto(system.wikipediaTitle);
  const meta = CATEGORY_META[system.category];
  if (url) {
    return (
      <div className="h-12 w-16 shrink-0 overflow-hidden rounded-lg border border-border/75 bg-muted/60">
        <img
          src={url}
          alt={system.commonName}
          loading="lazy"
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover"
        />
      </div>
    );
  }
  return (
    <span
      className="flex h-12 w-16 shrink-0 items-center justify-center rounded-lg border border-border/60 bg-muted/65"
      style={{color: meta.color}}
    >
      <CategoryIcon category={system.category} className="h-5 w-5" />
    </span>
  );
}

export function MilitarySimulatorPanel({
  language,
  mapCenter,
}: {
  language: 'ar' | 'en';
  mapCenter: {lat: number; lon: number};
}) {
  const isRtl = language === 'ar';
  const requestFlyTo = useAtlasStore((s) => s.requestFlyTo);

  const open = useMilitarySimStore((s) => s.open);
  const setOpen = useMilitarySimStore((s) => s.setOpen);
  const activeTab = useMilitarySimStore((s) => s.activeTab);
  const setActiveTab = useMilitarySimStore((s) => s.setActiveTab);
  const isPlaying = useMilitarySimStore((s) => s.isPlaying);
  const simSpeedMultiplier = useMilitarySimStore((s) => s.simSpeedMultiplier);
  const setSimSpeed = useMilitarySimStore((s) => s.setSimSpeed);
  const units = useMilitarySimStore((s) => s.units);
  const events = useMilitarySimStore((s) => s.events);
  const customSystems = useMilitarySimStore((s) => s.customSystems);
  const selectedUnitId = useMilitarySimStore((s) => s.selectedUnitId);
  const selectUnit = useMilitarySimStore((s) => s.selectUnit);
  const detailSystemId = useMilitarySimStore((s) => s.detailSystemId);
  const setDetailSystemId = useMilitarySimStore((s) => s.setDetailSystemId);
  const placementMode = useMilitarySimStore((s) => s.placementMode);
  const setPlacementMode = useMilitarySimStore((s) => s.setPlacementMode);
  const muted = useMilitarySimStore((s) => s.muted);
  const setMuted = useMilitarySimStore((s) => s.setMuted);
  const volume = useMilitarySimStore((s) => s.volume);
  const setVolume = useMilitarySimStore((s) => s.setVolume);
  const showRangeRings = useMilitarySimStore((s) => s.showRangeRings);
  const toggleRangeRings = useMilitarySimStore((s) => s.toggleRangeRings);
  const showTrails = useMilitarySimStore((s) => s.showTrails);
  const toggleTrails = useMilitarySimStore((s) => s.toggleTrails);

  const deployUnit = useMilitarySimStore((s) => s.deployUnit);
  const launchUnit = useMilitarySimStore((s) => s.launchUnit);
  const pauseUnit = useMilitarySimStore((s) => s.pauseUnit);
  const returnUnit = useMilitarySimStore((s) => s.returnUnit);
  const rcSteerUnit = useMilitarySimStore((s) => s.rcSteerUnit);
  const resetUnit = useMilitarySimStore((s) => s.resetUnit);
  const removeUnit = useMilitarySimStore((s) => s.removeUnit);
  const setUnitVariantRange = useMilitarySimStore((s) => s.setUnitVariantRange);
  const playAll = useMilitarySimStore((s) => s.playAll);
  const pauseAll = useMilitarySimStore((s) => s.pauseAll);
  const resetAll = useMilitarySimStore((s) => s.resetAll);
  const clearAllUnits = useMilitarySimStore((s) => s.clearAllUnits);
  const clearLog = useMilitarySimStore((s) => s.clearLog);
  const addCustomSystem = useMilitarySimStore((s) => s.addCustomSystem);
  const deleteCustomSystem = useMilitarySimStore((s) => s.deleteCustomSystem);

  const [categoryFilter, setCategoryFilter] = useState<'all' | MilitaryCategory>('all');
  const [search, setSearch] = useState('');
  const [showAudioSettings, setShowAudioSettings] = useState(false);
  const [audioLoading, setAudioLoading] = useState(false);
  const [audioStatuses, setAudioStatuses] = useState<AudioSlotStatus[]>(() =>
    simulatorAudio.getSlotStatuses(),
  );
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customCat, setCustomCat] = useState<MilitaryCategory>('aircraft');
  const [customSpeed, setCustomSpeed] = useState('800');
  const [customRange, setCustomRange] = useState('900');
  const [customRcRange, setCustomRcRange] = useState('');
  const [customCost, setCustomCost] = useState('');
  const [customFuel, setCustomFuel] = useState(true);
  const [customBattery, setCustomBattery] = useState(false);
  const [customDesc, setCustomDesc] = useState('');

  const allSystems = useMemo(() => getAllMilitarySystems(customSystems), [customSystems]);
  const filteredSystems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allSystems.filter((sys) => {
      if (categoryFilter !== 'all' && sys.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        sys.commonName.toLowerCase().includes(q) ||
        sys.commonNameAr.toLowerCase().includes(q) ||
        sys.officialName.toLowerCase().includes(q) ||
        sys.manufacturerCountry.toLowerCase().includes(q)
      );
    });
  }, [allSystems, categoryFilter, search]);

  const detailSystem = useMemo(
    () => (detailSystemId ? getMilitarySystemById(detailSystemId, customSystems) ?? null : null),
    [detailSystemId, customSystems],
  );

  const costSummary = useMemo(
    () => computeTotalDisclosedCost(units, allSystems),
    [units, allSystems],
  );

  const totalDistanceTraveled = useMemo(
    () => units.reduce((acc, u) => acc + u.distanceTraveledKm, 0),
    [units],
  );
  const maxElapsedSeconds = useMemo(
    () => units.reduce((acc, u) => Math.max(acc, u.elapsedSimSeconds), 0),
    [units],
  );

  if (!open) return null;

  const handleSubmitCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customName.trim()) return;
    const costNum = customCost.trim() ? Number(customCost) : null;
    const rcNum = customRcRange.trim() ? Number(customRcRange) : undefined;
    addCustomSystem({
      name: customName,
      category: customCat,
      speedKmh: Number(customSpeed) || 600,
      rangeKm: Number(customRange) || 500,
      usesFuel: customFuel && !customBattery,
      usesBattery: customBattery,
      controlLinkRangeKm: rcNum && Number.isFinite(rcNum) && rcNum > 0 ? rcNum : undefined,
      description: customDesc,
      unitCostMillionUsd: costNum !== null && Number.isFinite(costNum) && costNum >= 0 ? costNum : null,
    });
    setCustomName('');
    setCustomCost('');
    setCustomRcRange('');
    setCustomDesc('');
    setShowCustomForm(false);
  };

  const handleLoadRealSounds = async () => {
    setAudioLoading(true);
    try {
      await simulatorAudio.loadRealCommonsSounds();
      setAudioStatuses(simulatorAudio.getSlotStatuses());
    } finally {
      setAudioLoading(false);
    }
  };

  const handleUploadCustomSound = async (slot: SimAudioSlot, file: File | null) => {
    if (!file) return;
    await simulatorAudio.setCustomAudioFile(slot, file);
    setAudioStatuses(simulatorAudio.getSlotStatuses());
  };

  return (
    <>
      {/* Active Map Placement Prompt Banner */}
      {placementMode.kind !== 'idle' && (
        <div className="pointer-events-auto fixed left-1/2 top-[4.25rem] z-30 flex max-w-[92vw] -translate-x-1/2 items-center gap-2.5 rounded-xl border border-amber-500/50 bg-card/95 px-3.5 py-2 text-xs font-medium text-foreground shadow-xl backdrop-blur-xl sm:top-4">
          <Crosshair className="h-4 w-4 shrink-0 text-amber-500" aria-hidden="true" />
          <span className="truncate">
            {placementMode.kind === 'place-unit'
              ? isRtl
                ? 'اضغط على الخريطة لوضع الوحدة'
                : 'Click on map to deploy unit'
              : placementMode.kind === 'set-origin'
                ? isRtl
                  ? 'اضغط على الخريطة لتحديد نقطة البداية'
                  : 'Click on map to set origin'
                : isRtl
                  ? 'اضغط على الخريطة لتحديد الوجهة'
                  : 'Click on map to set destination'}
          </span>
          <button
            type="button"
            onClick={() => setPlacementMode({kind: 'idle'})}
            className="rounded-md px-2 py-0.5 text-[11px] text-muted-foreground hover:bg-accent hover:text-foreground cursor-pointer"
          >
            {isRtl ? 'إلغاء' : 'Cancel'}
          </button>
        </div>
      )}

      {/* Side / Mobile Bottom Simulator Drawer (aligned cleanly with AtlasSidePanel slot) */}
      <aside
        aria-label={isRtl ? 'المحاكي العسكري التفاعلي' : 'Interactive Military Simulator'}
        className="pointer-events-auto fixed inset-x-3 bottom-16 z-20 flex max-h-[62dvh] flex-col overflow-hidden rounded-xl border border-border/90 bg-card/96 shadow-2xl backdrop-blur-xl sm:inset-x-auto sm:bottom-20 sm:start-4 sm:top-16 sm:max-h-none sm:w-[372px]"
      >
        {/* Header */}
        <header className="flex shrink-0 items-center justify-between gap-2 border-b border-border/80 px-3.5 py-2.5">
          <div className="flex min-w-0 items-center gap-2">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-500/15 text-amber-600 dark:text-amber-400">
              <Shield className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-xs font-semibold text-foreground">
                {isRtl ? 'المحاكي العسكري التفاعلي' : 'Military Simulator'}
              </h2>
              <p className="truncate text-[10px] text-muted-foreground">
                {isRtl ? 'أنظمة حقيقية · محاكاة بصرية توضيحية' : 'Real systems · Illustrative simulation'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label={isRtl ? 'إغلاق المحاكي' : 'Close simulator'}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </header>

        {/* Playback & Audio Strip */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-1.5 border-b border-border/75 bg-muted/30 px-3 py-2">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={isPlaying ? pauseAll : playAll}
              disabled={units.length === 0}
              className={cn(
                'inline-flex h-7 items-center gap-1 rounded-md px-2.5 text-[11px] font-semibold transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed',
                isPlaying
                  ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300'
                  : 'bg-primary text-primary-foreground hover:opacity-90',
              )}
            >
              {isPlaying ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
              <span>{isPlaying ? (isRtl ? 'إيقاف' : 'Pause') : isRtl ? 'تشغيل' : 'Play'}</span>
            </button>
            <button
              type="button"
              onClick={resetAll}
              disabled={units.length === 0}
              title={isRtl ? 'إعادة ضبط المواقع' : 'Reset positions'}
              aria-label={isRtl ? 'إعادة ضبط المواقع' : 'Reset positions'}
              className="flex h-7 w-7 items-center justify-center rounded-md border border-border/80 bg-card text-muted-foreground transition-colors hover:bg-accent hover:text-foreground cursor-pointer disabled:opacity-40"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <select
              aria-label={isRtl ? 'سرعة المحاكاة' : 'Simulation speed'}
              value={simSpeedMultiplier}
              onChange={(e) => setSimSpeed(Number(e.target.value) as 1 | 10 | 60 | 300)}
              className="h-7 rounded-md border border-border/80 bg-card px-1.5 font-mono text-[10.5px] text-foreground tabular-nums cursor-pointer"
            >
              <option value={1}>1×</option>
              <option value={10}>10×</option>
              <option value={60}>60×</option>
              <option value={300}>300×</option>
            </select>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setMuted(!muted)}
              title={muted ? (isRtl ? 'تشغيل الصوت' : 'Unmute') : isRtl ? 'كتم الصوت' : 'Mute'}
              aria-label={muted ? (isRtl ? 'تشغيل الصوت' : 'Unmute') : isRtl ? 'كتم الصوت' : 'Mute'}
              className="flex h-7 w-7 items-center justify-center rounded-md border border-border/80 bg-card text-muted-foreground hover:bg-accent hover:text-foreground cursor-pointer"
            >
              {muted ? <VolumeX className="h-3.5 w-3.5 text-rose-500" /> : <Volume2 className="h-3.5 w-3.5" />}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={muted ? 0 : volume}
              onChange={(e) => {
                const v = Number(e.target.value);
                setMuted(v <= 0.001);
                setVolume(v);
              }}
              aria-label={isRtl ? 'مستوى الصوت' : 'Audio volume'}
              className="h-1 w-14 accent-amber-500 cursor-pointer"
            />
            <button
              type="button"
              onClick={() => setShowAudioSettings((p) => !p)}
              title={isRtl ? 'إدارة الأصوات الحقيقية' : 'Real audio clips'}
              aria-label={isRtl ? 'إدارة الأصوات الحقيقية' : 'Real audio clips'}
              className={cn(
                'flex h-7 w-7 items-center justify-center rounded-md border border-border/80 bg-card transition-colors cursor-pointer',
                showAudioSettings
                  ? 'border-primary/50 text-primary'
                  : 'text-muted-foreground hover:bg-accent hover:text-foreground',
              )}
            >
              <Music className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Collapsible Real Audio Clips Manager (Wikimedia + User Upload) */}
        {showAudioSettings && (
          <div className="shrink-0 space-y-2 border-b border-border/75 bg-muted/45 px-3 py-2.5 text-[10.5px]">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-foreground">
                {isRtl ? 'أصوات المحاكاة الحقيقية' : 'Real Audio Clips'}
              </span>
              <button
                type="button"
                disabled={audioLoading}
                onClick={() => void handleLoadRealSounds()}
                className="inline-flex items-center gap-1 rounded-md bg-primary/12 px-2 py-1 text-[10px] font-semibold text-primary hover:bg-primary hover:text-primary-foreground cursor-pointer disabled:opacity-50"
              >
                <Download className="h-3 w-3" aria-hidden="true" />
                <span>
                  {audioLoading
                    ? isRtl
                      ? 'جاري الجلب...'
                      : 'Loading...'
                    : isRtl
                      ? 'جلب من Wikimedia'
                      : 'Fetch Wikimedia'}
                </span>
              </button>
            </div>
            <p className="text-[9.5px] leading-snug text-muted-foreground">
              {isRtl
                ? 'يمكنك جلب تسجيلات مفتوحة من Wikimedia Commons أو رفع ملفات MP3/WAV/OGG الخاصة بك محلياً لكل فئة.'
                : 'Fetch open clips from Wikimedia Commons or attach your own local MP3/WAV/OGG files per slot.'}
            </p>
            <ul className="divide-y divide-border/50">
              {audioStatuses.map((st) => (
                <li key={st.slot} className="flex items-center justify-between gap-2 py-1">
                  <div className="min-w-0">
                    <span className="font-medium text-foreground">
                      {isRtl ? AUDIO_SLOT_LABELS[st.slot].ar : AUDIO_SLOT_LABELS[st.slot].en}
                    </span>
                    <span className="ms-1.5 text-[9.5px] text-muted-foreground">
                      {st.source === 'custom'
                        ? isRtl
                          ? `ملفك: ${st.label}`
                          : `Custom: ${st.label}`
                        : st.source === 'wikimedia'
                          ? 'Wikimedia'
                          : isRtl
                            ? 'توليد تلقائي'
                            : 'Synth'}
                    </span>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <label className="inline-flex items-center gap-1 rounded border border-border/80 bg-card px-1.5 py-0.5 text-[9.5px] font-medium text-foreground hover:bg-accent cursor-pointer">
                      <Upload className="h-2.5 w-2.5" aria-hidden="true" />
                      <span>{isRtl ? 'رفع' : 'Upload'}</span>
                      <input
                        type="file"
                        accept="audio/*"
                        className="sr-only"
                        onChange={(e) =>
                          void handleUploadCustomSound(st.slot, e.target.files?.[0] ?? null)
                        }
                      />
                    </label>
                    {st.source !== 'synth' && (
                      <button
                        type="button"
                        onClick={() => {
                          simulatorAudio.clearSlotAudio(st.slot);
                          setAudioStatuses(simulatorAudio.getSlotStatuses());
                        }}
                        title={isRtl ? 'استعادة الافتراضي' : 'Reset'}
                        className="text-muted-foreground hover:text-rose-500 cursor-pointer"
                      >
                        <X className="h-3 w-3" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="flex shrink-0 items-center gap-1 border-b border-border/75 px-3 py-1.5">
          {(
            [
              {id: 'library', label: isRtl ? 'المكتبة' : 'Library', count: allSystems.length},
              {id: 'control', label: isRtl ? 'التحكم' : 'Units', count: units.length},
              {id: 'log', label: isRtl ? 'السجل' : 'Log', count: events.length},
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={cn(
                'flex flex-1 items-center justify-center gap-1.5 rounded-lg py-1.5 text-[11px] font-medium transition-colors cursor-pointer',
                activeTab === t.id
                  ? 'bg-accent text-foreground shadow-xs'
                  : 'text-muted-foreground hover:bg-accent/50 hover:text-foreground',
              )}
            >
              <span>{t.label}</span>
              <span dir="ltr" className="font-mono text-[10px] opacity-75 tabular-nums">
                {t.count}
              </span>
            </button>
          ))}
        </div>

        {/* Scrollable Tab Body */}
        <div className="flex-1 overflow-y-auto p-3">
          {/* --------------------- TAB 1: REAL SYSTEMS LIBRARY --------------------- */}
          {activeTab === 'library' && (
            <div className="space-y-3">
              {/* Search & Add Custom */}
              <div className="flex items-center gap-1.5">
                <div className="relative flex-1">
                  <Search
                    className="pointer-events-none absolute start-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder={isRtl ? 'ابحث عن نظام أو دولة...' : 'Search system or origin...'}
                    className="h-8 w-full rounded-lg border border-border/85 bg-background/70 ps-8 pe-2.5 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setShowCustomForm((p) => !p)}
                  title={isRtl ? 'إضافة وحدة مخصصة' : 'Add custom unit'}
                  className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg border border-border/85 bg-background/70 px-2.5 text-[11px] font-medium text-foreground transition-colors hover:bg-accent cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">{isRtl ? 'مخصص' : 'Custom'}</span>
                </button>
              </div>

              {/* Inline Add Custom System Form */}
              {showCustomForm && (
                <form
                  onSubmit={handleSubmitCustom}
                  className="space-y-2 rounded-xl border border-border bg-muted/40 p-2.5 text-xs"
                >
                  <p className="text-[11px] font-semibold text-foreground">
                    {isRtl ? 'إضافة وحدة تجريبية مخصصة' : 'Add Custom Simulation Unit'}
                  </p>
                  <input
                    type="text"
                    required
                    value={customName}
                    onChange={(e) => setCustomName(e.target.value)}
                    placeholder={isRtl ? 'اسم الوحدة' : 'Unit name'}
                    className="h-8 w-full rounded-md border border-border bg-card px-2 text-xs text-foreground"
                  />
                  <div className="grid grid-cols-2 gap-1.5">
                    <select
                      value={customCat}
                      onChange={(e) => setCustomCat(e.target.value as MilitaryCategory)}
                      className="h-8 rounded-md border border-border bg-card px-1.5 text-[11px] text-foreground"
                    >
                      {(Object.keys(CATEGORY_META) as MilitaryCategory[]).map((cat) => (
                        <option key={cat} value={cat}>
                          {isRtl ? CATEGORY_META[cat].shortAr : CATEGORY_META[cat].shortEn}
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      min={20}
                      value={customSpeed}
                      onChange={(e) => setCustomSpeed(e.target.value)}
                      placeholder={isRtl ? 'السرعة كم/س' : 'Speed km/h'}
                      className="h-8 rounded-md border border-border bg-card px-2 font-mono text-[11px] text-foreground"
                    />
                    <input
                      type="number"
                      min={10}
                      value={customRange}
                      onChange={(e) => setCustomRange(e.target.value)}
                      placeholder={isRtl ? 'المدى كم' : 'Range km'}
                      className="h-8 rounded-md border border-border bg-card px-2 font-mono text-[11px] text-foreground"
                    />
                    <input
                      type="number"
                      min={0}
                      step="0.1"
                      value={customCost}
                      onChange={(e) => setCustomCost(e.target.value)}
                      placeholder={isRtl ? 'تكلفة م$ (اختياري)' : 'Cost $M (opt.)'}
                      className="h-8 rounded-md border border-border bg-card px-2 font-mono text-[11px] text-foreground"
                    />
                  </div>
                  <input
                    type="text"
                    value={customDesc}
                    onChange={(e) => setCustomDesc(e.target.value)}
                    placeholder={isRtl ? 'وصف مختصر' : 'Short description'}
                    className="h-8 w-full rounded-md border border-border bg-card px-2 text-xs text-foreground"
                  />
                  <div className="flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground">
                    <label className="flex items-center gap-1.5">
                      <input
                        type="checkbox"
                        checked={customFuel}
                        onChange={(e) => {
                          setCustomFuel(e.target.checked);
                          if (e.target.checked) setCustomBattery(false);
                        }}
                      />
                      <span>{isRtl ? 'وقود' : 'Fuel'}</span>
                    </label>
                    <label className="flex items-center gap-1.5">
                      <input
                        type="checkbox"
                        checked={customBattery}
                        onChange={(e) => {
                          setCustomBattery(e.target.checked);
                          if (e.target.checked) setCustomFuel(false);
                        }}
                      />
                      <span>{isRtl ? 'بطارية (درون)' : 'Battery (drone)'}</span>
                    </label>
                  </div>
                  {customCat === 'drone' && (
                    <input
                      type="number"
                      min={1}
                      value={customRcRange}
                      onChange={(e) => setCustomRcRange(e.target.value)}
                      placeholder={isRtl ? 'مدى التحكم عن بعد كم (اختياري)' : 'RC link range km (opt.)'}
                      className="h-8 w-full rounded-md border border-border bg-card px-2 font-mono text-[11px] text-foreground"
                    />
                  )}
                  <div className="flex justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => setShowCustomForm(false)}
                      className="rounded-md px-2.5 py-1 text-[11px] text-muted-foreground hover:bg-accent cursor-pointer"
                    >
                      {isRtl ? 'إلغاء' : 'Cancel'}
                    </button>
                    <button
                      type="submit"
                      className="rounded-md bg-primary px-3 py-1 text-[11px] font-semibold text-primary-foreground cursor-pointer"
                    >
                      {isRtl ? 'حفظ' : 'Save'}
                    </button>
                  </div>
                </form>
              )}

              {/* Category Filter Strip */}
              <div className="no-scrollbar flex items-center gap-1 overflow-x-auto pb-0.5">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoryFilter(cat)}
                    className={cn(
                      'shrink-0 rounded-md px-2 py-1 text-[10.5px] font-medium whitespace-nowrap transition-colors cursor-pointer',
                      categoryFilter === cat
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-muted/55 text-muted-foreground hover:bg-accent hover:text-foreground',
                    )}
                  >
                    {cat === 'all'
                      ? isRtl
                        ? 'الكل'
                        : 'All'
                      : isRtl
                        ? CATEGORY_META[cat].shortAr
                        : CATEGORY_META[cat].shortEn}
                  </button>
                ))}
              </div>

              <p className="text-[10px] leading-snug text-muted-foreground">
                {isRtl
                  ? 'اسحب أي بطاقة مباشرة إلى الخريطة، أو اضغط زر «وضع» لتحديد موقعها.'
                  : 'Drag any card straight onto the map, or click “Place” to position it.'}
              </p>

              {/* System Cards (real Wikimedia photo shown in Library ONLY) */}
              <ul className="space-y-2">
                {filteredSystems.map((sys) => {
                  return (
                    <li
                      key={sys.id}
                      draggable
                      onDragStart={(e) => {
                        e.dataTransfer.setData('application/x-saqr-sim-system', sys.id);
                        e.dataTransfer.effectAllowed = 'copy';
                      }}
                      className="group rounded-xl border border-border/80 bg-background/60 p-2.5 transition-colors hover:border-primary/45 hover:bg-accent/35 cursor-grab active:cursor-grabbing"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex min-w-0 items-start gap-2.5">
                          <WeaponLibraryThumb system={sys} />
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-foreground">
                              {isRtl ? sys.commonNameAr : sys.commonName}
                            </p>
                            <p className="truncate text-[10px] text-muted-foreground">
                              {isRtl ? sys.manufacturerCountryAr : sys.manufacturerCountry}
                              {sys.serviceEntryYear ? ` · ${sys.serviceEntryYear}` : ''}
                              {sys.isCustom ? (isRtl ? ' · مخصص' : ' · Custom') : ''}
                            </p>
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-0.5">
                          <button
                            type="button"
                            onClick={() => setDetailSystemId(sys.id)}
                            title={isRtl ? 'المواصفات والمصادر' : 'Specs & sources'}
                            aria-label={isRtl ? 'المواصفات والمصادر' : 'Specs & sources'}
                            className="flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground hover:bg-card hover:text-primary cursor-pointer"
                          >
                            <Info className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                          {sys.isCustom && (
                            <button
                              type="button"
                              onClick={() => deleteCustomSystem(sys.id)}
                              title={isRtl ? 'حذف' : 'Delete'}
                              aria-label={isRtl ? 'حذف' : 'Delete'}
                              className="flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground hover:bg-card hover:text-rose-500 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      </div>

                      <p className="mt-1.5 line-clamp-2 text-[10.5px] leading-snug text-muted-foreground">
                        {isRtl ? sys.shortDescAr : sys.shortDescEn}
                      </p>

                      <div className="mt-2 flex items-center justify-between gap-2 border-t border-border/55 pt-2">
                        <div className="flex flex-wrap items-center gap-x-2 text-[10px] text-muted-foreground tabular-nums">
                          <span dir="ltr" className="font-mono">
                            {formatNumber(sys.speedKmh)} km/h
                          </span>
                          <span aria-hidden="true">·</span>
                          <span dir="ltr" className="font-mono">
                            {formatNumber(sys.simulationRangeKm)} km
                          </span>
                          <span className="hidden sm:inline opacity-75">
                            ({isRtl ? RANGE_TYPE_LABELS[sys.rangeType].ar : RANGE_TYPE_LABELS[sys.rangeType].en})
                          </span>
                        </div>
                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setPlacementMode({kind: 'place-unit', systemId: sys.id})}
                            className="rounded-md bg-primary/12 px-2 py-1 text-[10.5px] font-semibold text-primary transition-colors hover:bg-primary hover:text-primary-foreground cursor-pointer"
                          >
                            {isRtl ? 'وضع' : 'Place'}
                          </button>
                          <button
                            type="button"
                            onClick={() => deployUnit(sys.id, [mapCenter.lon, mapCenter.lat])}
                            title={isRtl ? 'إسقاط في منتصف الخريطة' : 'Drop at map center'}
                            aria-label={isRtl ? 'إسقاط في منتصف الخريطة' : 'Drop at map center'}
                            className="flex h-6 w-6 items-center justify-center rounded-md border border-border/80 bg-card text-muted-foreground hover:text-foreground cursor-pointer"
                          >
                            <MapPin className="h-3 w-3" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {/* -------------------- TAB 2: CONTROL DASHBOARD -------------------- */}
          {activeTab === 'control' && (
            <div className="space-y-3">
              {/* Compact Dashboard Summary */}
              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-xl border border-border/80 bg-background/55 p-2">
                  <p className="text-[10px] text-muted-foreground">
                    {isRtl ? 'المسافة المقطوعة' : 'Distance traveled'}
                  </p>
                  <p dir="ltr" className="font-mono text-xs font-semibold text-foreground tabular-nums">
                    {formatNumber(Math.round(totalDistanceTraveled))} km
                  </p>
                </div>
                <div className="rounded-xl border border-border/80 bg-background/55 p-2">
                  <p className="text-[10px] text-muted-foreground">
                    {isRtl ? 'الزمن الافتراضي' : 'Elapsed sim time'}
                  </p>
                  <p className="font-mono text-xs font-semibold text-foreground tabular-nums">
                    {formatSimDuration(maxElapsedSeconds, isRtl)}
                  </p>
                </div>
                <div className="col-span-2 rounded-xl border border-border/80 bg-background/55 p-2">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[10px] text-muted-foreground">
                      {isRtl ? 'إجمالي التكلفة المعلنة' : 'Total disclosed unit cost'}
                    </p>
                    <p dir="ltr" className="font-mono text-xs font-semibold text-foreground tabular-nums">
                      {costSummary.disclosedCount > 0
                        ? `~$${formatNumber(Math.round(costSummary.totalMillionUsd * 10) / 10)}M`
                        : isRtl
                          ? 'غير متاح'
                          : 'N/A'}
                    </p>
                  </div>
                  {costSummary.undisclosedCount > 0 && (
                    <p className="mt-0.5 text-[9.5px] text-muted-foreground">
                      {isRtl
                        ? `${costSummary.undisclosedCount} وحدة بدون سعر رسمي مفصح عنه`
                        : `${costSummary.undisclosedCount} unit(s) lack uniform public pricing`}
                    </p>
                  )}
                </div>
              </div>

              {/* Layer Display Toggles */}
              <div className="flex items-center justify-between gap-2 text-[10.5px]">
                <label className="flex items-center gap-1.5 text-muted-foreground cursor-pointer">
                  <input type="checkbox" checked={showRangeRings} onChange={toggleRangeRings} />
                  <span>{isRtl ? 'نطاقات المدى' : 'Range rings'}</span>
                </label>
                <label className="flex items-center gap-1.5 text-muted-foreground cursor-pointer">
                  <input type="checkbox" checked={showTrails} onChange={toggleTrails} />
                  <span>{isRtl ? 'المسارات' : 'Trails'}</span>
                </label>
                {units.length > 0 && (
                  <button
                    type="button"
                    onClick={clearAllUnits}
                    className="text-[10.5px] font-medium text-rose-600 hover:underline dark:text-rose-400 cursor-pointer"
                  >
                    {isRtl ? 'مسح الكل' : 'Clear all'}
                  </button>
                )}
              </div>

              {/* Active Units List */}
              {units.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border/80 px-4 py-6 text-center">
                  <p className="text-xs font-medium text-foreground">
                    {isRtl ? 'لا توجد وحدات على الخريطة بعد' : 'No units deployed yet'}
                  </p>
                  <p className="mt-1 text-[10.5px] text-muted-foreground">
                    {isRtl
                      ? 'انتقل إلى المكتبة لسحب وحدة أو وضعها على الخريطة.'
                      : 'Open the Library tab to drag or place a system on the map.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveTab('library')}
                    className="mt-3 rounded-lg bg-primary px-3 py-1.5 text-[11px] font-semibold text-primary-foreground cursor-pointer"
                  >
                    {isRtl ? 'فتح المكتبة' : 'Open Library'}
                  </button>
                </div>
              ) : (
                <ul className="space-y-2">
                  {units.map((unit) => {
                    const sys = getMilitarySystemById(unit.systemId, customSystems);
                    const statusInfo = STATUS_META[unit.status];
                    const selected = unit.id === selectedUnitId;
                    return (
                      <li
                        key={unit.id}
                        onClick={() => selectUnit(unit.id)}
                        className={cn(
                          'space-y-2 rounded-xl border p-2.5 transition-colors cursor-pointer',
                          selected
                            ? 'border-primary/60 bg-primary/5'
                            : 'border-border/80 bg-background/55 hover:border-border',
                        )}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-2">
                            <span style={{color: CATEGORY_META[unit.category].color}}>
                              <CategoryIcon category={unit.category} className="h-4 w-4 shrink-0" />
                            </span>
                            <div className="min-w-0">
                              <p className="truncate text-xs font-semibold text-foreground">
                                {unit.callsign}
                                <span className="ms-1.5 text-[10.5px] font-normal text-muted-foreground">
                                  {sys ? (isRtl ? sys.commonNameAr : sys.commonName) : unit.systemId}
                                </span>
                              </p>
                              <p className={cn('text-[10px] font-medium', statusInfo.cls)}>
                                {isRtl ? statusInfo.ar : statusInfo.en}
                                {unit.destination ? (
                                  <span className="ms-1.5 font-mono text-muted-foreground tabular-nums">
                                    · {Math.round(unit.distanceKm)} km ({formatSimDuration(unit.estimatedMinutes * 60, isRtl)})
                                  </span>
                                ) : null}
                              </p>
                            </div>
                          </div>
                          <div className="flex shrink-0 items-center gap-0.5">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                requestFlyTo(unit.position[0], unit.position[1], 6);
                              }}
                              title={isRtl ? 'تركيز على الوحدة' : 'Focus unit'}
                              aria-label={isRtl ? 'تركيز على الوحدة' : 'Focus unit'}
                              className="flex h-6 w-6 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground cursor-pointer"
                            >
                              <LocateFixed className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                removeUnit(unit.id);
                              }}
                              title={isRtl ? 'إزالة' : 'Remove'}
                              aria-label={isRtl ? 'إزالة' : 'Remove'}
                              className="flex h-6 w-6 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-rose-500 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </div>

                        {/* Out-of-range Warning */}
                        {unit.destination && !unit.inRange && (
                          <div className="flex items-center gap-1.5 rounded-md bg-rose-500/10 px-2 py-1 text-[10px] text-rose-700 dark:text-rose-300">
                            <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden="true" />
                            <span>
                              {isRtl
                                ? `تتجاوز الوجهة المدى المعلن (${Math.round(unit.rangeKm)} كم)`
                                : `Target exceeds published range (${Math.round(unit.rangeKm)} km)`}
                            </span>
                          </div>
                        )}

                        {/* Variant Range Switcher */}
                        {sys && sys.variants.some((v) => v.rangeKm !== null) && (
                          <select
                            value={unit.rangeKm}
                            onClick={(e) => e.stopPropagation()}
                            onChange={(e) => setUnitVariantRange(unit.id, Number(e.target.value))}
                            aria-label={isRtl ? 'اختر نسخة المدى' : 'Select variant range'}
                            className="h-7 w-full rounded-md border border-border/80 bg-card px-2 text-[10.5px] text-foreground"
                          >
                            {sys.variants
                              .filter((v): v is typeof v & {rangeKm: number} => v.rangeKm !== null)
                              .map((v) => (
                                <option key={v.name} value={v.rangeKm}>
                                  {v.name} — {formatNumber(v.rangeKm)} km
                                </option>
                              ))}
                          </select>
                        )}

                        {/* Aircraft Fuel OR Drone Battery Gauge */}
                        {(sys?.usesFuel || sys?.usesBattery) && (
                          <div className="space-y-0.5">
                            <div className="flex items-center justify-between text-[10px] text-muted-foreground">
                              <span className="inline-flex items-center gap-1">
                                {sys.usesBattery ? (
                                  <BatteryCharging className="h-3 w-3 text-cyan-500" aria-hidden="true" />
                                ) : (
                                  <Fuel className="h-3 w-3" aria-hidden="true" />
                                )}
                                {sys.usesBattery
                                  ? isRtl
                                    ? 'البطارية الافتراضية'
                                    : 'Virtual battery'
                                  : isRtl
                                    ? 'الوقود الافتراضي'
                                    : 'Virtual fuel'}
                              </span>
                              <span dir="ltr" className="font-mono tabular-nums">
                                {Math.round(unit.fuelPct)}%
                              </span>
                            </div>
                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                              <div
                                className={cn(
                                  'h-full rounded-full transition-all',
                                  unit.fuelPct > 35
                                    ? sys.usesBattery
                                      ? 'bg-cyan-500'
                                      : 'bg-emerald-500'
                                    : unit.fuelPct > 20
                                      ? 'bg-amber-500'
                                      : 'bg-rose-500',
                                )}
                                style={{width: `${Math.max(0, Math.min(100, unit.fuelPct))}%`}}
                              />
                            </div>
                          </div>
                        )}

                        {/* Drone Remote-Control Link Status & Manual Steering Pad */}
                        {unit.category === 'drone' && (
                          <div className="space-y-1.5 rounded-lg border border-cyan-500/25 bg-cyan-500/5 px-2 py-1.5">
                            <div className="flex items-center justify-between text-[10px]">
                              <span
                                className={cn(
                                  'inline-flex items-center gap-1 font-medium',
                                  unit.linkActive === false
                                    ? 'text-rose-600 dark:text-rose-400'
                                    : 'text-cyan-700 dark:text-cyan-300',
                                )}
                              >
                                {unit.linkActive === false ? (
                                  <WifiOff className="h-3 w-3" aria-hidden="true" />
                                ) : (
                                  <Signal className="h-3 w-3" aria-hidden="true" />
                                )}
                                {unit.linkActive === false
                                  ? isRtl
                                    ? 'انقطعت إشارة التحكم'
                                    : 'Signal lost'
                                  : isRtl
                                    ? 'متصل بالتحكم عن بعد'
                                    : 'RC link active'}
                              </span>
                              {unit.controlLinkRangeKm && (
                                <span dir="ltr" className="font-mono text-[9.5px] text-muted-foreground">
                                  ≤ {Math.round(unit.controlLinkRangeKm)} km
                                </span>
                              )}
                            </div>
                            <div className="flex items-center justify-between gap-1">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  const step = sys?.usesBattery ? 2 : 12;
                                  rcSteerUnit(unit.id, -30, step);
                                }}
                                title={isRtl ? 'انعطاف يسار 30°' : 'Turn left 30°'}
                                className="flex flex-1 items-center justify-center gap-1 rounded border border-border/80 bg-card py-1 text-[10px] font-medium text-foreground hover:bg-accent cursor-pointer"
                              >
                                <CornerUpLeft className="h-3 w-3" aria-hidden="true" />
                                <span>{isRtl ? 'يسار' : 'Left'}</span>
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  const step = sys?.usesBattery ? 2 : 12;
                                  rcSteerUnit(unit.id, 0, step);
                                }}
                                title={isRtl ? 'تقدم للأمام' : 'Move forward'}
                                className="flex flex-1 items-center justify-center gap-1 rounded border border-border/80 bg-card py-1 text-[10px] font-medium text-foreground hover:bg-accent cursor-pointer"
                              >
                                <ArrowUp className="h-3 w-3" aria-hidden="true" />
                                <span>{isRtl ? 'أمام' : 'Fwd'}</span>
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  const step = sys?.usesBattery ? 2 : 12;
                                  rcSteerUnit(unit.id, 30, step);
                                }}
                                title={isRtl ? 'انعطاف يمين 30°' : 'Turn right 30°'}
                                className="flex flex-1 items-center justify-center gap-1 rounded border border-border/80 bg-card py-1 text-[10px] font-medium text-foreground hover:bg-accent cursor-pointer"
                              >
                                <CornerUpRight className="h-3 w-3" aria-hidden="true" />
                                <span>{isRtl ? 'يمين' : 'Right'}</span>
                              </button>
                            </div>
                          </div>
                        )}

                        {/* Unit Action Buttons */}
                        <div className="flex flex-wrap items-center gap-1 pt-0.5">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setPlacementMode({kind: 'set-origin', unitId: unit.id});
                            }}
                            className="rounded-md border border-border/80 bg-card px-2 py-1 text-[10px] font-medium text-foreground hover:bg-accent cursor-pointer"
                          >
                            {isRtl ? 'البداية' : 'Origin'}
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setPlacementMode({kind: 'set-destination', unitId: unit.id});
                            }}
                            className="rounded-md border border-border/80 bg-card px-2 py-1 text-[10px] font-medium text-foreground hover:bg-accent cursor-pointer"
                          >
                            {isRtl ? 'الوجهة' : 'Target'}
                          </button>
                          <button
                            type="button"
                            disabled={!unit.destination}
                            onClick={(e) => {
                              e.stopPropagation();
                              if (unit.status === 'moving' || unit.status === 'returning') {
                                pauseUnit(unit.id);
                              } else {
                                launchUnit(unit.id);
                              }
                            }}
                            className="inline-flex items-center gap-1 rounded-md bg-primary/12 px-2 py-1 text-[10px] font-semibold text-primary hover:bg-primary hover:text-primary-foreground cursor-pointer disabled:opacity-40"
                          >
                            {unit.status === 'moving' || unit.status === 'returning' ? (
                              <>
                                <Pause className="h-2.5 w-2.5" />
                                {isRtl ? 'إيقاف' : 'Hold'}
                              </>
                            ) : (
                              <>
                                <Play className="h-2.5 w-2.5" />
                                {isRtl ? 'انطلاق' : 'Launch'}
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            disabled={!unit.destination || unit.status === 'idle'}
                            onClick={(e) => {
                              e.stopPropagation();
                              returnUnit(unit.id);
                            }}
                            title={isRtl ? 'عودة إلى نقطة البداية' : 'Return to origin'}
                            className="inline-flex items-center gap-1 rounded-md border border-border/80 bg-card px-2 py-1 text-[10px] font-medium text-foreground hover:bg-accent cursor-pointer disabled:opacity-40"
                          >
                            <Undo2 className="h-2.5 w-2.5" />
                            {isRtl ? 'عودة' : 'RTB'}
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              resetUnit(unit.id);
                            }}
                            title={isRtl ? 'إعادة ضبط الوحدة' : 'Reset unit'}
                            aria-label={isRtl ? 'إعادة ضبط الوحدة' : 'Reset unit'}
                            className="flex h-6 w-6 items-center justify-center rounded-md border border-border/80 bg-card text-muted-foreground hover:bg-accent hover:text-foreground cursor-pointer"
                          >
                            <RotateCcw className="h-2.5 w-2.5" />
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          )}

          {/* ------------------------ TAB 3: EVENT LOG ------------------------ */}
          {activeTab === 'log' && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-[10.5px] text-muted-foreground">
                <span>
                  {isRtl ? 'سجل أحداث المحاكاة' : 'Simulation event log'}
                </span>
                {events.length > 0 && (
                  <button
                    type="button"
                    onClick={clearLog}
                    className="font-medium text-primary hover:underline cursor-pointer"
                  >
                    {isRtl ? 'مسح السجل' : 'Clear'}
                  </button>
                )}
              </div>
              {events.length === 0 ? (
                <p className="py-6 text-center text-xs text-muted-foreground">
                  {isRtl ? 'لا توجد أحداث مسجلة بعد.' : 'No simulation events recorded yet.'}
                </p>
              ) : (
                <ul className="divide-y divide-border/70">
                  {events.map((ev) => (
                    <li key={ev.id} className="space-y-0.5 py-2 text-[11px]">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[10px] font-semibold text-foreground">
                          {ev.callsign}
                        </span>
                        <span dir="ltr" className="font-mono text-[9.5px] text-muted-foreground tabular-nums">
                          {new Date(ev.timestampMs).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                            second: '2-digit',
                          })}
                        </span>
                      </div>
                      <p className="text-[10.5px] leading-snug text-muted-foreground">
                        {isRtl ? ev.messageAr : ev.messageEn}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      </aside>

      {/* Real-System Specifications & Sources Modal */}
      <WeaponSystemDetailModal
        system={detailSystem}
        language={language}
        onClose={() => setDetailSystemId(null)}
        onPlace={(sysId) => setPlacementMode({kind: 'place-unit', systemId: sysId})}
      />
    </>
  );
}
