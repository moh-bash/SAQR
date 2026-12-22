import {describe, expect, it} from 'vitest';
import {
  decodeAisNavStatus,
  decodeAisShipType,
  decodeDigitrafficEta,
  getCountryFromMmsi,
  projectPosition,
} from '@/lib/maritime/ais-helpers';

describe('ais-helpers', () => {
  it('resolves flag state from MMSI MID digits', () => {
    expect(getCountryFromMmsi('230992490')).toEqual({
      en: 'Finland',
      ar: 'فنلندا',
      iso2: 'FI',
    });
    expect(getCountryFromMmsi('622123456')?.iso2).toBe('EG');
    expect(getCountryFromMmsi('999000000')).toBeNull();
    expect(getCountryFromMmsi('')).toBeNull();
  });

  it('decodes AIS ship type codes in EN and AR', () => {
    expect(decodeAisShipType(70, 'en')).toBe('Cargo ship');
    expect(decodeAisShipType(70, 'ar')).toBe('سفينة شحن');
    expect(decodeAisShipType(82, 'en')).toBe('Tanker');
    expect(decodeAisShipType(60, 'ar')).toBe('سفينة ركاب');
    expect(decodeAisShipType(0, 'en')).toBeNull();
    expect(decodeAisShipType(null, 'ar')).toBeNull();
  });

  it('decodes AIS navigational status codes in EN and AR', () => {
    expect(decodeAisNavStatus(0, 'en')).toBe('Under way using engine');
    expect(decodeAisNavStatus(5, 'ar')).toBe('مربوطة بالرصيف');
    expect(decodeAisNavStatus(15, 'en')).toBeNull();
  });

  it('decodes Digitraffic packed 20-bit ETA integers', () => {
    // Month=12, Day=25, Hour=14, Minute=30
    const packed = (12 << 16) | (25 << 11) | (14 << 6) | 30;
    expect(decodeDigitrafficEta(packed)).toBe('12-25 14:30 UTC');
    expect(decodeDigitrafficEta(0)).toBeNull();
    expect(decodeDigitrafficEta(null)).toBeNull();
  });

  it('projects position smoothly along heading and speed with cap', () => {
    // Stationary vessel stays put
    expect(projectPosition(60, 24, 0, 90, 20)).toEqual([24, 60]);
    // Heading north (0°) increases latitude while keeping longitude constant
    const [lonN, latN] = projectPosition(60, 24, 30, 0, 30);
    expect(latN).toBeGreaterThan(60);
    expect(lonN).toBeCloseTo(24, 4);
    // Caps dead-reckoning at maxSeconds
    const [, lat45] = projectPosition(60, 24, 400, 0, 45, 45);
    const [, lat999] = projectPosition(60, 24, 400, 0, 999, 45);
    expect(lat999).toBeCloseTo(lat45, 6);
  });
});
