import distance from '@turf/distance';
import type {
  CountryProfile,
  CountryWeather,
  EarthquakeEvent,
  NaturalDisasterEvent,
} from '@/types/atlas';

export type ProximityAlertSeverity = 'high' | 'moderate';
export type ProximityAlertKind = 'earthquake' | 'disaster' | 'dust' | 'aqi' | 'storm';

export interface ProximityAlert {
  id: string;
  kind: ProximityAlertKind;
  severity: ProximityAlertSeverity;
  titleAr: string;
  titleEn: string;
  detailAr: string;
  detailEn: string;
  distanceKm?: number;
  lon?: number;
  lat?: number;
  url?: string;
}

export function computeCountryProximityAlerts(params: {
  country: CountryProfile | null;
  weather: CountryWeather | null | undefined;
  earthquakes: EarthquakeEvent[];
  disasters: NaturalDisasterEvent[];
  maxDistanceKm?: number;
}): ProximityAlert[] {
  const {country, weather, earthquakes, disasters, maxDistanceKm = 900} = params;
  if (!country) return [];

  const [cLat, cLon] = country.latlng;
  const alerts: ProximityAlert[] = [];

  // 1. Live USGS Earthquakes near the country
  const nearbyQuakes = earthquakes
    .filter((eq) => eq.magnitude >= 4.5)
    .map((eq) => ({
      eq,
      distKm: Math.round(distance([cLon, cLat], [eq.lon, eq.lat], {units: 'kilometers'})),
    }))
    .filter((item) => item.distKm <= maxDistanceKm)
    .sort((a, b) => b.eq.magnitude - a.eq.magnitude || a.distKm - b.distKm)
    .slice(0, 2);

  for (const {eq, distKm} of nearbyQuakes) {
    const severe = eq.magnitude >= 5.5;
    alerts.push({
      id: `eq-${eq.id}`,
      kind: 'earthquake',
      severity: severe ? 'high' : 'moderate',
      titleAr: severe
        ? `زلزال قوي M${eq.magnitude.toFixed(1)}`
        : `نشاط زلزالي قريب M${eq.magnitude.toFixed(1)}`,
      titleEn: severe
        ? `Strong Earthquake M${eq.magnitude.toFixed(1)}`
        : `Nearby Earthquake M${eq.magnitude.toFixed(1)}`,
      detailAr: `${eq.place} · على بُعد ~${distKm.toLocaleString('en-US')} كم`,
      detailEn: `${eq.place} · ~${distKm.toLocaleString('en-US')} km away`,
      distanceKm: distKm,
      lon: eq.lon,
      lat: eq.lat,
      url: eq.url,
    });
  }

  // 2. Live NASA EONET Natural Disasters near the country
  const nearbyDisasters = disasters
    .map((d) => ({
      d,
      distKm: Math.round(distance([cLon, cLat], [d.lon, d.lat], {units: 'kilometers'})),
    }))
    .filter((item) => item.distKm <= maxDistanceKm)
    .sort((a, b) => a.distKm - b.distKm)
    .slice(0, 2);

  for (const {d, distKm} of nearbyDisasters) {
    alerts.push({
      id: `dis-${d.id}`,
      kind: 'disaster',
      severity: 'moderate',
      titleAr: `حدث طبيعي قريب: ${d.categoryTitle}`,
      titleEn: `Nearby Event: ${d.categoryTitle}`,
      detailAr: `${d.title} · ~${distKm.toLocaleString('en-US')} كم`,
      detailEn: `${d.title} · ~${distKm.toLocaleString('en-US')} km away`,
      distanceKm: distKm,
      lon: d.lon,
      lat: d.lat,
      url: d.url || undefined,
    });
  }

  // 3. Weather / Dust / Air Quality alerts from Open-Meteo
  if (weather) {
    const pm10 = weather.pm10 ?? 0;
    const pm25 = weather.pm25 ?? 0;
    const aqi = weather.usAqi ?? 0;
    const wind = weather.windSpeedKmh ?? 0;

    if (pm10 >= 80) {
      const severe = pm10 >= 150;
      alerts.push({
        id: `dust-${country.cca2}`,
        kind: 'dust',
        severity: severe ? 'high' : 'moderate',
        titleAr: severe ? 'عاصفة غبارية كثيفة' : 'تركيز غبار مرتفع',
        titleEn: severe ? 'Severe Dust Advisory' : 'Elevated Dust Levels',
        detailAr: `PM10: ${pm10.toFixed(0)} µg/m³ · PM2.5: ${pm25.toFixed(0)} µg/m³`,
        detailEn: `PM10: ${pm10.toFixed(0)} µg/m³ · PM2.5: ${pm25.toFixed(0)} µg/m³`,
      });
    } else if (aqi >= 101) {
      const severe = aqi >= 151;
      alerts.push({
        id: `aqi-${country.cca2}`,
        kind: 'aqi',
        severity: severe ? 'high' : 'moderate',
        titleAr: severe ? 'جودة هواء غير صحية' : 'جودة هواء متدنية للحساسين',
        titleEn: severe ? 'Unhealthy Air Quality' : 'Moderate Air Advisory',
        detailAr: `مؤشر AQI ${Math.round(aqi)} · يُنصح بتقليل الأنشطة الخارجية`,
        detailEn: `US AQI ${Math.round(aqi)} · Consider limiting outdoor exposure`,
      });
    }

    const stormCodes = new Set([65, 75, 82, 95, 96, 99]);
    if (stormCodes.has(weather.weatherCode) || wind >= 45) {
      const severe = weather.weatherCode >= 95 || wind >= 65;
      alerts.push({
        id: `storm-${country.cca2}`,
        kind: 'storm',
        severity: severe ? 'high' : 'moderate',
        titleAr: weather.weatherCode >= 95 ? 'تحذير عاصفة رعدية' : 'رياح قوية نشطة',
        titleEn: weather.weatherCode >= 95 ? 'Thunderstorm Alert' : 'High Wind Advisory',
        detailAr: `سرعة الرياح الحالية ${Math.round(wind)} كم/س`,
        detailEn: `Current wind speed ${Math.round(wind)} km/h`,
      });
    }
  }

  return alerts.slice(0, 4);
}
