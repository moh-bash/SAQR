import {create} from 'zustand';
import {
  getMilitarySystemById,
  REAL_MILITARY_SYSTEMS,
  type MilitaryCategory,
  type MilitarySystemSpec,
} from '@/data/military-systems';
import {simulatorAudio} from '@/lib/military/simulator-audio';
import distance from '@turf/distance';
import {
  computeRouteMetrics,
  moveUnitByBearing,
  tickSimulationUnit,
  type SimEventEntry,
  type SimUnit,
  type SimVisualEffect,
} from '@/lib/military/simulator-engine';

const CUSTOM_SYSTEMS_STORAGE_KEY = 'saqr:military-custom-systems:v1';

export type SimPlacementMode =
  | {kind: 'idle'}
  | {kind: 'place-unit'; systemId: string}
  | {kind: 'set-origin'; unitId: string}
  | {kind: 'set-destination'; unitId: string};

function loadCustomSystems(): MilitarySystemSpec[] {
  try {
    if (typeof localStorage === 'undefined') return [];
    const raw = localStorage.getItem(CUSTOM_SYSTEMS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as MilitarySystemSpec[]) : [];
  } catch {
    return [];
  }
}

function saveCustomSystems(systems: MilitarySystemSpec[]): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(CUSTOM_SYSTEMS_STORAGE_KEY, JSON.stringify(systems));
  } catch {
    // Ignore storage errors
  }
}

let idCounter = 1;
function nextId(prefix: string): string {
  idCounter += 1;
  return `${prefix}-${Date.now().toString(36)}-${idCounter}`;
}

function pushEvent(
  events: SimEventEntry[],
  unit: Pick<SimUnit, 'id' | 'callsign'>,
  type: SimEventEntry['type'],
  messageAr: string,
  messageEn: string,
): SimEventEntry[] {
  const entry: SimEventEntry = {
    id: nextId('evt'),
    timestampMs: Date.now(),
    unitId: unit.id,
    callsign: unit.callsign,
    type,
    messageAr,
    messageEn,
  };
  return [entry, ...events].slice(0, 120);
}

interface MilitarySimState {
  open: boolean;
  activeTab: 'library' | 'control' | 'log';
  isPlaying: boolean;
  simSpeedMultiplier: 1 | 10 | 60 | 300;
  units: SimUnit[];
  effects: SimVisualEffect[];
  events: SimEventEntry[];
  customSystems: MilitarySystemSpec[];
  selectedUnitId: string | null;
  detailSystemId: string | null;
  placementMode: SimPlacementMode;
  muted: boolean;
  volume: number;
  showRangeRings: boolean;
  showTrails: boolean;

  setOpen: (open: boolean) => void;
  toggleOpen: () => void;
  setActiveTab: (tab: 'library' | 'control' | 'log') => void;
  setSimSpeed: (speed: 1 | 10 | 60 | 300) => void;
  setMuted: (muted: boolean) => void;
  setVolume: (volume: number) => void;
  toggleRangeRings: () => void;
  toggleTrails: () => void;
  setDetailSystemId: (id: string | null) => void;
  setPlacementMode: (mode: SimPlacementMode) => void;
  selectUnit: (unitId: string | null) => void;

  deployUnit: (systemId: string, origin: [number, number]) => string | null;
  setUnitOrigin: (unitId: string, origin: [number, number]) => void;
  setUnitDestination: (unitId: string, destination: [number, number]) => void;
  setUnitVariantRange: (unitId: string, rangeKm: number) => void;
  launchUnit: (unitId: string) => void;
  pauseUnit: (unitId: string) => void;
  returnUnit: (unitId: string) => void;
  rcSteerUnit: (unitId: string, deltaHeadingDeg: number, stepKm: number) => void;
  resetUnit: (unitId: string) => void;
  removeUnit: (unitId: string) => void;

  playAll: () => void;
  pauseAll: () => void;
  resetAll: () => void;
  clearAllUnits: () => void;
  clearLog: () => void;

  stepSimulation: (deltaRealSeconds: number, nowMs?: number) => void;

  addCustomSystem: (input: {
    name: string;
    category: MilitaryCategory;
    speedKmh: number;
    rangeKm: number;
    usesFuel: boolean;
    usesBattery?: boolean;
    controlLinkRangeKm?: number;
    description: string;
    unitCostMillionUsd: number | null;
  }) => void;
  deleteCustomSystem: (id: string) => void;
}

export const useMilitarySimStore = create<MilitarySimState>((set, get) => ({
  open: false,
  activeTab: 'library',
  isPlaying: false,
  simSpeedMultiplier: 60,
  units: [],
  effects: [],
  events: [],
  customSystems: loadCustomSystems(),
  selectedUnitId: null,
  detailSystemId: null,
  placementMode: {kind: 'idle'},
  muted: false,
  volume: 0.45,
  showRangeRings: true,
  showTrails: true,

  setOpen: (open) => set({open, placementMode: open ? get().placementMode : {kind: 'idle'}}),
  toggleOpen: () => {
    const next = !get().open;
    set({open: next, placementMode: next ? get().placementMode : {kind: 'idle'}});
  },
  setActiveTab: (activeTab) => set({activeTab}),
  setSimSpeed: (simSpeedMultiplier) => set({simSpeedMultiplier}),
  setMuted: (muted) => {
    simulatorAudio.setMuted(muted);
    set({muted});
  },
  setVolume: (volume) => {
    const clamped = Math.max(0, Math.min(1, volume));
    simulatorAudio.setVolume(clamped);
    set({volume: clamped});
  },
  toggleRangeRings: () => set((s) => ({showRangeRings: !s.showRangeRings})),
  toggleTrails: () => set((s) => ({showTrails: !s.showTrails})),
  setDetailSystemId: (detailSystemId) => set({detailSystemId}),
  setPlacementMode: (placementMode) => set({placementMode}),
  selectUnit: (selectedUnitId) => set({selectedUnitId}),

  deployUnit: (systemId, origin) => {
    simulatorAudio.unlock();
    const state = get();
    const system = getMilitarySystemById(systemId, state.customSystems);
    if (!system) return null;

    const existingCount = state.units.filter((u) => u.systemId === systemId).length;
    const callsign = `${system.commonName.split(' ')[0].toUpperCase()}-${existingCount + 1}`;
    const unit: SimUnit = {
      id: nextId('unit'),
      systemId: system.id,
      callsign,
      category: system.category,
      origin,
      destination: null,
      position: origin,
      headingDeg: 0,
      status: 'idle',
      progress: 0,
      distanceKm: 0,
      distanceTraveledKm: 0,
      estimatedMinutes: 0,
      elapsedSimSeconds: 0,
      fuelPct: 100,
      inRange: true,
      rangeKm: system.simulationRangeKm,
      controlLinkRangeKm: system.controlLinkRangeKm,
      linkActive: true,
      trail: [origin],
    };

    const events = pushEvent(
      state.events,
      unit,
      'deployed',
      `تم نشر ${system.commonNameAr} (${callsign}) على الخريطة.`,
      `Deployed ${system.commonName} (${callsign}) onto map.`,
    );

    set({
      units: [...state.units, unit],
      selectedUnitId: unit.id,
      events,
      placementMode: {kind: 'set-destination', unitId: unit.id},
      activeTab: 'control',
    });
    return unit.id;
  },

  setUnitOrigin: (unitId, origin) => {
    const state = get();
    const units = state.units.map((u) => {
      if (u.id !== unitId) return u;
      const sys = getMilitarySystemById(u.systemId, state.customSystems);
      if (!sys) return u;
      const metrics = u.destination
        ? computeRouteMetrics(origin, u.destination, sys.speedKmh, u.rangeKm)
        : null;
      return {
        ...u,
        origin,
        position: origin,
        headingDeg: metrics?.bearingDeg ?? u.headingDeg,
        distanceKm: metrics?.distanceKm ?? 0,
        estimatedMinutes: metrics?.estimatedMinutes ?? 0,
        inRange: metrics?.inRange ?? true,
        progress: 0,
        distanceTraveledKm: 0,
        elapsedSimSeconds: 0,
        fuelPct: 100,
        status: 'idle' as const,
        trail: [origin],
      };
    });
    set({units, placementMode: {kind: 'idle'}});
  },

  setUnitDestination: (unitId, destination) => {
    const state = get();
    let targetUnit: SimUnit | null = null;
    let outOfRange = false;
    const units = state.units.map((u) => {
      if (u.id !== unitId) return u;
      const sys = getMilitarySystemById(u.systemId, state.customSystems);
      if (!sys) return u;
      const metrics = computeRouteMetrics(u.origin, destination, sys.speedKmh, u.rangeKm);
      outOfRange = !metrics.inRange;
      const updated: SimUnit = {
        ...u,
        destination,
        position: u.origin,
        headingDeg: metrics.bearingDeg,
        distanceKm: metrics.distanceKm,
        estimatedMinutes: metrics.estimatedMinutes,
        inRange: metrics.inRange,
        progress: 0,
        distanceTraveledKm: 0,
        elapsedSimSeconds: 0,
        fuelPct: 100,
        status: metrics.inRange ? 'idle' : 'out-of-range',
        trail: [u.origin],
      };
      targetUnit = updated;
      return updated;
    });

    let events = state.events;
    if (targetUnit && outOfRange) {
      const tu: SimUnit = targetUnit;
      events = pushEvent(
        events,
        tu,
        'out-of-range',
        `الوجهة خارج المدى المعلن (${Math.round(tu.distanceKm)} كم > ${Math.round(tu.rangeKm)} كم).`,
        `Target exceeds published range (${Math.round(tu.distanceKm)} km > ${Math.round(tu.rangeKm)} km).`,
      );
    }

    set({units, events, placementMode: {kind: 'idle'}});
  },

  setUnitVariantRange: (unitId, rangeKm) => {
    const state = get();
    const safeRange = Math.max(1, rangeKm);
    const units = state.units.map((u) => {
      if (u.id !== unitId) return u;
      const sys = getMilitarySystemById(u.systemId, state.customSystems);
      if (!sys) return u;
      const inRange = u.destination ? u.distanceKm <= safeRange : true;
      return {
        ...u,
        rangeKm: safeRange,
        inRange,
        status:
          u.status === 'out-of-range' && inRange
            ? ('idle' as const)
            : !inRange && u.status === 'idle'
              ? ('out-of-range' as const)
              : u.status,
      };
    });
    set({units});
  },

  launchUnit: (unitId) => {
    simulatorAudio.unlock();
    const state = get();
    const target = state.units.find((u) => u.id === unitId);
    if (!target || !target.destination) return;
    if (!target.inRange && target.status === 'out-of-range') {
      simulatorAudio.playAlert();
    } else {
      simulatorAudio.playLaunch(target.category);
    }

    const units = state.units.map((u) => {
      if (u.id !== unitId) return u;
      if (u.status === 'arrived' || u.status === 'returned' || u.status === 'landed-no-fuel') {
        return {
          ...u,
          position: u.origin,
          progress: 0,
          distanceTraveledKm: 0,
          elapsedSimSeconds: 0,
          fuelPct: 100,
          status: 'moving' as const,
          trail: [u.origin],
        };
      }
      return {...u, status: 'moving' as const};
    });

    const events = pushEvent(
      state.events,
      target,
      'launched',
      `انطلقت الوحدة ${target.callsign} نحو الوجهة المحددة.`,
      `Unit ${target.callsign} launched toward destination.`,
    );
    set({units, events, isPlaying: true});
  },

  pauseUnit: (unitId) => {
    const state = get();
    const target = state.units.find((u) => u.id === unitId);
    if (!target) return;
    const units = state.units.map((u) =>
      u.id === unitId && (u.status === 'moving' || u.status === 'returning')
        ? {...u, status: 'paused' as const}
        : u,
    );
    const events = pushEvent(
      state.events,
      target,
      'paused',
      `تم إيقاف ${target.callsign} مؤقتاً.`,
      `Unit ${target.callsign} paused.`,
    );
    set({units, events});
  },

  returnUnit: (unitId) => {
    simulatorAudio.unlock();
    const state = get();
    const target = state.units.find((u) => u.id === unitId);
    if (!target || !target.destination) return;
    simulatorAudio.playLaunch(target.category);

    const units = state.units.map((u) => {
      if (u.id !== unitId) return u;
      // Flip progress cleanly so unit returns from current position back to origin
      const returnProgress = u.status === 'returning' ? u.progress : Math.max(0, 1 - u.progress);
      return {
        ...u,
        status: 'returning' as const,
        progress: u.status === 'arrived' ? 0 : returnProgress,
      };
    });
    const events = pushEvent(
      state.events,
      target,
      'returning',
      `الوحدة ${target.callsign} في مسار العودة إلى نقطة البداية.`,
      `Unit ${target.callsign} returning to origin.`,
    );
    set({units, events, isPlaying: true});
  },

  rcSteerUnit: (unitId, deltaHeadingDeg, stepKm) => {
    simulatorAudio.unlock();
    const state = get();
    const target = state.units.find((u) => u.id === unitId);
    if (!target) return;
    const sys = getMilitarySystemById(target.systemId, state.customSystems);
    if (!sys) return;
    if (target.fuelPct <= 0) {
      simulatorAudio.playAlert();
      return;
    }

    const newHeading = ((target.headingDeg + deltaHeadingDeg) % 360 + 360) % 360;
    const nextPos = moveUnitByBearing(target.position, newHeading, Math.max(0.5, stepKm));
    const energyBurn =
      sys.usesFuel || sys.usesBattery
        ? (stepKm / Math.max(1, target.rangeKm)) * 100
        : 0;
    const nextFuel = Math.max(0, target.fuelPct - energyBurn);
    const distFromOrigin = distance(
      {type: 'Point', coordinates: target.origin},
      {type: 'Point', coordinates: nextPos},
      {units: 'kilometers'},
    );
    const linkActive = target.controlLinkRangeKm
      ? distFromOrigin <= target.controlLinkRangeKm
      : true;

    let status = target.status;
    let events = state.events;
    if (nextFuel <= 0) {
      status = 'landed-no-fuel';
      simulatorAudio.playAlert();
      events = pushEvent(
        events,
        target,
        'landed-no-fuel',
        sys.usesBattery ? 'نفدت البطارية أثناء التحكم عن بعد.' : 'نفد الوقود أثناء التحكم عن بعد.',
        sys.usesBattery ? 'Battery exhausted during remote control.' : 'Fuel exhausted during remote control.',
      );
    } else if (!linkActive && target.linkActive !== false) {
      status = 'signal-lost';
      simulatorAudio.playAlert();
      events = pushEvent(
        events,
        target,
        'signal-lost',
        `انقطعت إشارة التحكم عن بعد (تجاوزت ${Math.round(target.controlLinkRangeKm ?? 0)} كم).`,
        `RC link lost (beyond ${Math.round(target.controlLinkRangeKm ?? 0)} km).`,
      );
    } else {
      status = 'paused';
      simulatorAudio.playLaunch(target.category);
    }

    const units = state.units.map((u) =>
      u.id === unitId
        ? {
            ...u,
            position: nextPos,
            headingDeg: newHeading,
            distanceTraveledKm: u.distanceTraveledKm + stepKm,
            fuelPct: nextFuel,
            linkActive,
            status,
            trail: [...u.trail.slice(-120), nextPos],
          }
        : u,
    );
    set({units, events});
  },

  resetUnit: (unitId) => {
    const state = get();
    const units = state.units.map((u) =>
      u.id === unitId
        ? {
            ...u,
            position: u.origin,
            progress: 0,
            distanceTraveledKm: 0,
            elapsedSimSeconds: 0,
            fuelPct: 100,
            status: u.destination && !u.inRange ? ('out-of-range' as const) : ('idle' as const),
            trail: [u.origin],
          }
        : u,
    );
    set({units});
  },

  removeUnit: (unitId) => {
    const state = get();
    const target = state.units.find((u) => u.id === unitId);
    const events = target
      ? pushEvent(
          state.events,
          target,
          'removed',
          `تمت إزالة ${target.callsign} من الخريطة.`,
          `Removed ${target.callsign} from map.`,
        )
      : state.events;
    set({
      units: state.units.filter((u) => u.id !== unitId),
      selectedUnitId: state.selectedUnitId === unitId ? null : state.selectedUnitId,
      placementMode:
        (state.placementMode.kind === 'set-origin' ||
          state.placementMode.kind === 'set-destination') &&
        state.placementMode.unitId === unitId
          ? {kind: 'idle'}
          : state.placementMode,
      events,
    });
  },

  playAll: () => {
    simulatorAudio.unlock();
    const state = get();
    let launchedAny = false;
    const launchedCategories = new Set<MilitaryCategory>();
    const units = state.units.map((u) => {
      if (!u.destination) return u;
      if (u.status === 'idle' || u.status === 'paused' || u.status === 'out-of-range') {
        launchedAny = true;
        launchedCategories.add(u.category);
        return {...u, status: 'moving' as const};
      }
      if (u.status === 'moving' || u.status === 'returning') {
        return u;
      }
      return u;
    });
    if (launchedAny) {
      const firstCat = launchedCategories.values().next().value;
      if (firstCat) simulatorAudio.playLaunch(firstCat);
    }
    set({units, isPlaying: true});
  },

  pauseAll: () => set({isPlaying: false}),

  resetAll: () => {
    const state = get();
    const units = state.units.map((u) => ({
      ...u,
      position: u.origin,
      progress: 0,
      distanceTraveledKm: 0,
      elapsedSimSeconds: 0,
      fuelPct: 100,
      status: u.destination && !u.inRange ? ('out-of-range' as const) : ('idle' as const),
      trail: [u.origin],
    }));
    set({units, effects: [], isPlaying: false});
  },

  clearAllUnits: () =>
    set({
      units: [],
      effects: [],
      selectedUnitId: null,
      placementMode: {kind: 'idle'},
      isPlaying: false,
    }),

  clearLog: () => set({events: []}),

  stepSimulation: (deltaRealSeconds, nowMs = Date.now()) => {
    const state = get();
    const activeEffects = state.effects.filter((fx) => nowMs - fx.createdAtMs < fx.durationMs);

    if (!state.isPlaying) {
      if (activeEffects.length !== state.effects.length) {
        set({effects: activeEffects});
      }
      return;
    }

    const deltaSimSeconds = Math.max(0, Math.min(deltaRealSeconds, 0.25)) * state.simSpeedMultiplier;
    if (deltaSimSeconds <= 0) return;

    let anyChanged = false;
    let anyActive = false;
    let events = state.events;
    const nextEffects = [...activeEffects];

    const units = state.units.map((unit) => {
      if (unit.status !== 'moving' && unit.status !== 'returning') return unit;
      const system = getMilitarySystemById(unit.systemId, state.customSystems);
      if (!system) return unit;

      const result = tickSimulationUnit(unit, system, deltaSimSeconds);
      anyChanged = true;
      if (result.unit.status === 'moving' || result.unit.status === 'returning') {
        anyActive = true;
      }

      for (const ev of result.emittedEvents) {
        events = pushEvent(events, result.unit, ev.type, ev.messageAr, ev.messageEn);
        if (
          ev.type === 'low-fuel' ||
          ev.type === 'low-battery' ||
          ev.type === 'signal-lost' ||
          ev.type === 'out-of-range' ||
          ev.type === 'landed-no-fuel'
        ) {
          simulatorAudio.playAlert();
        }
      }

      if (result.spawnEffect && result.unit.destination) {
        simulatorAudio.playArrival(result.unit.category);
        nextEffects.push({
          id: nextId('fx'),
          lon: result.unit.destination[0],
          lat: result.unit.destination[1],
          category: result.unit.category,
          radiusKm: Math.max(15, system.visualEffectRadiusKm * 2.5),
          createdAtMs: nowMs,
          durationMs: 2800,
        });
      }

      return result.unit;
    });

    if (anyChanged || nextEffects.length !== state.effects.length) {
      set({
        units,
        effects: nextEffects,
        events,
        isPlaying: anyActive ? state.isPlaying : false,
      });
    }
  },

  addCustomSystem: (input) => {
    const id = `custom-${Date.now().toString(36)}`;
    const spec: MilitarySystemSpec = {
      id,
      officialName: input.name.trim(),
      commonName: input.name.trim(),
      commonNameAr: input.name.trim(),
      category: input.category,
      manufacturerCountry: 'Custom User Entry',
      manufacturerCountryAr: 'إدخال مخصص',
      operators: [],
      serviceEntryYear: null,
      wikipediaTitle: null,
      shortDescAr: input.description.trim() || 'وحدة تجريبية مخصصة أضافها المستخدم.',
      shortDescEn: input.description.trim() || 'Custom user-defined simulation unit.',
      speedKmh: Math.max(20, input.speedKmh),
      simulationRangeKm: Math.max(10, input.rangeKm),
      rangeType: 'operational',
      rangeNoteAr: 'قيم تجريبية مخصصة أدخلها المستخدم للمحاكاة فقط.',
      rangeNoteEn: 'User-entered custom values for simulation only.',
      visualEffectRadiusKm: 12,
      usesFuel: input.usesFuel,
      usesBattery: input.usesBattery,
      controlLinkRangeKm: input.controlLinkRangeKm,
      unitCostMillionUsd: input.unitCostMillionUsd,
      unitCostNoteAr:
        input.unitCostMillionUsd !== null ? 'قيمة تقديرية مخصصة.' : 'غير محددة.',
      unitCostNoteEn:
        input.unitCostMillionUsd !== null ? 'Custom estimated value.' : 'Not specified.',
      variants: [],
      specs: [],
      sources: [],
      dataCollectedDate: new Date().toISOString().slice(0, 7),
      lastUpdatedYear: String(new Date().getFullYear()),
      isCustom: true,
    };
    const next = [...get().customSystems, spec];
    saveCustomSystems(next);
    set({customSystems: next});
  },

  deleteCustomSystem: (id) => {
    const next = get().customSystems.filter((s) => s.id !== id);
    saveCustomSystems(next);
    set({customSystems: next});
  },
}));

export function getAllMilitarySystems(customSystems: MilitarySystemSpec[]): MilitarySystemSpec[] {
  return [...REAL_MILITARY_SYSTEMS, ...customSystems];
}
