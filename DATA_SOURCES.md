# Data Sources Registry — SAQR صقر

This document records the public APIs, basemaps, and open datasets integrated into **SAQR صقر**.

## Core Transparency Principles

SAQR صقر runs **100% client-side in the browser** with zero backend server, zero proxy, and zero embedded secrets:

- **Open-Source Software** (e.g., MIT, BSD, Apache-2.0) is distinct from **Open Data** (e.g., CC0, CC BY 4.0, ODbL 1.0) and **Free API Access** (public endpoints subject to fair-use rate limits and CORS rules).
- Every external JSON payload is validated at runtime with **Zod** schemas inside isolated adapters under `src/services/adapters/`.
- Offline-safe fallbacks (`localStorage` caches + procedural graticule style + bundled `world-atlas` topology) preserve core usability when external services are slow or unreachable.

## Active Integrated Providers

| ID | Name | Provider | Category | License / Terms | Auth | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `carto-basemaps` | CARTO Basemaps | CARTO / OpenStreetMap | `basemap` | CC BY 3.0 / ODbL | None | Vector/raster styles with procedural graticule fallback |
| `world-atlas` | World Atlas Countries (110m) | Natural Earth / TopoJSON | `geography` | Public Domain | None | Bundled locally; antimeridian polygons cleanly split |
| `rest-countries` | REST Countries | REST Countries OSS | `geography` | MPL-2.0 / Open Data | None | Cached in `localStorage` for offline use |
| `natural-earth-cities` | Natural Earth Populated Places | Natural Earth | `geography` | Public Domain | None | Multi-city prayer times & unified search; cached locally |
| `world-bank-indicators` | World Bank Indicators | World Bank Group | `economy` | CC BY 4.0 | None | GDP, population & socioeconomic charts |
| `airplanes-live` | Live ADS-B Aviation | airplanes.live / ADSBDB | `aviation` | Community Open Feed | None | Multi-point viewport coverage & route enrichment |
| `digitraffic-ais` | Digitraffic Maritime AIS | Fintraffic (Finland) | `maritime` | CC BY 4.0 | None | Live Baltic AIS vessels with rich vessel metadata |
| `rainviewer` | RainViewer Weather Radar | RainViewer | `weather` | Free Public API | None | Animated global precipitation radar tiles |
| `open-meteo` | Open-Meteo Forecast & Air Quality | Open-Meteo | `weather` | CC BY 4.0 | None | Country weather + global wind/dust/PM2.5/AQI grid |
| `usgs-earthquakes` | USGS Earthquakes GeoJSON | U.S. Geological Survey | `hazards` | Public Domain | None | Live earthquakes filtered by time window |
| `nasa-eonet` | NASA EONET Natural Events | NASA EOSDIS | `hazards` | Public Domain | None | Active wildfires, storms, volcanoes & ice events |
| `tle-api` | Active Satellite TLEs | tle.ivanstanojevic.me / Celestrak | `space` | Public Open Data | None | Propagated locally via `satellite.js` |
| `radio-browser` | Radio Browser | Radio Browser Community | `media` | Public Domain / Community | None | Country-scoped live internet radio streams |
| `public-cameras` | Public Traffic/Weather Cams | TfL / Digitraffic / SG LTA | `cameras` | Open Data Licences | None | Country-scoped public open feeds |
| `unesco-heritage` | UNESCO World Heritage Sites | UNESCO / Wikidata | `heritage` | CC BY-SA / CC0 | None | Interactive global heritage markers |
| `gbif-biodiversity` | GBIF Occurrence API | GBIF | `biodiversity` | CC0 / CC BY 4.0 | None | Live biodiversity sightings |
| `nager-date` | Nager.Date Public Holidays | Nager.Date OSS | `travel` | MIT / Open Data | None | Upcoming official public holidays by country |
| `frankfurter-fx` | Exchange Rates | Frankfurter / Open ER-API | `economy` | MIT / CC BY 4.0 | None | Live currency conversion rates |
| `wikimedia-onthisday` | Wikipedia On This Day | Wikimedia REST API | `history` | CC BY-SA 4.0 | None | Bilingual historical events per day & country |

## Local Zero-API Calculations

- **Solar Terminator:** Real-time UTC day/night shadow computed mathematically in `src/lib/map/solar-terminator.ts`.
- **Prayer Times:** Local astronomical calculation via `adhan` (`src/services/adapters/prayer.adapter.ts`).
- **Qibla Bearing & Spatial Distances:** Exact great-circle calculations to Makkah (21.4225°N, 39.8262°E) and nearby aircraft counts via `@turf/bearing` and `@turf/distance` (`src/lib/geo/qibla.ts`).
- **Satellite Propagation:** Local SGP4 orbit & ground-track calculation via `satellite.js`.

## Adding a New Data Source

1. Add provider metadata to `SOURCE_REGISTRY` in `src/services/sources/source-registry.ts`.
2. Create an isolated adapter under `src/services/adapters/` with strict Zod validation.
3. Add a unit test under `src/tests/` verifying schema parsing and error handling.
4. Update this table with license, CORS, and fair-use notes.
