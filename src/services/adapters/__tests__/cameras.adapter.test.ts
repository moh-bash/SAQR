import {describe, expect, it} from 'vitest';
import {
  isCameraCountrySupported,
  normalizeDigitrafficCams,
  normalizeSingaporeCams,
  normalizeStreamGeoJson,
  normalizeTflJamCams,
} from '@/services/adapters/cameras.adapter';

describe('cameras.adapter', () => {
  it('identifies countries with verified open-source camera APIs', () => {
    expect(isCameraCountrySupported('US')).toBe(true);
    expect(isCameraCountrySupported('gb')).toBe(true);
    expect(isCameraCountrySupported('FI')).toBe(true);
    expect(isCameraCountrySupported('SG')).toBe(true);
    expect(isCameraCountrySupported('NO')).toBe(true);
    expect(isCameraCountrySupported('ZZ')).toBe(false);
    expect(isCameraCountrySupported(null)).toBe(false);
  });

  it('normalizes Live Environment Streams GeoJSON filtered by country', () => {
    const result = normalizeStreamGeoJson(
      {
        type: 'FeatureCollection',
        features: [
          {
            geometry: {type: 'Point', coordinates: [8.89, 50.05]},
            properties: {
              name: 'Hessen A3',
              url: 'https://verkehrsservice.hessen.de/syncdata/video/k3001.mp4',
              country_code: 'DE',
              url_type: 'mp4',
              status: 'active',
              last_verified: '2026-06-21T01:34:50Z',
              attribution: 'Hessen Mobil',
            },
          },
          {
            geometry: {type: 'Point', coordinates: [10.0, 59.0]},
            properties: {
              name: 'Norway E39',
              url: 'https://kamera.vegvesen.no/public/1029002_1/manifest.m3u8',
              country_code: 'NO',
              url_type: 'hls',
              status: 'active',
            },
          },
        ],
      },
      'NO',
    );
    expect(result).toHaveLength(1);
    expect(result[0].kind).toBe('hls');
    expect(result[0].countryCode).toBe('NO');
  });

  it('normalizes TfL JamCams keeping only available HTTPS cameras', () => {
    const cams = normalizeTflJamCams([
      {
        id: 'JamCams_00002.00865',
        commonName: 'A406 Billet',
        lat: 51.6,
        lon: -0.01,
        additionalProperties: [
          {key: 'available', value: 'true'},
          {key: 'imageUrl', value: 'https://s3-eu-west-1.amazonaws.com/jamcams.tfl.gov.uk/a.jpg'},
          {key: 'videoUrl', value: 'https://s3-eu-west-1.amazonaws.com/jamcams.tfl.gov.uk/a.mp4'},
        ],
      },
      {
        id: 'JamCams_offline',
        commonName: 'Offline Cam',
        lat: 51.5,
        lon: -0.1,
        additionalProperties: [{key: 'available', value: 'false'}],
      },
    ]);
    expect(cams).toHaveLength(1);
    expect(cams[0].kind).toBe('mp4');
    expect(cams[0].previewImageUrl).toContain('.jpg');
  });

  it('normalizes Digitraffic weathercams and Singapore traffic cameras', () => {
    const fi = normalizeDigitrafficCams({
      dataUpdatedTime: '2026-12-22T12:00:00Z',
      features: [
        {
          id: 'C01503',
          geometry: {coordinates: [23.99, 60.05, 0]},
          properties: {
            id: 'C01503',
            name: 'kt51_Inkoo',
            collectionStatus: 'GATHERING',
            presets: [{id: 'C0150301', inCollection: true}],
          },
        },
      ],
    });
    expect(fi).toHaveLength(1);
    expect(fi[0].streamUrl).toBe('https://weathercam.digitraffic.fi/C0150301.jpg');

    const sg = normalizeSingaporeCams({
      items: [
        {
          timestamp: '2026-12-22T20:00:00+08:00',
          cameras: [
            {
              camera_id: '2701',
              image: 'https://images.data.gov.sg/sample.jpg',
              location: {latitude: 1.44, longitude: 103.77},
            },
          ],
        },
      ],
    });
    expect(sg).toHaveLength(1);
    expect(sg[0].countryCode).toBe('SG');
  });
});
