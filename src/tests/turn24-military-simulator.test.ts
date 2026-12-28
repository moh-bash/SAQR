import {describe, expect, it} from 'vitest';
import {REAL_MILITARY_SYSTEMS} from '@/data/military-systems';
import {
  buildGeoJsonCircle,
  computeRouteMetrics,
  computeTotalDisclosedCost,
  formatSimDuration,
  moveUnitByBearing,
  tickSimulationUnit,
  type SimUnit,
} from '@/lib/military/simulator-engine';

describe('Interactive Military Simulator (Turn 24)', () => {
  it('ships real-world catalog covering all 7 categories with verified source links', () => {
    const categories = new Set(REAL_MILITARY_SYSTEMS.map((s) => s.category));
    expect(categories).toEqual(
      new Set(['aircraft', 'drone', 'missile', 'artillery', 'ground', 'naval', 'air-defense']),
    );
    expect(REAL_MILITARY_SYSTEMS.length).toBeGreaterThanOrEqual(28);
    for (const sys of REAL_MILITARY_SYSTEMS) {
      expect(sys.officialName.length).toBeGreaterThan(3);
      expect(sys.simulationRangeKm).toBeGreaterThan(0);
      expect(sys.speedKmh).toBeGreaterThan(0);
      expect(sys.sources.length).toBeGreaterThan(0);
      for (const src of sys.sources) {
        expect(src.url.startsWith('https://')).toBe(true);
      }
    }
  });

  it('computes route distance, duration, and out-of-range detection accurately', () => {
    const shortMetrics = computeRouteMetrics([35.2, 31.9], [36.2, 31.9], 500, 300);
    expect(shortMetrics.inRange).toBe(true);
    expect(shortMetrics.distanceKm).toBeGreaterThan(80);
    expect(shortMetrics.distanceKm).toBeLessThan(110);

    const longMetrics = computeRouteMetrics([35.0, 31.0], [45.0, 31.0], 500, 300);
    expect(longMetrics.inRange).toBe(false);
    expect(longMetrics.fuelRequiredPct).toBeGreaterThan(100);
  });

  it('triggers arrival event & visual FX when a unit reaches destination', () => {
    const missile = REAL_MILITARY_SYSTEMS.find((s) => s.id === 'atacms-m39')!;
    const unit: SimUnit = {
      id: 'u1',
      systemId: missile.id,
      callsign: 'ATACMS-1',
      category: 'missile',
      origin: [35.0, 32.0],
      destination: [35.5, 32.0],
      position: [35.0, 32.0],
      headingDeg: 90,
      status: 'moving',
      progress: 0,
      distanceKm: 47,
      distanceTraveledKm: 0,
      estimatedMinutes: 1,
      elapsedSimSeconds: 0,
      fuelPct: 100,
      inRange: true,
      rangeKm: 300,
      trail: [[35.0, 32.0]],
    };

    const result = tickSimulationUnit(unit, missile, 120);
    expect(result.unit.status).toBe('arrived');
    expect(result.unit.progress).toBe(1);
    expect(result.spawnEffect).toBe(true);
    expect(result.emittedEvents.some((e) => e.type === 'arrived')).toBe(true);
  });

  it('consumes virtual fuel on aircraft and triggers emergency landing when exhausted', () => {
    const jet = REAL_MILITARY_SYSTEMS.find((s) => s.id === 'f-16c')!;
    const unit: SimUnit = {
      id: 'u2',
      systemId: jet.id,
      callsign: 'F16-1',
      category: 'aircraft',
      origin: [30.0, 30.0],
      destination: [42.0, 30.0],
      position: [30.0, 30.0],
      headingDeg: 90,
      status: 'moving',
      progress: 0,
      distanceKm: 1150,
      distanceTraveledKm: 0,
      estimatedMinutes: 75,
      elapsedSimSeconds: 0,
      fuelPct: 10,
      inRange: false,
      rangeKm: 550,
      trail: [[30.0, 30.0]],
    };

    const res = tickSimulationUnit(unit, jet, 600);
    expect(res.unit.status).toBe('landed-no-fuel');
    expect(res.unit.fuelPct).toBe(0);
    expect(res.emittedEvents.some((e) => e.type === 'landed-no-fuel')).toBe(true);
  });

  it('stops non-fuel unit at its published range limit when target exceeds range', () => {
    const art = REAL_MILITARY_SYSTEMS.find((s) => s.id === 'm142-himars')!;
    const unit: SimUnit = {
      id: 'u3',
      systemId: art.id,
      callsign: 'HIMARS-1',
      category: 'artillery',
      origin: [35.0, 32.0],
      destination: [38.0, 32.0],
      position: [35.0, 32.0],
      headingDeg: 90,
      status: 'moving',
      progress: 0,
      distanceKm: 280,
      distanceTraveledKm: 0,
      estimatedMinutes: 190,
      elapsedSimSeconds: 0,
      fuelPct: 100,
      inRange: false,
      rangeKm: 84,
      trail: [[35.0, 32.0]],
    };

    const res = tickSimulationUnit(unit, art, 4000);
    expect(res.unit.status).toBe('out-of-range');
    expect(res.unit.distanceTraveledKm).toBeCloseTo(84, 1);
  });

  it('honestly sums disclosed unit costs and counts undisclosed systems', () => {
    const f16 = REAL_MILITARY_SYSTEMS.find((s) => s.id === 'f-16c')!;
    const su35 = REAL_MILITARY_SYSTEMS.find((s) => s.id === 'su-35s')!;
    const makeUnit = (id: string, sysId: string): SimUnit => ({
      id,
      systemId: sysId,
      callsign: id,
      category: 'aircraft',
      origin: [0, 0],
      destination: null,
      position: [0, 0],
      headingDeg: 0,
      status: 'idle',
      progress: 0,
      distanceKm: 0,
      distanceTraveledKm: 0,
      estimatedMinutes: 0,
      elapsedSimSeconds: 0,
      fuelPct: 100,
      inRange: true,
      rangeKm: 500,
      trail: [[0, 0]],
    });
    const summary = computeTotalDisclosedCost(
      [makeUnit('a', f16.id), makeUnit('b', su35.id)],
      REAL_MILITARY_SYSTEMS,
    );
    expect(summary.totalMillionUsd).toBe(63);
    expect(summary.disclosedCount).toBe(1);
    expect(summary.undisclosedCount).toBe(1);
  });

  it('builds closed GeoJSON circles and formats durations cleanly', () => {
    const ring = buildGeoJsonCircle([36.0, 33.0], 100, 32);
    expect(ring.length).toBe(33);
    expect(ring[0][0]).toBeCloseTo(ring[32][0], 5);
    expect(ring[0][1]).toBeCloseTo(ring[32][1], 5);
    expect(formatSimDuration(3660, false)).toBe('1h 1m');
    expect(formatSimDuration(3660, true)).toBe('1 س 1 د');
  });

  it('tracks drone battery drain, detects RC signal loss, and steers manually', () => {
    const raven = REAL_MILITARY_SYSTEMS.find((s) => s.id === 'rq-11b-raven')!;
    expect(raven.usesBattery).toBe(true);
    expect(raven.controlLinkRangeKm).toBe(10);

    const droneUnit: SimUnit = {
      id: 'd1',
      systemId: raven.id,
      callsign: 'RAVEN-1',
      category: 'drone',
      origin: [35.0, 32.0],
      destination: [35.3, 32.0],
      position: [35.0, 32.0],
      headingDeg: 90,
      status: 'moving',
      progress: 0,
      distanceKm: 28,
      distanceTraveledKm: 0,
      estimatedMinutes: 34,
      elapsedSimSeconds: 0,
      fuelPct: 100,
      inRange: true,
      rangeKm: 45,
      controlLinkRangeKm: 10,
      linkActive: true,
      trail: [[35.0, 32.0]],
    };

    const stepped = tickSimulationUnit(droneUnit, raven, 900);
    expect(stepped.unit.fuelPct).toBeLessThan(100);
    expect(stepped.unit.linkActive).toBe(false);
    expect(stepped.unit.status).toBe('signal-lost');
    expect(stepped.emittedEvents.some((e) => e.type === 'signal-lost')).toBe(true);

    const nudged = moveUnitByBearing([35.0, 32.0], 90, 5);
    expect(nudged[0]).toBeGreaterThan(35.0);
  });

  it('bundles real MP3 recordings for missiles, explosions, aircraft flybys, drones, and artillery without user upload', async () => {
    const fs = await import('node:fs');
    const path = await import('node:path');
    const {SIM_AUDIO_SLOTS, simulatorAudio} = await import('@/lib/military/simulator-audio');

    expect('setCustomAudioFile' in simulatorAudio).toBe(false);
    expect('loadRealCommonsSounds' in simulatorAudio).toBe(false);

    const slots = Object.values(SIM_AUDIO_SLOTS);
    expect(slots.length).toBeGreaterThanOrEqual(7);
    for (const cfg of slots) {
      expect(cfg.files.length).toBeGreaterThan(0);
      for (const relPath of cfg.files) {
        const diskPath = path.resolve(process.cwd(), 'public', relPath.replace(/^\//, ''));
        expect(fs.existsSync(diskPath)).toBe(true);
        const stat = fs.statSync(diskPath);
        expect(stat.size).toBeGreaterThan(10_000);
      }
    }
  });
});
