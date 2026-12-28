import {afterEach, beforeEach, describe, expect, it} from 'vitest';
import {
  buildGlobalFirepowerCountryUrl,
  buildUnavailableEquipmentLists,
  isSafeHttpUrl,
  parseMilitaryWorldBankResponse,
  readMilitaryCache,
  writeMilitaryCache,
} from '@/services/adapters/military.adapter';
import {buildAtlasShareUrl, parseAtlasShareUrl} from '@/lib/utils/deep-link';

describe('Military & Defense adapter (Turn 23)', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('parses World Bank SIPRI & IISS indicators with honest status and real lastUpdated', () => {
    const mockWbResponse = [
      {page: 1, pages: 1, per_page: 150, total: 5, lastupdated: '2025-11-12'},
      [
        {indicator: {id: 'MS.MIL.TOTL.P1'}, date: '2021', value: 140000},
        {indicator: {id: 'MS.MIL.TOTL.P1'}, date: '2020', value: 135000},
        {indicator: {id: 'MS.MIL.TOTL.P1'}, date: '2022', value: null},
        {indicator: {id: 'MS.MIL.XPND.CD'}, date: '2022', value: 2500000000},
        {indicator: {id: 'MS.MIL.XPND.CD'}, date: '2023', value: 2700000000},
        {indicator: {id: 'MS.MIL.XPND.GD.ZS'}, date: '2023', value: 4.15},
        {indicator: {id: 'MS.MIL.MPRT.KD'}, date: '2023', value: 120000000},
      ],
    ];

    const profile = parseMilitaryWorldBankResponse(
      mockWbResponse,
      {cca2: 'jo', nameCommon: 'Jordan'},
      {
        name: 'Jordanian Armed Forces',
        inception: '1920',
        officialWebsite: 'https://www.jaf.mil.jo/',
        headquarters: 'Amman',
        sourceUrl: 'https://www.wikidata.org/wiki/Q1075190',
      },
      1_700_000_000_000,
    );

    expect(profile.iso2).toBe('JO');
    expect(profile.worldBankLastUpdated).toBe('2025-11-12');

    // Active personnel (IISS via WB) sorted chronologically, null skipped, marked estimated
    expect(profile.manpower.active.status).toBe('estimated');
    expect(profile.manpower.active.year).toBe('2021');
    expect(profile.manpower.active.value).toBe(140000);
    expect(profile.manpower.active.history.map((p) => p.year)).toEqual(['2020', '2021']);

    // Defense spending (SIPRI via WB) marked official
    expect(profile.defenseSpending.annualUsd.status).toBe('official');
    expect(profile.defenseSpending.annualUsd.value).toBe(2700000000);
    expect(profile.defenseSpending.pctGdp.value).toBe(4.15);
    expect(profile.defenseSpending.pctGovExp.status).toBe('unavailable');
    expect(profile.defenseSpending.pctGovExp.value).toBeNull();

    // Arms trade (SIPRI TIV via WB) marked estimated when present, unavailable when missing
    expect(profile.armsTrade.importsTiv.status).toBe('estimated');
    expect(profile.armsTrade.importsTiv.value).toBe(120000000);
    expect(profile.armsTrade.exportsTiv.status).toBe('unavailable');
    expect(profile.armsTrade.exportsTiv.value).toBeNull();

    // Hardware & reserve/paramilitary MUST remain honestly unavailable (no fabricated counts)
    expect(profile.manpower.reserve.value).toBeNull();
    expect(profile.manpower.reserve.status).toBe('unavailable');
    expect(profile.manpower.paramilitary.value).toBeNull();
    expect(profile.manpower.paramilitary.status).toBe('unavailable');

    const allHardware = [
      ...profile.landForces,
      ...profile.airForces,
      ...profile.navalForces,
    ];
    expect(allHardware.length).toBe(12);
    for (const item of allHardware) {
      expect(item.value).toBeNull();
      expect(item.status).toBe('unavailable');
      expect(item.sourceUrl).toContain('globalfirepower.com');
    }

    // Sources summary reflects live vs reference-only accurately
    const gfpSource = profile.sources.find((s) => s.id === 'global-firepower');
    const wbSource = profile.sources.find((s) => s.id === 'world-bank-api');
    expect(wbSource?.status).toBe('connected');
    expect(gfpSource?.status).toBe('reference-only');
  });

  it('handles empty or malformed World Bank responses gracefully', () => {
    const profile = parseMilitaryWorldBankResponse({unexpected: true}, {
      cca2: 'SY',
      nameCommon: 'Syria',
    });
    expect(profile.iso2).toBe('SY');
    expect(profile.worldBankLastUpdated).toBeNull();
    expect(profile.manpower.active.status).toBe('unavailable');
    expect(profile.defenseSpending.annualUsd.status).toBe('unavailable');
    expect(profile.sources.find((s) => s.id === 'world-bank-api')?.status).toBe('unavailable');
    expect(profile.sources.find((s) => s.id === 'wikidata-forces')?.status).toBe('unavailable');
  });

  it('builds safe Global Firepower URLs with fallback for unmapped countries', () => {
    expect(buildGlobalFirepowerCountryUrl('United States')).toContain(
      'country_id=united-states-of-america',
    );
    expect(buildGlobalFirepowerCountryUrl('Syria')).toContain('country_id=syria');
    expect(buildGlobalFirepowerCountryUrl('Unknownland')).toBe(
      'https://www.globalfirepower.com/countries-listing.php',
    );
  });

  it('validates http/https URLs and rejects unsafe schemes', () => {
    expect(isSafeHttpUrl('https://www.sipri.org/databases')).toBe(true);
    expect(isSafeHttpUrl('http://example.com')).toBe(true);
    expect(isSafeHttpUrl('javascript:alert(1)')).toBe(false);
    expect(isSafeHttpUrl('data:text/html,<script>alert(1)</script>')).toBe(false);
    expect(isSafeHttpUrl('')).toBe(false);
    expect(isSafeHttpUrl(null)).toBe(false);
  });

  it('builds unavailable equipment lists with expected categories', () => {
    const lists = buildUnavailableEquipmentLists('https://www.globalfirepower.com/countries-listing.php');
    expect(lists.landForces.every((i) => i.category === 'land' && i.value === null)).toBe(true);
    expect(lists.airForces.every((i) => i.category === 'air' && i.value === null)).toBe(true);
    expect(lists.navalForces.every((i) => i.category === 'naval' && i.value === null)).toBe(true);
  });

  it('caches and expires military profiles in localStorage (24h TTL)', () => {
    const t0 = 1_700_000_000_000;
    const sample = parseMilitaryWorldBankResponse([null, []], {cca2: 'EG', nameCommon: 'Egypt'}, null, t0);
    writeMilitaryCache('EG:ar', sample);

    // Valid within 24h
    expect(readMilitaryCache('EG:ar', t0 + 60 * 60 * 1000)?.iso2).toBe('EG');
    // Expired after 24h + 1ms
    expect(readMilitaryCache('EG:ar', t0 + 24 * 60 * 60 * 1000 + 1)).toBeNull();
    // Removed from storage after expiry
    expect(localStorage.getItem('saqr:military:v1:EG:ar')).toBeNull();
  });

  it('supports deep-linking directly to the dedicated military tab', () => {
    const shareUrl = buildAtlasShareUrl({countryIso2: 'JO', tab: 'military'});
    const parsed = parseAtlasShareUrl(shareUrl.split('?')[1] ?? '');
    expect(parsed.countryIso2).toBe('JO');
    expect(parsed.tab).toBe('military');
  });
});
