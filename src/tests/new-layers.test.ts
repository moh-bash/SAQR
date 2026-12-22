import {describe, expect, it} from 'vitest';
import {parseTopPowerPlantsCsv} from '@/services/adapters/infrastructure.adapter';
import {stripHtmlToText} from '@/services/adapters/news.adapter';
import {splitTrackAtAntimeridian} from '@/services/adapters/satellite.adapter';
import {describeWmoWeatherCode} from '@/services/adapters/weather.adapter';

describe('New Open-Source Layers Helpers', () => {
  it('splits ISS orbital ground track cleanly at the antimeridian', () => {
    const segments = splitTrackAtAntimeridian([
      [165, 10],
      [178, 12],
      [-176, 14],
      [-160, 16],
    ]);
    expect(segments).toHaveLength(2);
    expect(segments[0]).toEqual([
      [165, 10],
      [178, 12],
    ]);
    expect(segments[1]).toEqual([
      [-176, 14],
      [-160, 16],
    ]);
  });

  it('strips HTML search match tags safely from Wikinews snippets', () => {
    const raw = 'Breaking <span class="searchmatch">Egypt</span> news &amp; updates &quot;today&quot;';
    expect(stripHtmlToText(raw)).toBe('Breaking Egypt news & updates "today"');
  });

  it('parses and sorts top power plants from WRI CSV format', () => {
    const csv = [
      'country,country_long,name,gppd_idnr,capacity_mw,latitude,longitude,primary_fuel,commissioning_year,owner,url',
      'EGY,Egypt,"Benban Solar Park",WRI001,1650,24.45,32.73,Solar,2019,NREA,https://example.com/benban',
      'EGY,Egypt,"Small Plant",WRI002,200,30.0,31.0,Gas,2005,EEHC,',
      'CHN,China,"Three Gorges Dam",WRI003,22500,30.82,111.00,Hydro,2012,CTG,https://example.com/tgd',
    ].join('\n');

    const result = parseTopPowerPlantsCsv(csv, 10);
    expect(result).toHaveLength(2); // excludes < 800 MW
    expect(result[0].name).toBe('Three Gorges Dam');
    expect(result[0].capacityMw).toBe(22500);
    expect(result[1].name).toBe('Benban Solar Park');
    expect(result[1].primaryFuel).toBe('Solar');
  });

  it('maps WMO weather codes in both English and Arabic', () => {
    expect(describeWmoWeatherCode(0, 'en')).toBe('Clear sky');
    expect(describeWmoWeatherCode(0, 'ar')).toBe('سماء صافية');
    expect(describeWmoWeatherCode(95, 'ar')).toBe('عاصفة رعدية');
  });
});
