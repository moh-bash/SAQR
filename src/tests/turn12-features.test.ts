import {describe, expect, it} from 'vitest';
import {computeMultiStopRoute} from '@/lib/geo/measure';
import {
  buildChoroplethColorMap,
  interpolateChoroplethColor,
} from '@/features/atlas/RankingsModal';
import {useAtlasStore} from '@/store/useAtlasStore';
import {useFavoritesStore} from '@/store/useFavoritesStore';
import type {CountryProfile, LiveAircraft, LiveVessel} from '@/types/atlas';

function makeCountry(partial: Partial<CountryProfile> & {cca2: string; ccn3: string}): CountryProfile {
  return {
    cca3: partial.cca2 + 'X',
    nameCommon: partial.cca2,
    nameOfficial: partial.cca2,
    nameArabic: partial.cca2,
    capital: [],
    region: 'Asia',
    subregion: '',
    population: 1_000_000,
    area: 100_000,
    languages: [],
    currencies: [],
    timezones: ['UTC'],
    callingCodes: [],
    tld: [],
    borders: [],
    latlng: [0, 0],
    flagPng: '',
    flagSvg: '',
    flagAlt: '',
    googleMapsUrl: '',
    cioc: '',
    demonym: '',
    unMember: true,
    independent: true,
    landlocked: false,
    ...partial,
  };
}

describe('Multi-stop route calculation', () => {
  it('computes legs and total distance/flight time for Damascus -> Istanbul -> London', () => {
    const damascus: [number, number] = [36.2913, 33.5138];
    const istanbul: [number, number] = [28.9784, 41.0082];
    const london: [number, number] = [-0.1276, 51.5072];

    const route = computeMultiStopRoute([damascus, istanbul, london]);
    expect(route.legs).toHaveLength(2);
    expect(route.legs[0].distanceKm).toBeGreaterThan(1000);
    expect(route.legs[0].distanceKm).toBeLessThan(1200);
    expect(route.legs[1].distanceKm).toBeGreaterThan(2400);
    expect(route.legs[1].distanceKm).toBeLessThan(2600);
    expect(route.totalDistanceKm).toBeCloseTo(
      route.legs[0].distanceKm + route.legs[1].distanceKm,
      4,
    );
    expect(route.totalFlightMinutes).toBe(
      route.legs[0].flightMinutes + route.legs[1].flightMinutes,
    );
  });

  it('supports adding, undoing, and removing waypoints in useAtlasStore', () => {
    const s = useAtlasStore.getState();
    s.clearMeasurePoints();
    s.addMeasurePoint([36, 33]);
    s.addMeasurePoint([29, 41]);
    s.addMeasurePoint([0, 51]);
    expect(useAtlasStore.getState().measurePoints).toHaveLength(3);

    s.undoLastMeasurePoint();
    expect(useAtlasStore.getState().measurePoints).toHaveLength(2);

    s.removeMeasurePoint(0);
    expect(useAtlasStore.getState().measurePoints).toEqual([[29, 41]]);
    s.clearMeasurePoints();
  });
});

describe('Choropleth color interpolation & mapping', () => {
  it('interpolates palette endpoints and midpoint cleanly', () => {
    const palette: [string, string, string] = ['#000000', '#00ff00', '#ffffff'];
    expect(interpolateChoroplethColor(0, palette)).toBe('#000000');
    expect(interpolateChoroplethColor(0.5, palette)).toBe('#00ff00');
    expect(interpolateChoroplethColor(1, palette)).toBe('#ffffff');
  });

  it('maps country ccn3 codes using rank-quantile contrast', () => {
    const c1 = makeCountry({cca2: 'AA', ccn3: '001'});
    const c2 = makeCountry({cca2: 'BB', ccn3: '002'});
    const c3 = makeCountry({cca2: 'CC', ccn3: '003'});
    const map = buildChoroplethColorMap(
      [
        {country: c1, value: 10},
        {country: c2, value: 100},
        {country: c3, value: 10000},
      ],
      ['#fee2e2', '#22c55e', '#065f46'],
    );
    expect(map['001']).toBe('#fee2e2');
    expect(map['002']).toBe('#22c55e');
    expect(map['003']).toBe('#065f46');
  });
});

describe('Tracked aircraft and vessel alerts store', () => {
  it('pins and unpins aircraft and vessels cleanly', () => {
    const store = useFavoritesStore.getState();
    const ac: LiveAircraft = {
      hex: 'abc123',
      callsign: 'SAQR101',
      lat: 33.5,
      lon: 36.3,
      altitudeFt: 1200,
      groundSpeedKt: 180,
      trackDeg: 220,
      verticalRateFpm: -500,
      registration: null,
      aircraftType: 'A320',
      squawk: null,
      category: null,
      source: 'adsb.fi',
      updatedAt: Date.now(),
    };
    const vessel: LiveVessel = {
      mmsi: '123456789',
      name: 'MV ATLAS',
      lat: 59.8,
      lon: 22.8,
      sog: 12,
      cog: 90,
      heading: 90,
      navStatusCode: 0,
      shipType: 'Cargo',
      shipTypeCode: 70,
      destination: 'HELSINKI',
      eta: null,
      imo: null,
      callSign: null,
      draughtM: null,
      lengthM: null,
      beamM: null,
      source: 'digitraffic',
      updatedAt: Date.now(),
    };

    store.toggleTrackedAircraft(ac, {lat: 33.5, lon: 36.3, label: 'Damascus'});
    expect(useFavoritesStore.getState().trackedAircraft.some((x) => x.hex === 'abc123')).toBe(true);
    store.removeTrackedAircraft('abc123');
    expect(useFavoritesStore.getState().trackedAircraft.some((x) => x.hex === 'abc123')).toBe(false);

    store.toggleTrackedVessel(vessel, {lat: 60.1, lon: 24.9, label: 'Helsinki'});
    expect(useFavoritesStore.getState().trackedVessels.some((x) => x.mmsi === '123456789')).toBe(true);
    store.removeTrackedVessel('123456789');
    expect(useFavoritesStore.getState().trackedVessels.some((x) => x.mmsi === '123456789')).toBe(false);
  });
});
