import bearing from '@turf/bearing';
import distance from '@turf/distance';
import type {MilitaryCategory, MilitarySystemSpec} from '@/data/military-systems';
import {buildMeasureLineSegments, normalizeBearing} from '@/lib/geo/measure';

export type SimUnitStatus =
  | 'idle'
  | 'moving'
  | 'paused'
  | 'returning'
  | 'arrived'
  | 'out-of-range'
  | 'signal-lost'
  | 'landed-no-fuel'
  | 'returned';

export interface SimUnit {
  id: string;
  systemId: string;
  callsign: string;
  category: MilitaryCategory;
  origin: [number, number];
  destination: [number, number] | null;
  position: [number, number];
  headingDeg: number;
  status: SimUnitStatus;
  /** 0..1 progress along active leg (origin→destination or destination→origin). */
  progress: number;
  distanceKm: number;
  distanceTraveledKm: number;
  estimatedMinutes: number;
  elapsedSimSeconds: number;
  /** 0..100 virtual fuel or battery percentage (for aircraft & drones). */
  fuelPct: number;
  inRange: boolean;
  /** Optional variant override range (km). */
  rangeKm: number;
  /** Optional remote-control / data-link radius (km) for drones/UAVs. */
  controlLinkRangeKm?: number;
  /** True when within RC link radius of operator origin. */
  linkActive?: boolean;
  trail: Array<[number, number]>;
}

export interface SimVisualEffect {
  id: string;
  lon: number;
  lat: number;
  category: MilitaryCategory;
  radiusKm: number;
  createdAtMs: number;
  durationMs: number;
}

export interface SimEventEntry {
  id: string;
  timestampMs: number;
  unitId: string;
  callsign: string;
  type:
    | 'deployed'
    | 'launched'
    | 'paused'
    | 'returning'
    | 'arrived'
    | 'out-of-range'
    | 'signal-lost'
    | 'low-fuel'
    | 'low-battery'
    | 'landed-no-fuel'
    | 'returned'
    | 'removed';
  messageAr: string;
  messageEn: string;
}

export interface RouteMetrics {
  distanceKm: number;
  bearingDeg: number;
  estimatedMinutes: number;
  inRange: boolean;
  fuelRequiredPct: number;
}

export function computeRouteMetrics(
  origin: [number, number],
  destination: [number, number],
  speedKmh: number,
  rangeKm: number,
): RouteMetrics {
  const safeSpeed = Math.max(10, speedKmh);
  const safeRange = Math.max(1, rangeKm);
  const distKm = Math.max(
    0,
    distance(
      {type: 'Point', coordinates: origin},
      {type: 'Point', coordinates: destination},
      {units: 'kilometers'},
    ),
  );
  const heading = normalizeBearing(
    bearing(
      {type: 'Point', coordinates: origin},
      {type: 'Point', coordinates: destination},
    ),
  );
  const estimatedMinutes = distKm < 0.2 ? 0 : (distKm / safeSpeed) * 60;
  const inRange = distKm <= safeRange;
  // Illustrative fuel consumption relative to published range (100% reserve = full range)
  const fuelRequiredPct = Math.min(200, (distKm / safeRange) * 100);

  return {
    distanceKm: distKm,
    bearingDeg: heading,
    estimatedMinutes,
    inRange,
    fuelRequiredPct,
  };
}

/**
 * Spherical great-circle interpolation returning [lon, lat] at progress t in [0, 1].
 */
export function interpolateGreatCircle(
  from: [number, number],
  to: [number, number],
  t: number,
): [number, number] {
  const clamped = Math.max(0, Math.min(1, t));
  if (clamped <= 0) return from;
  if (clamped >= 1) return to;

  const toRad = Math.PI / 180;
  const toDeg = 180 / Math.PI;
  const lat1 = from[1] * toRad;
  const lon1 = from[0] * toRad;
  const lat2 = to[1] * toRad;
  const lon2 = to[0] * toRad;

  const sinDLat = Math.sin((lat2 - lat1) / 2);
  const sinDLon = Math.sin((lon2 - lon1) / 2);
  const a = sinDLat * sinDLat + Math.cos(lat1) * Math.cos(lat2) * sinDLon * sinDLon;
  const angularDist = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(Math.max(0, 1 - a)));

  if (!Number.isFinite(angularDist) || angularDist < 1e-6) {
    return [from[0] + (to[0] - from[0]) * clamped, from[1] + (to[1] - from[1]) * clamped];
  }

  const sinD = Math.sin(angularDist);
  const A = Math.sin((1 - clamped) * angularDist) / sinD;
  const B = Math.sin(clamped * angularDist) / sinD;
  const x = A * Math.cos(lat1) * Math.cos(lon1) + B * Math.cos(lat2) * Math.cos(lon2);
  const y = A * Math.cos(lat1) * Math.sin(lon1) + B * Math.cos(lat2) * Math.sin(lon2);
  const z = A * Math.sin(lat1) + B * Math.sin(lat2);
  return [
    Math.atan2(y, x) * toDeg,
    Math.atan2(z, Math.sqrt(x * x + y * y)) * toDeg,
  ];
}

export function buildTrackSegments(
  from: [number, number],
  to: [number, number],
  steps = 48,
): Array<Array<[number, number]>> {
  return buildMeasureLineSegments(from, to, steps);
}

/**
 * Generates a geodesic circle polygon ring in [lon, lat] coordinates for MapLibre range/effect layers.
 */
export function buildGeoJsonCircle(
  center: [number, number],
  radiusKm: number,
  segments = 64,
): Array<[number, number]> {
  const earthRadiusKm = 6371.0088;
  const clampedRadius = Math.max(0.5, Math.min(radiusKm, 18000));
  const angDist = clampedRadius / earthRadiusKm;
  const toRad = Math.PI / 180;
  const toDeg = 180 / Math.PI;
  const lat1 = center[1] * toRad;
  const lon1 = center[0] * toRad;
  const coords: Array<[number, number]> = [];

  for (let i = 0; i <= segments; i++) {
    const brng = (i / segments) * 2 * Math.PI;
    const lat2 = Math.asin(
      Math.sin(lat1) * Math.cos(angDist) +
        Math.cos(lat1) * Math.sin(angDist) * Math.cos(brng),
    );
    const lon2 =
      lon1 +
      Math.atan2(
        Math.sin(brng) * Math.sin(angDist) * Math.cos(lat1),
        Math.cos(angDist) - Math.sin(lat1) * Math.sin(lat2),
      );
    coords.push([lon2 * toDeg, lat2 * toDeg]);
  }
  return coords;
}

export interface TickUnitResult {
  unit: SimUnit;
  emittedEvents: Array<{
    type: SimEventEntry['type'];
    messageAr: string;
    messageEn: string;
  }>;
  spawnEffect: boolean;
}

/**
 * Pure simulation step for a single unit over `deltaSimSeconds`.
 */
export function tickSimulationUnit(
  unit: SimUnit,
  system: MilitarySystemSpec,
  deltaSimSeconds: number,
): TickUnitResult {
  if (
    deltaSimSeconds <= 0 ||
    !unit.destination ||
    (unit.status !== 'moving' && unit.status !== 'returning')
  ) {
    return {unit, emittedEvents: [], spawnEffect: false};
  }

  const totalLegKm = Math.max(0.1, unit.distanceKm);
  const stepKm = (Math.max(10, system.speedKmh) / 3600) * deltaSimSeconds;
  const deltaProgress = stepKm / totalLegKm;

  const isReturning = unit.status === 'returning';
  const startPoint = isReturning ? unit.destination : unit.origin;
  const endPoint = isReturning ? unit.origin : unit.destination;

  let nextProgress = unit.progress + deltaProgress;
  let actualStepKm = stepKm;
  let nextFuel = unit.fuelPct;
  const emittedEvents: TickUnitResult['emittedEvents'] = [];

  const consumesEnergy = system.usesFuel || Boolean(system.usesBattery);
  if (consumesEnergy) {
    const energyBurnPct = (stepKm / Math.max(1, unit.rangeKm)) * 100;
    const prevEnergy = unit.fuelPct;
    nextFuel = Math.max(0, unit.fuelPct - energyBurnPct);

    if (prevEnergy > 20 && nextFuel <= 20 && nextFuel > 0) {
      if (system.usesBattery) {
        emittedEvents.push({
          type: 'low-battery',
          messageAr: `البطارية منخفضة (${Math.round(nextFuel)}%) — يُنصح بالعودة الفورية لنقطة الإقلاع.`,
          messageEn: `Low battery (${Math.round(nextFuel)}%) — immediate Return-to-Home advised.`,
        });
      } else {
        emittedEvents.push({
          type: 'low-fuel',
          messageAr: `انخفاض الوقود الافتراضي (${Math.round(nextFuel)}%) — يُنصح بالعودة للقاعدة.`,
          messageEn: `Low virtual fuel (${Math.round(nextFuel)}%) — consider returning to base.`,
        });
      }
    }

    if (nextFuel <= 0 && nextProgress < 1) {
      const clampedT = Math.min(1, unit.progress + (prevEnergy / 100) * (unit.rangeKm / totalLegKm));
      const landingPos = interpolateGreatCircle(startPoint, endPoint, clampedT);
      emittedEvents.push({
        type: 'landed-no-fuel',
        messageAr: system.usesBattery
          ? 'نفدت البطارية — هبوط اضطراري للدرون في الموقع الحالي.'
          : 'نفد الوقود الافتراضي — هبوط اضطراري في الموقع الحالي.',
        messageEn: system.usesBattery
          ? 'Battery exhausted — drone auto-landed at current position.'
          : 'Virtual fuel exhausted — emergency landing at current position.',
      });
      return {
        unit: {
          ...unit,
          position: landingPos,
          progress: clampedT,
          distanceTraveledKm: unit.distanceTraveledKm + Math.max(0, (clampedT - unit.progress) * totalLegKm),
          elapsedSimSeconds: unit.elapsedSimSeconds + deltaSimSeconds,
          fuelPct: 0,
          status: 'landed-no-fuel',
          trail: [...unit.trail.slice(-120), landingPos],
        },
        emittedEvents,
        spawnEffect: false,
      };
    }
  }

  // Non-energy systems attempting a route longer than published range stop at limit
  const maxAllowedDistanceKm = unit.rangeKm;
  if (
    !consumesEnergy &&
    !isReturning &&
    unit.distanceTraveledKm + stepKm >= maxAllowedDistanceKm &&
    nextProgress < 1
  ) {
    const remainingKm = Math.max(0, maxAllowedDistanceKm - unit.distanceTraveledKm);
    const stopProgress = Math.min(1, unit.progress + remainingKm / totalLegKm);
    const stopPos = interpolateGreatCircle(startPoint, endPoint, stopProgress);
    emittedEvents.push({
      type: 'out-of-range',
      messageAr: `تجاوزت الوحدة مداها المعلن (${Math.round(unit.rangeKm)} كم) وتوقفت.`,
      messageEn: `Unit reached its published range (${Math.round(unit.rangeKm)} km) and stopped.`,
    });
    return {
      unit: {
        ...unit,
        position: stopPos,
        progress: stopProgress,
        distanceTraveledKm: unit.distanceTraveledKm + remainingKm,
        elapsedSimSeconds: unit.elapsedSimSeconds + deltaSimSeconds,
        status: 'out-of-range',
        trail: [...unit.trail.slice(-120), stopPos],
      },
      emittedEvents,
      spawnEffect: false,
    };
  }

  let nextStatus: SimUnitStatus = unit.status;
  let spawnEffect = false;
  if (nextProgress >= 1) {
    actualStepKm = (1 - unit.progress) * totalLegKm;
    nextProgress = 1;
    if (isReturning) {
      nextStatus = 'returned';
      emittedEvents.push({
        type: 'returned',
        messageAr: 'عادت الوحدة إلى نقطة الانطلاق بنجاح.',
        messageEn: 'Unit returned safely to origin point.',
      });
    } else {
      nextStatus = 'arrived';
      spawnEffect = true;
      emittedEvents.push({
        type: 'arrived',
        messageAr: 'وصلت الوحدة إلى الوجهة (تأثير بصري توضيحي فقط).',
        messageEn: 'Unit reached destination (illustrative visual effect only).',
      });
    }
  }

  const nextPos = interpolateGreatCircle(startPoint, endPoint, nextProgress);
  const nextHeading =
    nextProgress < 1
      ? normalizeBearing(
          bearing(
            {type: 'Point', coordinates: unit.position},
            {type: 'Point', coordinates: nextPos},
          ),
        )
      : unit.headingDeg;

  // Check remote-control link range from origin for drones/UAVs
  let linkActive = unit.linkActive ?? true;
  if (unit.controlLinkRangeKm && unit.controlLinkRangeKm > 0) {
    const distFromOrigin = distance(
      {type: 'Point', coordinates: unit.origin},
      {type: 'Point', coordinates: nextPos},
      {units: 'kilometers'},
    );
    const wasActive = linkActive;
    linkActive = distFromOrigin <= unit.controlLinkRangeKm;
    if (wasActive && !linkActive && !isReturning) {
      nextStatus = 'signal-lost';
      emittedEvents.push({
        type: 'signal-lost',
        messageAr: `انقطعت إشارة التحكم عن بعد (تجاوزت ${Math.round(unit.controlLinkRangeKm)} كم). استخدم «عودة» للاسترداد.`,
        messageEn: `RC control link lost (beyond ${Math.round(unit.controlLinkRangeKm)} km). Use RTB to recover.`,
      });
    }
  }

  const trailLast = unit.trail[unit.trail.length - 1];
  const shouldAppendTrail =
    !trailLast ||
    Math.abs(trailLast[0] - nextPos[0]) > 0.02 ||
    Math.abs(trailLast[1] - nextPos[1]) > 0.02 ||
    nextStatus !== unit.status;

  return {
    unit: {
      ...unit,
      position: nextPos,
      headingDeg: nextHeading,
      progress: nextProgress,
      distanceTraveledKm: unit.distanceTraveledKm + Math.max(0, actualStepKm),
      elapsedSimSeconds: unit.elapsedSimSeconds + deltaSimSeconds,
      fuelPct: nextFuel,
      linkActive,
      status: nextStatus,
      trail: shouldAppendTrail ? [...unit.trail.slice(-120), nextPos] : unit.trail,
    },
    emittedEvents,
    spawnEffect,
  };
}

/**
 * Steps a remote-controlled drone manually along a heading by `stepKm`.
 */
export function moveUnitByBearing(
  pos: [number, number],
  headingDeg: number,
  stepKm: number,
): [number, number] {
  const earthRadiusKm = 6371.0088;
  const angDist = stepKm / earthRadiusKm;
  const toRad = Math.PI / 180;
  const toDeg = 180 / Math.PI;
  const brng = headingDeg * toRad;
  const lat1 = pos[1] * toRad;
  const lon1 = pos[0] * toRad;
  const lat2 = Math.asin(
    Math.sin(lat1) * Math.cos(angDist) +
      Math.cos(lat1) * Math.sin(angDist) * Math.cos(brng),
  );
  const lon2 =
    lon1 +
    Math.atan2(
      Math.sin(brng) * Math.sin(angDist) * Math.cos(lat1),
      Math.cos(angDist) - Math.sin(lat1) * Math.sin(lat2),
    );
  return [lon2 * toDeg, lat2 * toDeg];
}

export function computeTotalDisclosedCost(
  units: SimUnit[],
  systems: MilitarySystemSpec[],
): {totalMillionUsd: number; disclosedCount: number; undisclosedCount: number} {
  const byId = new Map(systems.map((s) => [s.id, s]));
  let totalMillionUsd = 0;
  let disclosedCount = 0;
  let undisclosedCount = 0;

  for (const unit of units) {
    const sys = byId.get(unit.systemId);
    if (sys && typeof sys.unitCostMillionUsd === 'number' && Number.isFinite(sys.unitCostMillionUsd)) {
      totalMillionUsd += sys.unitCostMillionUsd;
      disclosedCount += 1;
    } else {
      undisclosedCount += 1;
    }
  }
  return {totalMillionUsd, disclosedCount, undisclosedCount};
}

export function formatSimDuration(totalSeconds: number, isRtl: boolean): string {
  const s = Math.max(0, Math.round(totalSeconds));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  if (hrs > 0) {
    return isRtl ? `${hrs} س ${mins} د` : `${hrs}h ${mins}m`;
  }
  if (mins > 0) {
    return isRtl ? `${mins} د ${secs} ث` : `${mins}m ${secs}s`;
  }
  return isRtl ? `${secs} ث` : `${secs}s`;
}
