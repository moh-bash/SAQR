import {afterEach, describe, expect, it, vi} from 'vitest';
import {fetchAllCountries} from '@/services/adapters/rest-countries.adapter';

describe('fetchAllCountries', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('handles null fields such as Kosovo independent: null and merges World Bank population', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify([
            {
              name: {common: 'Egypt', official: 'Arab Republic of Egypt'},
              translations: {ara: {common: 'مصر', official: 'جمهورية مصر العربية'}},
              cca2: 'EG',
              cca3: 'EGY',
              ccn3: '818',
              independent: true,
              unMember: true,
              landlocked: false,
              capital: ['Cairo'],
              region: 'Africa',
              subregion: 'Northern Africa',
              area: 1002450,
              latlng: [27, 30],
              borders: ['LBY', 'SDN'],
              currencies: {EGP: {name: 'Egyptian pound', symbol: '£'}},
              languages: {ara: 'Arabic'},
              idd: {root: '+2', suffixes: ['0']},
              tld: ['.eg'],
            },
            {
              name: {common: 'Kosovo', official: 'Republic of Kosovo'},
              translations: {ara: {common: 'كوسوفو'}},
              cca2: 'XK',
              cca3: 'UNK',
              ccn3: '',
              independent: null,
              unMember: false,
              landlocked: true,
              capital: ['Pristina'],
              region: 'Europe',
              area: 10908,
              latlng: [42.67, 21.17],
            },
          ]),
          {status: 200, headers: {'Content-Type': 'application/json'}},
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify([
            {page: 1},
            [{countryiso3code: 'EGY', country: {id: 'EG'}, value: 114535772}],
          ]),
          {status: 200, headers: {'Content-Type': 'application/json'}},
        ),
      );

    const countries = await fetchAllCountries();
    expect(countries).toHaveLength(2);
    const egypt = countries.find((c) => c.cca2 === 'EG');
    const kosovo = countries.find((c) => c.cca2 === 'XK');

    expect(egypt?.ccn3).toBe('818');
    expect(egypt?.nameArabic).toBe('مصر');
    expect(egypt?.population).toBe(114535772);
    expect(egypt?.callingCodes).toEqual(['+20']);
    expect(egypt?.flagPng).toBe('https://flagcdn.com/w160/eg.png');

    expect(kosovo?.independent).toBe(false);
    expect(kosovo?.landlocked).toBe(true);
  });
});
