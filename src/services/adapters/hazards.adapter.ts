import {z} from 'zod';
import {fetchPublicJson} from '@/services/api/http-client';
import type {EarthquakeEvent, NaturalDisasterEvent} from '@/types/atlas';

const UsgsSchema = z.object({
  features: z.array(
    z.object({
      id: z.string(),
      properties: z.object({
        mag: z.number().nullish(),
        place: z.string().nullish(),
        time: z.number().nullish(),
        url: z.string().nullish(),
        tsunami: z.number().nullish(),
        alert: z.string().nullish(),
      }),
      geometry: z
        .object({
          coordinates: z.array(z.number()),
        })
        .nullish(),
    }),
  ),
});

const EonetSchema = z.object({
  events: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      link: z.string().nullish(),
      categories: z.array(
        z.object({
          id: z.string(),
          title: z.string(),
        }),
      ),
      geometry: z.array(
        z.object({
          date: z.string(),
          type: z.string(),
          coordinates: z.unknown(),
        }),
      ),
    }),
  ),
});

export async function fetchUsgsEarthquakes(signal?: AbortSignal): Promise<EarthquakeEvent[]> {
  const data = await fetchPublicJson({
    sourceId: 'usgs-earthquakes',
    url: 'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/all_day.geojson',
    schema: UsgsSchema,
    timeoutMs: 12_000,
    signal,
  });

  const events: EarthquakeEvent[] = [];
  for (const f of data.features) {
    const coords = f.geometry?.coordinates;
    if (!coords || coords.length < 2) continue;
    const [lon, lat, depthKm = 0] = coords;
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;
    const mag = typeof f.properties.mag === 'number' && Number.isFinite(f.properties.mag) ? f.properties.mag : 0;
    events.push({
      id: f.id,
      magnitude: mag,
      place: f.properties.place ?? 'Unknown location',
      time: f.properties.time ?? Date.now(),
      depthKm: Number.isFinite(depthKm) ? depthKm : 0,
      lat,
      lon,
      url: f.properties.url ?? `https://earthquake.usgs.gov/earthquakes/eventpage/${encodeURIComponent(f.id)}`,
      tsunami: f.properties.tsunami === 1,
      alert: f.properties.alert ?? null,
    });
  }

  return events.sort((a, b) => b.magnitude - a.magnitude);
}

function extractPointCoords(raw: unknown): [number, number] | null {
  if (!Array.isArray(raw) || raw.length === 0) return null;
  if (typeof raw[0] === 'number' && typeof raw[1] === 'number') {
    const [lon, lat] = raw;
    if (Number.isFinite(lon) && Number.isFinite(lat)) return [lon, lat];
    return null;
  }
  if (Array.isArray(raw[0])) {
    return extractPointCoords(raw[0]);
  }
  return null;
}

export async function fetchNasaEonetEvents(signal?: AbortSignal): Promise<NaturalDisasterEvent[]> {
  const data = await fetchPublicJson({
    sourceId: 'nasa-eonet',
    url: 'https://eonet.gsfc.nasa.gov/api/v3/events?status=open&limit=40',
    schema: EonetSchema,
    timeoutMs: 12_000,
    signal,
  });

  const events: NaturalDisasterEvent[] = [];
  for (const ev of data.events) {
    const latest = ev.geometry[ev.geometry.length - 1];
    if (!latest) continue;
    const point = extractPointCoords(latest.coordinates);
    if (!point) continue;
    const [lon, lat] = point;
    const cat = ev.categories[0] ?? {id: 'other', title: 'Natural Event'};
    events.push({
      id: ev.id,
      title: ev.title,
      categoryId: cat.id,
      categoryTitle: cat.title,
      date: latest.date,
      lat,
      lon,
      url: ev.link ?? 'https://eonet.gsfc.nasa.gov/',
    });
  }
  return events;
}
