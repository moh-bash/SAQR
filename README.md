# SAQR صقر — Live Global Observatory

**SAQR صقر** is an open-source, frontend-only, bilingual (`AR` RTL / `EN` LTR) live global observatory that brings independent public APIs and open datasets together into a single interactive 2D / 3D map interface.

> **Architecture:** 100% browser-only, zero custom backend, zero private database, zero server-side proxy, zero embedded API keys, and zero fabricated telemetry.

![cover](./public/saqr-cover(1).png)

## Core Features

- **Interactive 2D Map & 3D Globe:** Switch seamlessly between flat Mercator and 3D Globe projections powered by **MapLibre GL JS v6**, with clean antimeridian polygon splitting (no Russia/Fiji horizontal seam artifacts).
- **Advanced Multi-Layer Observatory:**
  - Click-to-toggle layer cards (no cluttered switches), per-layer opacity sliders, multi-layer activation, saved custom layer presets, time window selector (`1h / 24h / 7d / 30d`), region/country filter, interactive map legend, and live result counts.
- **Solar Terminator (Day/Night):** Real-time UTC solar shadow computed entirely locally in the browser with zero API calls.
- **Live Weather, Radar, Wind & Air Quality:**
  - Animated global cloud/rain radar via **RainViewer** with timeline playback controls.
  - Live wind vectors, dust concentration, PM2.5, temperature, and European AQI grid via **Open-Meteo**.
- **Live Aviation & Maritime:**
  - Multi-point viewport aircraft coverage (**airplanes.live / ADS-B**), route enrichment, smooth dead-reckoning interpolation, and great-circle flight paths.
  - Live **Digitraffic AIS** maritime vessels with destination, speed, heading, and dimensions.
- **Active Satellites & Orbital Tracks:** Real-time ISS, Hubble, Starlink, and station tracking via **tle.ivanstanojevic.me** + local **satellite.js** orbital propagation.
- **Earthquakes & Natural Disasters:** **USGS** earthquakes and **NASA EONET** active events filtered by time window.
- **Global Infrastructure, Heritage & Biodiversity:** Major airports, seaports, submarine internet cables, power plants, **UNESCO World Heritage** sites, and **GBIF** biodiversity sightings.
- **Country Inspector (Bilingual AR/EN):**
  - Complete profile, flag, capital, population, economy & charts (**World Bank / Apache ECharts**), side-by-side country comparison.
  - Scoped live radio stations (**Radio Browser**) & open public cameras (**TfL / Digitraffic / Singapore LTA**).
  - Local news summaries with direct source links.
  - Multi-city **Prayer Times** (`adhan` + Natural Earth cities) with an **interactive rotating Qibla compass** computed via `@turf/bearing` and `@turf/distance`.
  - **Travel, Public Holidays & FX Rates** via **Nager.Date**, **Frankfurter**, and **Open ER-API**.
  - **"On This Day" (`حدث اليوم`)** historical events from **Wikimedia Wikipedia Feed**.
- **Unified Global Search (`Ctrl+K` / `⌘K`):** Search across countries, airports (with IATA/ICAO & nearby live aircraft count via Turf.js), seaports, cities (jump directly to prayer times), live aircraft, vessels, satellites, UNESCO sites, power plants, and earthquakes.
- **Offline PWA Support:** Installable on desktop and mobile (`vite-plugin-pwa`, Web App Manifest, offline indicator, local caching of countries and major cities).

## Technology Stack

| Layer | Technology |
| --- | --- |
| Build & Dev | Vite 8 + `vite-plugin-pwa` (Workbox) |
| UI Framework | React 19 + TypeScript (strict) |
| Styling | Tailwind CSS v4 + Lucide React |
| Mapping Engine | MapLibre GL JS v6 (Mercator & 3D Globe) |
| Spatial Math | `@turf/bearing`, `@turf/distance`, `@turf/helpers` |
| Orbital Mechanics | `satellite.js` |
| Prayer Times | `adhan` |
| Data Visualization | Apache ECharts |
| Async State & Caching | TanStack Query v5 |
| Client State | Zustand v5 (`localStorage` persistence) |
| Runtime Validation | Zod v4 |
| Media Streaming | `hls.js` |
| Testing | Vitest + React Testing Library |

### Optional Future Geospatial Upgrades

To keep the browser bundle fast and responsive without requiring server-side infrastructure or binary tile pipelines, SAQR صقر currently runs on **MapLibre GL JS v6 + GeoJSON + `@turf/*` + `satellite.js`**. For future ultra-large-scale datasets (millions of features), the following libraries are strong optional upgrades:

- **deck.gl** for WebGL/GPU instanced overlays (large-scale particle wind fields or high-density telemetry).
- **PMTiles** for self-hosted serverless vector/raster tile archives without a tile server.
- **Apache Arrow / GeoParquet** for columnar streaming of multi-million-row historical/environmental archives.
- **@vis.gl/react-maplibre** if migrating imperative MapLibre bindings to declarative React layers.

## Development Setup

### Prerequisites

- Node.js 20+ (LTS recommended)
- npm 10+

### Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start Vite development server on port `3000` |
| `npm run typecheck` | Run strict TypeScript type checking |
| `npm run lint:eslint` | Run ESLint checks |
| `npm run lint` | Run TypeScript + ESLint checks |
| `npm run test:run` | Run Vitest unit & component tests |
| `npm run build` | Build production static bundle + PWA service worker to `dist/` |
| `npm run preview` | Preview the production build locally |

## Data Sources & Licensing

See [DATA_SOURCES.md](./DATA_SOURCES.md) for full attribution, licensing, CORS compatibility, and open-data notes for every integrated provider.
