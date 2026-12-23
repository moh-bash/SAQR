/**
 * Pure astronomical Solar Terminator (Day/Night shadow) GeoJSON generator.
 * Zero external API calls — computes exact solar declination & hour angle from UTC Date.
 */

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;

export function getSolarSubpoint(date: Date = new Date()): {lat: number; lon: number} {
  const startOfYear = Date.UTC(date.getUTCFullYear(), 0, 0);
  const diffMs = date.getTime() - startOfYear;
  const dayOfYear = diffMs / 86_400_000;

  // Approximate fractional year (radians)
  const gamma = ((2 * Math.PI) / 365) * (dayOfYear - 1 + (date.getUTCHours() - 12) / 24);

  // Equation of time (minutes)
  const eqTime =
    229.18 *
    (0.000075 +
      0.001868 * Math.cos(gamma) -
      0.032077 * Math.sin(gamma) -
      0.014615 * Math.cos(2 * gamma) -
      0.040849 * Math.sin(2 * gamma));

  // Solar declination (radians)
  const decl =
    0.006918 -
    0.399912 * Math.cos(gamma) +
    0.070257 * Math.sin(gamma) -
    0.006758 * Math.cos(2 * gamma) +
    0.000907 * Math.sin(2 * gamma) -
    0.002697 * Math.cos(3 * gamma) +
    0.00148 * Math.sin(3 * gamma);

  const utcMinutes =
    date.getUTCHours() * 60 + date.getUTCMinutes() + date.getUTCSeconds() / 60;

  // Subsolar longitude: 12:00 UTC + eqTime sits at 0° longitude
  let lon = (720 - utcMinutes - eqTime) / 4;
  while (lon > 180) lon -= 360;
  while (lon < -180) lon += 360;

  return {
    lat: decl * RAD2DEG,
    lon,
  };
}

export function buildSolarTerminatorGeoJson(date: Date = new Date()) {
  const sun = getSolarSubpoint(date);
  const declRad = sun.lat * DEG2RAD;
  const tanDecl = Math.tan(declRad);

  const lineCoords: Array<[number, number]> = [];
  for (let lon = -180; lon <= 180; lon += 2) {
    const hourAngleRad = (lon - sun.lon) * DEG2RAD;
    let latDeg: number;
    if (Math.abs(tanDecl) < 1e-6) {
      latDeg = Math.cos(hourAngleRad) >= 0 ? -85 : 85;
    } else {
      latDeg = Math.atan(-Math.cos(hourAngleRad) / tanDecl) * RAD2DEG;
    }
    latDeg = Math.max(-85, Math.min(85, latDeg));
    lineCoords.push([lon, latDeg]);
  }

  // Close the night polygon toward the pole that is in darkness
  const darkPoleLat = sun.lat >= 0 ? -85 : 85;
  const polygonRing: Array<[number, number]> = [
    ...lineCoords,
    [180, darkPoleLat],
    [-180, darkPoleLat],
    lineCoords[0],
  ];

  return {
    subsolar: sun,
    polygon: {
      type: 'FeatureCollection' as const,
      features: [
        {
          type: 'Feature' as const,
          properties: {kind: 'night'},
          geometry: {
            type: 'Polygon' as const,
            coordinates: [polygonRing],
          },
        },
      ],
    },
    line: {
      type: 'FeatureCollection' as const,
      features: [
        {
          type: 'Feature' as const,
          properties: {kind: 'terminator'},
          geometry: {
            type: 'LineString' as const,
            coordinates: lineCoords,
          },
        },
      ],
    },
    sunPoint: {
      type: 'FeatureCollection' as const,
      features: [
        {
          type: 'Feature' as const,
          properties: {label: 'Subsolar Point'},
          geometry: {
            type: 'Point' as const,
            coordinates: [sun.lon, sun.lat],
          },
        },
      ],
    },
  };
}
