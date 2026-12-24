import {describe, expect, it} from 'vitest';
import {buildVisaPolicyUrl, getTravelEssentials} from '@/lib/data/travel-essentials';
import {aggregateMonthlyClimate} from '@/services/adapters/climate.adapter';
import {
  buildYouTubeSearchLinks,
  normalizeArchiveDocs,
  normalizeCommonsVideoPages,
} from '@/services/adapters/videos.adapter';

describe('Turn 15 features', () => {
  describe('Travel Essentials helper', () => {
    it('returns verified plug types, voltage, and emergency numbers for known ISO-2 codes', () => {
      const sy = getTravelEssentials('sy');
      expect(sy).not.toBeNull();
      expect(sy?.plugTypes).toContain('C');
      expect(sy?.voltage).toBe('220V');
      expect(sy?.emergency.police).toBe('112');

      const us = getTravelEssentials('US');
      expect(us?.plugTypes).toEqual(['A', 'B']);
      expect(us?.voltage).toBe('120V');
      expect(us?.emergency.unified).toBe('911');

      const eg = getTravelEssentials('EG');
      expect(eg?.emergency.ambulance).toBe('123');

      const gb = getTravelEssentials('GB');
      expect(gb?.plugTypes).toEqual(['G']);
    });

    it('returns null honestly for unmapped or empty ISO-2 codes', () => {
      expect(getTravelEssentials('ZZ')).toBeNull();
      expect(getTravelEssentials('')).toBeNull();
      expect(getTravelEssentials(null)).toBeNull();
    });

    it('builds Wikipedia visa policy URLs safely', () => {
      expect(buildVisaPolicyUrl('United Kingdom')).toBe(
        'https://en.wikipedia.org/wiki/Visa_policy_of_United_Kingdom',
      );
      expect(buildVisaPolicyUrl('Syria')).toBe(
        'https://en.wikipedia.org/wiki/Visa_policy_of_Syria',
      );
    });
  });

  describe('Videos adapter helpers', () => {
    it('builds 5 smart YouTube search links in Arabic and English without API keys', () => {
      const ar = buildYouTubeSearchLinks('سوريا', 'ar');
      expect(ar).toHaveLength(5);
      expect(ar.every((l) => l.url.startsWith('https://www.youtube.com/results?search_query='))).toBe(true);
      expect(ar.some((l) => l.labelAr.includes('جولة'))).toBe(true);

      const en = buildYouTubeSearchLinks('Syria', 'en');
      expect(en).toHaveLength(5);
      expect(en.every((l) => decodeURIComponent(l.url).includes('Syria'))).toBe(true);
    });

    it('normalizes Internet Archive docs with deduplication and embed URLs', () => {
      const items = normalizeArchiveDocs([
        {
          identifier: 'damascus_doc_1965',
          title: ['Damascus Old City'],
          description: '<p>Historic <b>documentary</b> footage.</p>',
          year: 1965,
          downloads: 4200,
        },
        {
          identifier: 'damascus_doc_1965',
          title: 'Duplicate Entry',
        },
      ]);
      expect(items).toHaveLength(1);
      expect(items[0].source).toBe('archive');
      expect(items[0].embedUrl).toBe('https://archive.org/embed/damascus_doc_1965');
      expect(items[0].thumbnailUrl).toBe('https://archive.org/services/img/damascus_doc_1965');
      expect(items[0].description).toBe('Historic documentary footage.');
      expect(items[0].year).toBe('1965');
      expect(items[0].downloads).toBe(4200);
    });

    it('filters Wikimedia Commons pages strictly to playable video files', () => {
      const items = normalizeCommonsVideoPages({
        '101': {
          pageid: 101,
          title: 'File:Aleppo_Citadel_Drone.webm',
          imageinfo: [
            {
              url: 'https://upload.wikimedia.org/wikipedia/commons/a/ab/Aleppo_Citadel_Drone.webm',
              thumburl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/Aleppo.jpg',
              mime: 'video/webm',
              descriptionurl: 'https://commons.wikimedia.org/wiki/File:Aleppo_Citadel_Drone.webm',
              extmetadata: {
                LicenseShortName: {value: 'CC BY-SA 4.0'},
                ImageDescription: {value: '<span>Aerial clip</span> of Aleppo'},
                DateTimeOriginal: {value: '2022-05-10'},
              },
            },
          ],
        },
        '102': {
          pageid: 102,
          title: 'File:Static_Photo.jpg',
          imageinfo: [
            {
              url: 'https://upload.wikimedia.org/wikipedia/commons/c/cd/Static_Photo.jpg',
              mime: 'image/jpeg',
            },
          ],
        },
      });
      expect(items).toHaveLength(1);
      expect(items[0].source).toBe('wikimedia');
      expect(items[0].title).toBe('Aleppo Citadel Drone');
      expect(items[0].description).toBe('Aerial clip of Aleppo');
      expect(items[0].year).toBe('2022');
      expect(items[0].license).toBe('CC BY-SA 4.0');
    });
  });

  describe('Monthly climate aggregation', () => {
    it('aggregates daily archive temperatures & precipitation into 12 months and marks best months', () => {
      const time: string[] = [];
      const temperature_2m_max: Array<number | null> = [];
      const temperature_2m_min: Array<number | null> = [];
      const precipitation_sum: Array<number | null> = [];

      // Create 2 synthetic days per month with spring/autumn in comfort band
      const profiles = [
        [10, 2, 30], // Jan cold/wet
        [12, 3, 25], // Feb
        [17, 7, 15], // Mar
        [24, 12, 8], // Apr ideal
        [27, 15, 4], // May ideal
        [34, 20, 0], // Jun hot
        [39, 24, 0], // Jul very hot
        [38, 23, 0], // Aug very hot
        [31, 18, 2], // Sep warm
        [26, 14, 5], // Oct ideal
        [18, 9, 12], // Nov
        [11, 3, 28], // Dec cold/wet
      ];

      profiles.forEach(([maxT, minT, rain], idx) => {
        const mm = String(idx + 1).padStart(2, '0');
        time.push(`2025-${mm}-01`, `2025-${mm}-15`);
        temperature_2m_max.push(maxT, maxT);
        temperature_2m_min.push(minT, minT);
        precipitation_sum.push(rain, rain);
      });

      const result = aggregateMonthlyClimate({
        time,
        temperature_2m_max,
        temperature_2m_min,
        precipitation_sum,
      });

      expect(result).toHaveLength(12);
      expect(result[3].month).toBe(4);
      expect(result[3].avgMaxC).toBe(24);
      expect(result[3].totalPrecipMm).toBe(16);
      expect(result[3].isBestMonth).toBe(true); // April
      expect(result[4].isBestMonth).toBe(true); // May
      expect(result[9].isBestMonth).toBe(true); // October
      expect(result[6].isBestMonth).toBe(false); // July (too hot)
    });
  });
});
