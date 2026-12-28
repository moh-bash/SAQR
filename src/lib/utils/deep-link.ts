import type {AtlasLayerId, InspectorPanelTab, MapProjectionMode} from '@/types/atlas';

const VALID_TABS = new Set<InspectorPanelTab>([
  'info',
  'weather',
  'prayer',
  'onthisday',
  'travel',
  'economy',
  'military',
  'books',
  'heritage',
  'infra',
  'food',
  'videos',
  'news',
  'radio',
  'cameras',
]);

const VALID_LAYERS = new Set<AtlasLayerId>([
  'boundaries',
  'terminator',
  'radar',
  'wind',
  'aircraft',
  'ships',
  'radio',
  'cameras',
  'earthquakes',
  'disasters',
  'airports',
  'ports',
  'satellites',
  'cables',
  'powerPlants',
  'heritage',
  'biodiversity',
  'satelliteImagery',
  'adminBoundaries',
  'labels',
]);

export interface AtlasShareParams {
  countryIso2?: string | null;
  tab?: InspectorPanelTab;
  layers?: Record<AtlasLayerId, boolean>;
  projection?: MapProjectionMode;
  lat?: number;
  lon?: number;
  zoom?: number;
  compare?: [string, string] | null;
}

export interface ParsedAtlasShare {
  countryIso2?: string;
  tab?: InspectorPanelTab;
  enabledLayers?: AtlasLayerId[];
  projection?: MapProjectionMode;
  lat?: number;
  lon?: number;
  zoom?: number;
  compare?: [string, string];
}

export function buildAtlasShareUrl(params: AtlasShareParams): string {
  const url = new URL(window.location.href);
  const sp = new URLSearchParams();

  if (params.countryIso2) sp.set('country', params.countryIso2.toUpperCase());
  if (params.tab && params.tab !== 'info') sp.set('tab', params.tab);
  if (params.projection === 'globe') sp.set('proj', 'globe');
  if (params.layers) {
    const active = (Object.entries(params.layers) as Array<[AtlasLayerId, boolean]>)
      .filter(([, on]) => on)
      .map(([id]) => id);
    if (active.length > 0) sp.set('layers', active.join(','));
  }
  if (
    typeof params.lat === 'number' &&
    typeof params.lon === 'number' &&
    Number.isFinite(params.lat) &&
    Number.isFinite(params.lon)
  ) {
    sp.set('lat', params.lat.toFixed(2));
    sp.set('lon', params.lon.toFixed(2));
  }
  if (typeof params.zoom === 'number' && Number.isFinite(params.zoom)) {
    sp.set('z', params.zoom.toFixed(1));
  }
  if (params.compare && params.compare[0] && params.compare[1]) {
    sp.set('compare', `${params.compare[0].toUpperCase()},${params.compare[1].toUpperCase()}`);
  }

  url.search = sp.toString();
  return url.toString();
}

export function parseAtlasShareUrl(search: string): ParsedAtlasShare {
  const sp = new URLSearchParams(search);
  const out: ParsedAtlasShare = {};

  const country = sp.get('country')?.trim().toUpperCase();
  if (country && /^[A-Z]{2}$/.test(country)) out.countryIso2 = country;

  const tab = sp.get('tab')?.trim() as InspectorPanelTab | undefined;
  if (tab && VALID_TABS.has(tab)) out.tab = tab;

  const proj = sp.get('proj')?.trim();
  if (proj === 'globe' || proj === 'mercator') out.projection = proj;

  const layersParam = sp.get('layers');
  if (layersParam) {
    const list = layersParam
      .split(',')
      .map((s) => s.trim() as AtlasLayerId)
      .filter((id) => VALID_LAYERS.has(id));
    if (list.length > 0) out.enabledLayers = list;
  }

  const lat = Number(sp.get('lat'));
  const lon = Number(sp.get('lon'));
  if (
    sp.has('lat') &&
    sp.has('lon') &&
    Number.isFinite(lat) &&
    Number.isFinite(lon) &&
    Math.abs(lat) <= 90 &&
    Math.abs(lon) <= 180
  ) {
    out.lat = lat;
    out.lon = lon;
  }

  const z = Number(sp.get('z'));
  if (sp.has('z') && Number.isFinite(z) && z >= 1 && z <= 18) out.zoom = z;

  const cmp = sp.get('compare');
  if (cmp) {
    const parts = cmp.split(',').map((s) => s.trim().toUpperCase());
    if (parts.length === 2 && /^[A-Z]{2}$/.test(parts[0]) && /^[A-Z]{2}$/.test(parts[1])) {
      out.compare = [parts[0], parts[1]];
    }
  }

  return out;
}

export async function copyTextSafely(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall back to hidden textarea copy
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}
