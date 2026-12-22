import {afterEach, describe, expect, it, vi} from 'vitest';
import {fetchLiveAircraftAround} from '@/services/adapters/aircraft.adapter';

describe('fetchLiveAircraftAround', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('normalizes live ADS-B aircraft and falls back to CORS relay when direct fetch fails', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockRejectedValueOnce(new TypeError('CORS blocked'))
      .mockRejectedValueOnce(new TypeError('CORS blocked'))
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            ac: [
              {
                hex: '4d24b5',
                flight: 'WMT1CB  ',
                lat: 31.66,
                lon: 29.17,
                alt_baro: 38050,
                gs: 379.9,
                track: 305.5,
                squawk: '7304',
                t: 'A21N',
                r: '9H-WDU',
              },
              {
                hex: '000000',
                // missing lat/lon should be filtered out
              },
            ],
          }),
          {status: 200, headers: {'Content-Type': 'application/json'}},
        ),
      );

    const results = await fetchLiveAircraftAround(30, 31, 250);
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(String(fetchMock.mock.calls[2][0])).toContain('api.allorigins.win/raw?url=');
    expect(results).toHaveLength(1);
    expect(results[0]).toMatchObject({
      hex: '4d24b5',
      callsign: 'WMT1CB',
      lat: 31.66,
      lon: 29.17,
      altitudeFt: 38050,
      groundSpeedKt: 380,
      source: 'adsb.fi',
    });
  });
});
