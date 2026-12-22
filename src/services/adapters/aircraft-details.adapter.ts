import {z} from 'zod';
import {fetchPublicJson} from '@/services/api/http-client';
import type {AircraftEnrichment, AirportWaypoint} from '@/types/atlas';

const AirportSchema = z.object({
  country_iso_name: z.string().nullish(),
  country_name: z.string().nullish(),
  iata_code: z.string().nullish(),
  icao_code: z.string().nullish(),
  latitude: z.number().nullish(),
  longitude: z.number().nullish(),
  municipality: z.string().nullish(),
  name: z.string().nullish(),
});

const CallsignResponseSchema = z.object({
  response: z.object({
    flightroute: z
      .object({
        callsign: z.string().nullish(),
        airline: z
          .object({
            name: z.string().nullish(),
            country: z.string().nullish(),
          })
          .nullish(),
        origin: AirportSchema.nullish(),
        destination: AirportSchema.nullish(),
      })
      .nullish(),
  }),
});

const AircraftMetaResponseSchema = z.object({
  response: z.object({
    aircraft: z
      .object({
        type: z.string().nullish(),
        icao_type: z.string().nullish(),
        manufacturer: z.string().nullish(),
        registration: z.string().nullish(),
        registered_owner: z.string().nullish(),
        registered_owner_country_name: z.string().nullish(),
        url_photo_thumbnail: z.string().nullish(),
        url_photo: z.string().nullish(),
      })
      .nullish(),
  }),
});

function toWaypoint(raw: z.infer<typeof AirportSchema> | null | undefined): AirportWaypoint | null {
  if (!raw || typeof raw.latitude !== 'number' || typeof raw.longitude !== 'number') {
    return null;
  }
  return {
    name: raw.name ?? raw.iata_code ?? raw.icao_code ?? 'Airport',
    iata: raw.iata_code ?? '',
    icao: raw.icao_code ?? '',
    municipality: raw.municipality ?? '',
    country: raw.country_name ?? '',
    countryIso: raw.country_iso_name ?? '',
    lat: raw.latitude,
    lon: raw.longitude,
  };
}

/**
 * Enriches a selected live aircraft with real origin airport, destination airport,
 * airline, aircraft model, manufacturer, registration, and photo via CORS-open api.adsbdb.com.
 */
export async function fetchAircraftEnrichment(
  hex: string,
  callsign: string,
  signal?: AbortSignal,
): Promise<AircraftEnrichment> {
  const cleanCallsign = callsign.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  const cleanHex = hex.trim().toLowerCase().replace(/[^a-f0-9]/g, '');

  const [routeResult, metaResult] = await Promise.allSettled([
    cleanCallsign && cleanCallsign !== cleanHex.toUpperCase()
      ? fetchPublicJson({
          sourceId: 'adsbdb-route',
          url: `https://api.adsbdb.com/v0/callsign/${encodeURIComponent(cleanCallsign)}`,
          schema: CallsignResponseSchema,
          timeoutMs: 8_000,
          signal,
        })
      : Promise.resolve(null),
    cleanHex
      ? fetchPublicJson({
          sourceId: 'adsbdb-aircraft',
          url: `https://api.adsbdb.com/v0/aircraft/${encodeURIComponent(cleanHex)}`,
          schema: AircraftMetaResponseSchema,
          timeoutMs: 8_000,
          signal,
        })
      : Promise.resolve(null),
  ]);

  const route =
    routeResult.status === 'fulfilled' ? routeResult.value?.response.flightroute ?? null : null;
  const meta =
    metaResult.status === 'fulfilled' ? metaResult.value?.response.aircraft ?? null : null;

  return {
    airlineName: route?.airline?.name ?? null,
    airlineCountry: route?.airline?.country ?? null,
    origin: toWaypoint(route?.origin),
    destination: toWaypoint(route?.destination),
    aircraftModel: meta?.type ?? meta?.icao_type ?? null,
    manufacturer: meta?.manufacturer ?? null,
    registration: meta?.registration ?? null,
    registeredOwner: meta?.registered_owner ?? null,
    ownerCountry: meta?.registered_owner_country_name ?? null,
    photoThumbnailUrl: meta?.url_photo_thumbnail ?? meta?.url_photo ?? null,
  };
}
