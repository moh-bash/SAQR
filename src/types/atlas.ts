export type AtlasLayerId =
  | 'boundaries'
  | 'terminator'
  | 'radar'
  | 'wind'
  | 'aircraft'
  | 'ships'
  | 'radio'
  | 'cameras'
  | 'earthquakes'
  | 'disasters'
  | 'airports'
  | 'ports'
  | 'satellites'
  | 'cables'
  | 'powerPlants'
  | 'heritage'
  | 'biodiversity'
  | 'satelliteImagery'
  | 'adminBoundaries'
  | 'seamap'
  | 'railways'
  | 'terrain'
  | 'topo'
  | 'nightLights'
  | 'jetStream'
  | 'waqiAqi'
  | 'activeFires'
  | 'owmWeather'
  | 'evChargers'
  | 'labels';

export type GibsLayerMode = 'ndvi' | 'snow' | 'truecolor' | 'sst' | 'dust' | 'cloud';

export type OwmTileMode = 'precipitation_new' | 'clouds_new' | 'pressure_new' | 'wind_new';

export interface GibsFrame {
  id: string;
  mode: GibsLayerMode;
  date: string;
  labelEn: string;
  labelAr: string;
  tileUrl: string;
  maxzoom: number;
}

export type RegionFilter = 'all' | 'Africa' | 'Americas' | 'Asia' | 'Europe' | 'Oceania';
export type TimeWindowFilter = '1h' | '24h' | '7d' | '30d';
export type MapProjectionMode = 'mercator' | 'globe';

export interface LayerPreset {
  id: string;
  name: string;
  layers: Partial<Record<AtlasLayerId, boolean>>;
}

export interface WindGridPoint {
  id: string;
  lat: number;
  lon: number;
  temperatureC: number | null;
  windSpeedKmh: number;
  windDirDeg: number;
  pm25: number | null;
  dust: number | null;
  aqi: number | null;
  pressureHpa?: number | null;
  jetSpeedKmh?: number | null;
  jetDirDeg?: number | null;
}

export interface WaqiStationPoint {
  id: string;
  name: string;
  lat: number;
  lon: number;
  aqi: number;
}

export interface ActiveFirePoint {
  id: string;
  lat: number;
  lon: number;
  brightness: number;
  frp: number;
  acqDate: string;
  acqTime: string;
  confidence: string;
}

export interface EvChargerStation {
  id: string;
  title: string;
  lat: number;
  lon: number;
  address: string | null;
  numPoints: number | null;
  maxPowerKw: number | null;
  operator: string | null;
}

export interface OnThisDayEvent {
  year: number;
  text: string;
  title: string | null;
  url: string | null;
  thumbnail: string | null;
  matchedCountry: boolean;
}

export type InspectorPanelTab =
  | 'info'
  | 'weather'
  | 'prayer'
  | 'onthisday'
  | 'travel'
  | 'economy'
  | 'military'
  | 'books'
  | 'heritage'
  | 'infra'
  | 'food'
  | 'videos'
  | 'news'
  | 'radio'
  | 'cameras';

export type ChoroplethMetricId =
  | 'population'
  | 'area'
  | 'density'
  | 'founded'
  | 'renewable'
  | 'co2'
  | 'gdp'
  | 'gdpPerCapita'
  | 'lifeExpectancy'
  | 'internetUsers'
  | 'airports'
  | 'ports'
  | 'powerPlants'
  | 'heritage'
  | 'liveAircraft';

export type ActiveSidePanel = 'none' | 'layers' | 'filters' | 'settings' | 'sources';

export interface CountryProfile {
  cca2: string;
  cca3: string;
  ccn3: string;
  nameCommon: string;
  nameOfficial: string;
  nameArabic: string;
  capital: string[];
  region: string;
  subregion: string;
  population: number;
  area: number;
  languages: string[];
  currencies: {code: string; name: string; symbol: string}[];
  timezones: string[];
  latlng: [number, number];
  borders: string[];
  flagPng: string;
  flagSvg: string;
  flagAlt: string;
  independent: boolean;
  unMember: boolean;
  landlocked: boolean;
  callingCodes: string[];
  tld: string[];
  cioc: string;
  demonym: string;
  googleMapsUrl?: string;
}

export interface CountryWikidataProfile {
  headOfState: string | null;
  headOfGovernment: string | null;
  drivingSide: string | null;
  governmentForm: string | null;
  nationalAnthem: string | null;
  motto: string | null;
  inceptionDate: string | null;
  officialWebsite: string | null;
  capitalLocalized: string | null;
  continentLocalized: string | null;
  wikidataPopulation: number | null;
  wikidataArea: number | null;
  coatOfArmsUrl: string | null;
  wikipediaSummary: string | null;
  wikipediaUrl: string | null;
}

export interface WorldBankHistoryPoint {
  year: string;
  value: number;
}

export interface WorldBankMetric {
  id: string;
  labelKey:
    | 'gdp'
    | 'gdpPerCapita'
    | 'gdpGrowth'
    | 'inflation'
    | 'unemployment'
    | 'exportsPctGdp'
    | 'lifeExpectancy'
    | 'internetUsers'
    | 'urbanPopulation';
  value: number | null;
  year: string | null;
  unit: 'usd' | 'percent' | 'years';
  history?: WorldBankHistoryPoint[];
}

export interface RadioStation {
  stationuuid: string;
  name: string;
  url: string;
  urlResolved: string;
  homepage: string;
  favicon: string;
  tags: string[];
  country: string;
  countrycode: string;
  state: string;
  language: string;
  codec: string;
  bitrate: number;
  votes: number;
  clickcount: number;
  geoLat: number | null;
  geoLng: number | null;
}

export interface LiveAircraft {
  hex: string;
  callsign: string;
  lat: number;
  lon: number;
  altitudeFt: number | null;
  groundSpeedKt: number | null;
  verticalRateFpm: number | null;
  trackDeg: number;
  squawk: string | null;
  category: string | null;
  aircraftType: string | null;
  registration: string | null;
  updatedAt: number;
  source: 'adsb.fi' | 'adsb.lol' | 'opensky';
}

export interface AirportWaypoint {
  name: string;
  iata: string;
  icao: string;
  municipality: string;
  country: string;
  countryIso: string;
  lat: number;
  lon: number;
}

export interface AircraftEnrichment {
  airlineName: string | null;
  airlineCountry: string | null;
  origin: AirportWaypoint | null;
  destination: AirportWaypoint | null;
  aircraftModel: string | null;
  manufacturer: string | null;
  registration: string | null;
  registeredOwner: string | null;
  ownerCountry: string | null;
  photoThumbnailUrl: string | null;
}

export interface LiveVessel {
  mmsi: string;
  name: string;
  lat: number;
  lon: number;
  sog: number | null;
  cog: number | null;
  heading: number | null;
  shipTypeCode: number | null;
  shipType: string | null;
  navStatusCode: number | null;
  destination: string | null;
  eta: string | null;
  imo: string | null;
  callSign: string | null;
  draughtM: number | null;
  lengthM: number | null;
  beamM: number | null;
  updatedAt: number;
  source: 'openwaters' | 'digitraffic';
}

export interface PublicCamera {
  id: string;
  name: string;
  countryCode: string;
  lat: number;
  lon: number;
  kind: 'hls' | 'mp4' | 'mjpeg' | 'image';
  streamUrl: string;
  previewImageUrl: string | null;
  attribution: string;
  updatedAt: string | null;
  sourceId: 'tfl-jamcams' | 'digitraffic-weathercams' | 'sg-lta-traffic' | 'live-env-streams';
}

export interface EarthquakeEvent {
  id: string;
  magnitude: number;
  place: string;
  time: number;
  depthKm: number;
  lat: number;
  lon: number;
  url: string;
  tsunami: boolean;
  alert: string | null;
}

export interface NaturalDisasterEvent {
  id: string;
  title: string;
  categoryId: string;
  categoryTitle: string;
  date: string;
  lat: number;
  lon: number;
  url: string;
}

export interface CountryWeatherDailyItem {
  date: string;
  weatherCode: number;
  tempMaxC: number;
  tempMinC: number;
  precipProbPct: number | null;
  windMaxKmh: number | null;
  uvIndexMax: number | null;
  sunrise: string | null;
  sunset: string | null;
}

export interface CountryWeather {
  temperatureC: number;
  apparentTempC?: number | null;
  humidityPct: number;
  windSpeedKmh: number;
  windDirDeg?: number | null;
  windGustKmh?: number | null;
  pressureHpa: number;
  weatherCode: number;
  tempMaxC: number | null;
  tempMinC: number | null;
  uvIndex?: number | null;
  usAqi: number | null;
  pm25: number | null;
  pm10: number | null;
  ozone: number | null;
  no2: number | null;
  daily?: CountryWeatherDailyItem[];
  updatedAt: string | null;
}

export interface CountryNewsItem {
  pageid: number;
  title: string;
  snippet: string;
  timestamp: string;
  url: string;
  sourceName: string;
  domain?: string | null;
  imageUrl?: string | null;
}

export interface MealSummary {
  id: string;
  name: string;
  thumbnail: string;
  area: string;
}

export interface MealIngredient {
  name: string;
  measure: string;
}

export interface MealDetail {
  id: string;
  name: string;
  category: string;
  area: string;
  instructions: string;
  thumbnail: string;
  youtubeUrl: string | null;
  sourceUrl: string | null;
  tags: string[];
  ingredients: MealIngredient[];
}

export interface CountryMealsResult {
  areaUsed: string;
  isFallback: boolean;
  meals: MealSummary[];
}

export interface CountryVideoItem {
  id: string;
  title: string;
  description: string;
  source: 'wikimedia' | 'archive';
  thumbnailUrl: string | null;
  playUrl: string;
  embedUrl: string | null;
  pageUrl: string;
  mime: string | null;
  year: string | null;
  license: string | null;
  downloads: number | null;
}

export interface UniversityItem {
  name: string;
  country: string;
  alphaTwoCode: string;
  stateProvince: string | null;
  domain: string | null;
  website: string | null;
}

export interface MonthlyClimatePoint {
  month: number; // 1..12
  avgMaxC: number;
  avgMinC: number;
  avgMeanC: number;
  totalPrecipMm: number;
  isBestMonth: boolean;
}

export interface HealthEducationMetric {
  id: 'literacy' | 'physicians' | 'healthExpenditure' | 'hospitalBeds' | 'schoolEnrollment';
  value: number | null;
  year: string | null;
  unit: 'percent' | 'per1000';
}

export interface CountryTimelineEvent {
  id: string;
  title: string;
  date: string;
  year: string;
  category: string | null;
  articleUrl: string | null;
}

export interface CountryBookItem {
  id: string;
  title: string;
  author: string | null;
  firstPublishYear: number | null;
  coverUrl: string | null;
  url: string;
}

export interface CountryRiverInfo {
  name: string;
  lengthKm: number | null;
}

export interface CountrySymbolsProfile {
  coatOfArmsUrl: string | null;
  highestPeakName: string | null;
  highestPeakElevM: number | null;
  lowestPointName: string | null;
  lowestPointElevM: number | null;
  rivers: CountryRiverInfo[];
  motto: string | null;
  nationalAnimal: string | null;
  nationalBird: string | null;
}

export interface DemographicSnapshot {
  popGrowthPct: number | null;
  youthPct: number | null; // ages 0-14
  workingAgePct: number | null; // ages 15-64
  seniorPct: number | null; // ages 65+
  urbanPct: number | null;
  fertilityRate: number | null;
  lifeExpectancyYrs: number | null;
  year: string | null;
}

export interface AirportFeature {
  id: string;
  name: string;
  iata: string | null;
  icao: string | null;
  type: string;
  scalerank: number;
  wikipedia: string | null;
  lat: number;
  lon: number;
}

export interface PortFeature {
  id: string;
  name: string;
  scalerank: number;
  website: string | null;
  lat: number;
  lon: number;
}

export interface SubmarineCableFeature {
  id: string;
  name: string;
  color: string;
  featureId: string;
}

export interface PowerPlantFeature {
  id: string;
  name: string;
  countryCode: string;
  countryName: string;
  capacityMw: number;
  primaryFuel: string;
  owner: string | null;
  commissioningYear: number | null;
  url: string | null;
  lat: number;
  lon: number;
}

export interface SatelliteState {
  id: number;
  name: string;
  category: 'iss' | 'telescope' | 'starlink' | 'station' | 'other';
  lat: number;
  lon: number;
  altitudeKm: number;
  velocityKmh: number;
  visibility: string;
  footprintKm: number;
  timestamp: number;
  tle1?: string;
  tle2?: string;
  trackSegments: Array<Array<[number, number]>>;
}

export interface RainViewerFrame {
  time: number;
  path: string;
  tileUrl: string;
}

export interface RainViewerData {
  host: string;
  generated: number;
  frames: RainViewerFrame[];
}

export interface PublicHoliday {
  date: string;
  localName: string;
  name: string;
  global: boolean;
  types: string[];
}

export interface ExchangeRatesResult {
  base: string;
  date: string;
  provider: 'frankfurter' | 'open-er-api';
  rates: Record<string, number>;
}

export interface HeritageSite {
  id: string;
  nameEn: string;
  nameAr: string | null;
  descriptionEn: string | null;
  descriptionAr: string | null;
  category: string;
  dateInscribed: string | null;
  danger: boolean;
  isoCodes: string[];
  imageUrl: string | null;
  url: string;
  lat: number;
  lon: number;
}

export interface BiodiversitySighting {
  id: string;
  species: string;
  vernacularName: string | null;
  kingdom: string | null;
  country: string | null;
  eventDate: string | null;
  lat: number;
  lon: number;
  url: string;
}

export interface CountryCity {
  id: string;
  nameEn: string;
  nameAr: string | null;
  region: string | null;
  iso2: string;
  adm0A3: string;
  lat: number;
  lon: number;
  population: number;
  isCapital: boolean;
}

export interface AdminRegionSelection {
  shapeID: string;
  shapeName: string;
  shapeISO: string;
  countryCcn3: string;
  countryCca3: string;
  countryName: string;
  areaKm2: number;
  centroid: [number, number]; // [lat, lon]
  bounds: [[number, number], [number, number]]; // [[minLon, minLat], [maxLon, maxLat]]
  feature: GeoJSON.Feature;
}

export type StreamConnectionState = 'idle' | 'connecting' | 'connected' | 'error';

export interface SelectedEntity {
  kind:
    | 'country'
    | 'adminRegion'
    | 'aircraft'
    | 'vessel'
    | 'station'
    | 'camera'
    | 'earthquake'
    | 'disaster'
    | 'airport'
    | 'port'
    | 'powerPlant'
    | 'cable'
    | 'satellite'
    | 'heritage'
    | 'biodiversity';
  id: string;
}
