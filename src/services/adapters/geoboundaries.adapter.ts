import {z} from 'zod';
import {fetchPublicJson} from '@/services/api/http-client';
import {DataSourceRequestError} from '@/lib/utils/errors';

const GeoBoundaryMetaSchema = z.object({
  boundaryID: z.string().nullish(),
  boundaryName: z.string().nullish(),
  boundaryISO: z.string().nullish(),
  boundaryType: z.string().nullish(),
  boundaryYearRepresented: z.union([z.string(), z.number()]).nullish(),
  boundaryLicense: z.string().nullish(),
  gjDownloadURL: z.string().nullish(),
  simplifiedGeometryGeoJSON: z.string().nullish(),
});

const GeoBoundaryFeatureSchema = z.object({
  type: z.literal('Feature'),
  properties: z.record(z.string(), z.unknown()).nullish(),
  geometry: z.object({
    type: z.string(),
    coordinates: z.unknown(),
  }),
});

const GeoBoundaryCollectionSchema = z.object({
  type: z.literal('FeatureCollection'),
  features: z.array(GeoBoundaryFeatureSchema),
});

export interface AdminBoundaryCollection {
  iso3: string;
  boundaryName: string;
  license: string | null;
  year: string | null;
  count: number;
  geojson: GeoJSON.FeatureCollection;
}

async function fetchJsonWithCorsFallback<T>(
  url: string,
  schema: z.ZodType<T>,
  timeoutMs: number,
  signal?: AbortSignal,
): Promise<T> {
  try {
    return await fetchPublicJson({
      sourceId: 'geoboundaries',
      url,
      schema,
      timeoutMs,
      signal,
    });
  } catch (err) {
    if (err instanceof DataSourceRequestError && err.info.code === 'CORS_BLOCKED') {
      const relayUrl = `https://api.allorigins.win/raw?url=${encodeURIComponent(url)}`;
      return fetchPublicJson({
        sourceId: 'geoboundaries',
        url: relayUrl,
        schema,
        timeoutMs: timeoutMs + 5000,
        signal,
      });
    }
    throw err;
  }
}

export async function fetchAdminBoundariesAdm1(
  iso3: string,
  signal?: AbortSignal,
): Promise<AdminBoundaryCollection> {
  const code = iso3.trim().toUpperCase();
  const metaUrl = `https://www.geoboundaries.org/api/current/gbOpen/${encodeURIComponent(code)}/ADM1/`;
  const meta = await fetchJsonWithCorsFallback(metaUrl, GeoBoundaryMetaSchema, 12_000, signal);

  const geojsonUrl = meta.simplifiedGeometryGeoJSON || meta.gjDownloadURL;
  if (!geojsonUrl || !/^https?:\/\//i.test(geojsonUrl)) {
    throw new Error(`No ADM1 GeoJSON URL returned for ${code}`);
  }

  const raw = await fetchJsonWithCorsFallback(
    geojsonUrl,
    GeoBoundaryCollectionSchema,
    25_000,
    signal,
  );

  const features: GeoJSON.Feature[] = raw.features
    .filter((f) => f.geometry && (f.geometry.type === 'Polygon' || f.geometry.type === 'MultiPolygon'))
    .map((f, idx) => {
      const props = (f.properties ?? {}) as Record<string, unknown>;
      const rawName =
        (typeof props.shapeName === 'string' && props.shapeName) ||
        (typeof props.NAME_1 === 'string' && props.NAME_1) ||
        (typeof props.name === 'string' && props.name) ||
        `Region ${idx + 1}`;
      return {
        type: 'Feature',
        properties: {
          ...props,
          shapeID:
            typeof props.shapeID === 'string' && props.shapeID.trim()
              ? props.shapeID.trim()
              : `${code}-ADM1-${idx + 1}`,
          shapeName: rawName.trim(),
          shapeISO: typeof props.shapeISO === 'string' ? props.shapeISO : '',
        },
        geometry: f.geometry as GeoJSON.Geometry,
      };
    });

  return {
    iso3: code,
    boundaryName: meta.boundaryName ?? code,
    license: meta.boundaryLicense ?? null,
    year: meta.boundaryYearRepresented != null ? String(meta.boundaryYearRepresented) : null,
    count: features.length,
    geojson: {
      type: 'FeatureCollection',
      features,
    },
  };
}
