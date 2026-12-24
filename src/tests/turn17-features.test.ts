import {describe, expect, it} from 'vitest';
import {getNationalAnimalAndBird} from '@/lib/data/national-symbols';
import {normalizeOpenLibraryDocs} from '@/services/adapters/books.adapter';
import {parseDemographicsRows} from '@/services/adapters/demographics.adapter';

describe('Turn 17 features', () => {
  describe('getNationalAnimalAndBird', () => {
    it('returns localized Arabic and English entries for mapped countries', () => {
      const syAr = getNationalAnimalAndBird('sy', 'ar');
      expect(syAr.animal).toBe('الدب السوري البني');
      expect(syAr.bird).toBe('أبو منجل الأقرع الشمالي');

      const egEn = getNationalAnimalAndBird('EG', 'en');
      expect(egEn.animal).toBe('Steppe eagle');
      expect(egEn.bird).toBe('Steppe eagle');

      const usEn = getNationalAnimalAndBird('US', 'en');
      expect(usEn.animal).toBe('American bison');
      expect(usEn.bird).toBe('Bald eagle');
    });

    it('returns honest nulls for unmapped or empty ISO codes', () => {
      expect(getNationalAnimalAndBird('ZZ', 'ar')).toEqual({animal: null, bird: null});
      expect(getNationalAnimalAndBird('', 'en')).toEqual({animal: null, bird: null});
      expect(getNationalAnimalAndBird(null, 'ar')).toEqual({animal: null, bird: null});
    });
  });

  describe('normalizeOpenLibraryDocs', () => {
    it('deduplicates, builds cover URLs, and sorts books with covers first', () => {
      const result = normalizeOpenLibraryDocs([
        {key: '/works/OL1W', title: 'No Cover History', author_name: ['Author A'], first_publish_year: 1998},
        {key: '/works/OL2W', title: 'With Cover Guide', author_name: ['Author B'], first_publish_year: 2021, cover_i: 12345},
        {key: '/works/OL3W', title: 'with cover guide', author_name: ['Duplicate'], first_publish_year: 2022, cover_i: 999},
        {key: '/works/OL4W', title: '   ', author_name: ['Blank']},
      ]);

      expect(result).toHaveLength(2);
      expect(result[0].title).toBe('With Cover Guide');
      expect(result[0].coverUrl).toBe('https://covers.openlibrary.org/b/id/12345-M.jpg');
      expect(result[0].url).toBe('https://openlibrary.org/works/OL2W');
      expect(result[1].title).toBe('No Cover History');
      expect(result[1].coverUrl).toBeNull();
    });
  });

  describe('parseDemographicsRows', () => {
    it('picks the latest non-null value per indicator and handles nulls cleanly', () => {
      const snap = parseDemographicsRows([
        {indicator: {id: 'SP.URB.TOTL.IN.ZS'}, date: '2022', value: 56.1},
        {indicator: {id: 'SP.URB.TOTL.IN.ZS'}, date: '2023', value: 57.4},
        {indicator: {id: 'SP.URB.TOTL.IN.ZS'}, date: '2024', value: null},
        {indicator: {id: 'SP.POP.0014.TO.ZS'}, date: '2023', value: 30.2},
        {indicator: {id: 'SP.POP.1564.TO.ZS'}, date: '2023', value: 64.5},
        {indicator: {id: 'SP.POP.65UP.TO.ZS'}, date: '2023', value: 5.3},
        {indicator: {id: 'SP.POP.GROW'}, date: '2023', value: 1.8},
        {indicator: {id: 'SP.DYN.LE00.IN'}, date: '2022', value: 72.4},
        {indicator: {id: 'SP.DYN.TFRT.IN'}, date: '2022', value: null},
      ]);

      expect(snap.urbanPct).toBeCloseTo(57.4);
      expect(snap.youthPct).toBeCloseTo(30.2);
      expect(snap.workingAgePct).toBeCloseTo(64.5);
      expect(snap.seniorPct).toBeCloseTo(5.3);
      expect(snap.popGrowthPct).toBeCloseTo(1.8);
      expect(snap.lifeExpectancyYrs).toBeCloseTo(72.4);
      expect(snap.fertilityRate).toBeNull();
      expect(snap.year).toBe('2023');
    });
  });
});
