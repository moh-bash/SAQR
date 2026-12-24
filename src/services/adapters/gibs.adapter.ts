import type {GibsFrame, GibsLayerMode} from '@/types/atlas';

export interface GibsLayerSpec {
  id: GibsLayerMode;
  layerName: string;
  tileMatrixSet: string;
  ext: 'jpg' | 'png';
  maxzoom: number;
  labelEn: string;
  labelAr: string;
  shortEn: string;
  shortAr: string;
  descriptionEn: string;
  descriptionAr: string;
}

export const GIBS_LAYER_SPECS: Record<GibsLayerMode, GibsLayerSpec> = {
  ndvi: {
    id: 'ndvi',
    layerName: 'MODIS_Terra_NDVI_8Day',
    tileMatrixSet: 'GoogleMapsCompatible_Level9',
    ext: 'png',
    maxzoom: 9,
    labelEn: 'Vegetation (NDVI)',
    labelAr: 'الغطاء النباتي (NDVI)',
    shortEn: 'Vegetation',
    shortAr: 'نباتي',
    descriptionEn: 'Seasonal green vegetation density (8-day Terra composite).',
    descriptionAr: 'كثافة الغطاء النباتي الموسمي (مركّب MODIS Terra كل 8 أيام).',
  },
  snow: {
    id: 'snow',
    layerName: 'MODIS_Terra_Snow_Cover',
    tileMatrixSet: 'GoogleMapsCompatible_Level8',
    ext: 'png',
    maxzoom: 8,
    labelEn: 'Snow Cover',
    labelAr: 'الغطاء الثلجي',
    shortEn: 'Snow',
    shortAr: 'ثلجي',
    descriptionEn: 'Global seasonal snow and ice extent from NASA Terra.',
    descriptionAr: 'امتداد الغطاء الثلجي والجليدي الموسمي من قمر Terra.',
  },
  truecolor: {
    id: 'truecolor',
    layerName: 'MODIS_Terra_CorrectedReflectance_TrueColor',
    tileMatrixSet: 'GoogleMapsCompatible_Level9',
    ext: 'jpg',
    maxzoom: 9,
    labelEn: 'True Color Satellite',
    labelAr: 'صور فضائية حقيقية',
    shortEn: 'True Color',
    shortAr: 'حقيقية',
    descriptionEn: 'Natural-color daily orbital imagery without API keys.',
    descriptionAr: 'صور مدارية بألوان طبيعية بدون أي مفتاح API.',
  },
  sst: {
    id: 'sst',
    layerName: 'GHRSST_L4_MUR_Sea_Surface_Temperature',
    tileMatrixSet: 'GoogleMapsCompatible_Level7',
    ext: 'png',
    maxzoom: 7,
    labelEn: 'Sea Surface Temp (SST)',
    labelAr: 'حرارة سطح البحر (SST)',
    shortEn: 'Sea Temp',
    shortAr: 'حرارة البحر',
    descriptionEn: 'Global ocean surface temperature anomalies from NASA GHRSST.',
    descriptionAr: 'توزيع درجات حرارة سطح البحار والمحيطات عالمياً.',
  },
  dust: {
    id: 'dust',
    layerName: 'MODIS_Combined_Value_Added_AOD',
    tileMatrixSet: 'GoogleMapsCompatible_Level6',
    ext: 'png',
    maxzoom: 6,
    labelEn: 'Dust & Aerosol (AOD)',
    labelAr: 'الغبار والهباء الجوي',
    shortEn: 'Dust',
    shortAr: 'غبار',
    descriptionEn: 'Atmospheric dust and aerosol optical depth from MODIS.',
    descriptionAr: 'كثافة الغبار والعوالق الجوية من قمر MODIS.',
  },
  cloud: {
    id: 'cloud',
    layerName: 'MODIS_Terra_Cloud_Fraction_Day',
    tileMatrixSet: 'GoogleMapsCompatible_Level6',
    ext: 'png',
    maxzoom: 6,
    labelEn: 'Cloud Cover Fraction',
    labelAr: 'الغطاء السحابي',
    shortEn: 'Clouds',
    shortAr: 'سحب',
    descriptionEn: 'Daytime global cloud cover fraction from NASA Terra.',
    descriptionAr: 'نسبة الغطاء السحابي النهاري العالمي من NASA Terra.',
  },
};

export function buildGibsTileUrl(spec: GibsLayerSpec, isoDate: string): string {
  return `https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/${spec.layerName}/default/${isoDate}/${spec.tileMatrixSet}/{z}/{y}/{x}.${spec.ext}`;
}

/**
 * Generates an ordered list of monthly historical frames ending at a safe lagging date
 * (~14 days before referenceDate) so NASA GIBS composites are guaranteed to exist.
 */
export function buildGibsMonthlyFrames(
  mode: GibsLayerMode,
  monthsBack = 12,
  referenceDate: Date = new Date(),
): GibsFrame[] {
  const spec = GIBS_LAYER_SPECS[mode];
  const safeEnd = new Date(
    Date.UTC(referenceDate.getUTCFullYear(), referenceDate.getUTCMonth(), referenceDate.getUTCDate() - 14),
  );
  const frames: GibsFrame[] = [];

  for (let i = monthsBack - 1; i >= 0; i--) {
    const d = new Date(Date.UTC(safeEnd.getUTCFullYear(), safeEnd.getUTCMonth() - i, 15));
    // Clamp last frame to safeEnd so we never ask for a future date
    const clamped = d.getTime() > safeEnd.getTime() ? safeEnd : d;
    const yyyy = clamped.getUTCFullYear();
    const mm = String(clamped.getUTCMonth() + 1).padStart(2, '0');
    const dd = String(clamped.getUTCDate()).padStart(2, '0');
    const isoDate = `${yyyy}-${mm}-${dd}`;

    const labelEn = clamped.toLocaleDateString('en-US', {
      month: 'short',
      year: 'numeric',
      timeZone: 'UTC',
    });
    const labelAr = clamped.toLocaleDateString('ar-EG', {
      month: 'short',
      year: 'numeric',
      timeZone: 'UTC',
    });

    frames.push({
      id: `${mode}-${isoDate}`,
      mode,
      date: isoDate,
      labelEn,
      labelAr,
      tileUrl: buildGibsTileUrl(spec, isoDate),
      maxzoom: spec.maxzoom,
    });
  }

  return frames;
}
