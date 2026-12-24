import {describe, expect, it} from 'vitest';
import {
  parseMealDetailRecord,
  resolveMealAreaForCountry,
} from '@/services/adapters/food.adapter';
import {
  normalizeGdeltArticles,
  parseGdeltSeenDate,
} from '@/services/adapters/news.adapter';
import {useAtlasStore} from '@/store/useAtlasStore';

describe('GDELT DOC 2.0 news adapter', () => {
  it('parses GDELT seendate timestamps into ISO-8601 strings', () => {
    expect(parseGdeltSeenDate('20261224T083015Z')).toBe('2026-12-24T08:30:15Z');
    expect(parseGdeltSeenDate('')).toBe('');
    expect(parseGdeltSeenDate('not-a-date')).toBe('');
  });

  it('normalizes articles, deduplicates URLs, and keeps safe https thumbnails', () => {
    const items = normalizeGdeltArticles(
      [
        {
          url: 'https://example.com/story-1',
          title: 'Breaking <b>Story</b> &amp; Update',
          domain: 'www.example.com',
          seendate: '20261224T100000Z',
          socialimage: 'https://cdn.example.com/img.jpg',
          sourcecountry: 'Syria',
        },
        {
          url: 'https://example.com/story-1',
          title: 'Duplicate',
        },
        {
          url: 'https://example.com/story-2',
          title: 'No HTTPS Image',
          socialimage: 'http://insecure.example.com/img.jpg',
        },
      ],
      'en',
    );

    expect(items).toHaveLength(2);
    expect(items[0].title).toBe('Breaking Story & Update');
    expect(items[0].sourceName).toBe('example.com');
    expect(items[0].imageUrl).toBe('https://cdn.example.com/img.jpg');
    expect(items[0].snippet).toBe('Syria');
    expect(items[1].imageUrl).toBeNull();
  });
});

describe('TheMealDB food adapter', () => {
  it('resolves exact area match and labeled regional fallback', () => {
    const areas = ['American', 'Egyptian', 'Italian', 'Japanese', 'Moroccan', 'Turkish'];

    expect(
      resolveMealAreaForCountry(
        {cca2: 'EG', demonym: 'Egyptian', region: 'Africa', subregion: 'Northern Africa'},
        areas,
      ),
    ).toEqual({area: 'Egyptian', isFallback: false});

    expect(
      resolveMealAreaForCountry(
        {cca2: 'SY', demonym: 'Syrian', region: 'Asia', subregion: 'Western Asia'},
        areas,
      ),
    ).toEqual({area: 'Egyptian', isFallback: true});
  });

  it('pairs strIngredient1..20 with strMeasure1..20 and skips blanks', () => {
    const detail = parseMealDetailRecord({
      idMeal: '52940',
      strMeal: 'Koshari',
      strCategory: 'Vegetarian',
      strArea: 'Egyptian',
      strInstructions: 'Cook lentils and rice.',
      strMealThumb: 'https://www.themealdb.com/images/media/meals/kos.jpg',
      strYoutube: 'https://www.youtube.com/watch?v=abc',
      strTags: 'Vegan,Traditional',
      strIngredient1: 'Brown Lentils',
      strMeasure1: '1 cup',
      strIngredient2: 'Rice',
      strMeasure2: '1 cup',
      strIngredient3: '   ',
      strMeasure3: '',
    });

    expect(detail).not.toBeNull();
    expect(detail?.ingredients).toEqual([
      {name: 'Brown Lentils', measure: '1 cup'},
      {name: 'Rice', measure: '1 cup'},
    ]);
    expect(detail?.tags).toEqual(['Vegan', 'Traditional']);
    expect(detail?.youtubeUrl).toBe('https://www.youtube.com/watch?v=abc');
  });
});

describe('useAtlasStore drawMode & adminBoundaries', () => {
  it('keeps drawMode and measureMode mutually exclusive and toggles adminBoundaries', () => {
    const store = useAtlasStore.getState();
    store.setMeasureMode(true);
    expect(useAtlasStore.getState().measureMode).toBe(true);
    expect(useAtlasStore.getState().drawMode).toBe(false);

    store.toggleDrawMode();
    expect(useAtlasStore.getState().drawMode).toBe(true);
    expect(useAtlasStore.getState().measureMode).toBe(false);

    store.setMeasureMode(true);
    expect(useAtlasStore.getState().measureMode).toBe(true);
    expect(useAtlasStore.getState().drawMode).toBe(false);

    const prevAdm = useAtlasStore.getState().layers.adminBoundaries;
    store.toggleLayer('adminBoundaries');
    expect(useAtlasStore.getState().layers.adminBoundaries).toBe(!prevAdm);
  });
});
