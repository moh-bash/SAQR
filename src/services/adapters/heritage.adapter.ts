import {z} from 'zod';
import {fetchPublicJson} from '@/services/api/http-client';
import type {BiodiversitySighting, HeritageSite} from '@/types/atlas';

const UnescoRecordSchema = z.object({
  id_no: z.union([z.string(), z.number()]).nullish(),
  name_en: z.string().nullish(),
  name_ar: z.string().nullish(),
  short_description_en: z.string().nullish(),
  short_description_ar: z.string().nullish(),
  category: z.string().nullish(),
  date_inscribed: z.union([z.string(), z.number()]).nullish(),
  danger: z.union([z.string(), z.boolean()]).nullish(),
  iso_codes: z.array(z.string()).nullish(),
  main_image_url: z.string().nullish(),
  geo_point_2d: z
    .object({
      lon: z.number(),
      lat: z.number(),
    })
    .nullish(),
});

const GbifResponseSchema = z.object({
  results: z.array(
    z.object({
      key: z.number(),
      species: z.string().nullish(),
      scientificName: z.string().nullish(),
      vernacularName: z.string().nullish(),
      kingdom: z.string().nullish(),
      country: z.string().nullish(),
      eventDate: z.string().nullish(),
      decimalLatitude: z.number().nullish(),
      decimalLongitude: z.number().nullish(),
    }),
  ),
});

export async function fetchUnescoHeritageSites(signal?: AbortSignal): Promise<HeritageSite[]> {
  const url =
    'https://data.unesco.org/api/explore/v2.1/catalog/datasets/whc001/exports/json?select=id_no,name_en,name_ar,short_description_en,short_description_ar,category,date_inscribed,danger,iso_codes,main_image_url,geo_point_2d';
  const rows = await fetchPublicJson({
    sourceId: 'unesco-whc',
    url,
    schema: z.array(UnescoRecordSchema),
    timeoutMs: 20_000,
    signal,
  });

  const sites: HeritageSite[] = [];
  for (const r of rows) {
    const pt = r.geo_point_2d;
    if (!pt || !Number.isFinite(pt.lat) || !Number.isFinite(pt.lon)) continue;
    const id = r.id_no ? String(r.id_no) : `${pt.lat.toFixed(2)}-${pt.lon.toFixed(2)}`;
    const nameEn = r.name_en?.trim();
    if (!nameEn) continue;
    const isDanger = r.danger === true || String(r.danger).toLowerCase() === 'true';

    sites.push({
      id,
      nameEn,
      nameAr: r.name_ar?.trim() || null,
      descriptionEn: r.short_description_en?.trim() || null,
      descriptionAr: r.short_description_ar?.trim() || null,
      category: r.category?.trim() || 'Cultural',
      dateInscribed: r.date_inscribed ? String(r.date_inscribed) : null,
      danger: isDanger,
      isoCodes: (r.iso_codes ?? []).map((c) => c.toUpperCase()),
      imageUrl: r.main_image_url?.startsWith('https://') ? r.main_image_url : null,
      url: `https://whc.unesco.org/en/list/${encodeURIComponent(id)}/`,
      lat: pt.lat,
      lon: pt.lon,
    });
  }

  return sites;
}

export async function fetchGbifBiodiversity(
  signal?: AbortSignal,
): Promise<BiodiversitySighting[]> {
  const data = await fetchPublicJson({
    sourceId: 'gbif-biodiversity',
    url: 'https://api.gbif.org/v1/occurrence/search?hasCoordinate=true&hasGeospatialIssue=false&limit=180&year=2025,2026',
    schema: GbifResponseSchema,
    timeoutMs: 12_000,
    signal,
  });

  const sightings: BiodiversitySighting[] = [];
  for (const r of data.results) {
    if (
      typeof r.decimalLatitude !== 'number' ||
      typeof r.decimalLongitude !== 'number' ||
      !Number.isFinite(r.decimalLatitude) ||
      !Number.isFinite(r.decimalLongitude)
    ) {
      continue;
    }
    const species = r.species?.trim() || r.scientificName?.trim();
    if (!species) continue;
    sightings.push({
      id: String(r.key),
      species,
      vernacularName: r.vernacularName?.trim() || null,
      kingdom: r.kingdom?.trim() || null,
      country: r.country?.trim() || null,
      eventDate: r.eventDate?.slice(0, 10) || null,
      lat: r.decimalLatitude,
      lon: r.decimalLongitude,
      url: `https://www.gbif.org/occurrence/${r.key}`,
    });
  }

  return sightings;
}
