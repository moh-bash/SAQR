# Data Sources Registry — Global Pulse

This document serves as the central record for all external APIs, basemaps, and open datasets planned for **Global Pulse**.

> **Phase 01 Notice:** All providers listed below are cataloged as metadata only. No live API polling is enabled in this phase, and no external provider availability is guaranteed without direct browser verification.

## Critical Distinctions

Global Pulse explicitly separates three concepts that are frequently conflated:

1. **Open-Source Software** — Code published under an OSI-approved license (e.g., MIT, BSD, Apache-2.0, MPL-2.0) that can be inspected, modified, and redistributed. Open-source code does not automatically make bundled datasets free to redistribute.
2. **Open Data** — Datasets published under open-data licenses (e.g., CC0/Public Domain, CC BY 4.0, ODbL 1.0) allowing reuse and sharing, typically subject to attribution and/or share-alike terms.
3. **Free API Access** — Hosted endpoints offered at zero cost for querying data. Free API tiers frequently carry strict rate limits, non-commercial restrictions, authentication requirements, or CORS blocks that prevent direct browser-only use.

## Browser-Only Constraints

Because Global Pulse has **no backend server and no proxy**, every external source must satisfy:

- **CORS Compatibility:** Responses must include browser-compatible Cross-Origin Resource Sharing headers.
- **No Embedded Secrets:** Providers requiring confidential API keys cannot be queried securely from a frontend-only app.
- **Respectful Quotas:** Client-side caching (TanStack Query), bounded map viewports, and manual refresh controls must be used to avoid exhausting community services.
- **Visible Attribution:** Required copyright and license notices remain displayed directly on map layers and module views.

## Planned Source Registry

| ID | Name | Provider | Category | License | Auth | Browser CORS | Planned Phase | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `carto-basemaps` | CARTO Basemaps (GL Styles) | CARTO / OpenStreetMap Contributors | `basemap` | CC BY 3.0 / ODbL (OSM) | None | Supported | Phase 01 | Ready (unlinked) |
| `natural-earth` | Natural Earth Vector | Natural Earth | `geography` | Public Domain | None | Needs evaluation | Phase 02 | Planned |
| `rest-countries` | REST Countries | REST Countries Open Source Project | `geography` | MPL-2.0 (code); mixed data | None | Supported | Phase 02 | Planned |
| `world-bank-indicators` | World Bank Open Data API | The World Bank Group | `indicators` | CC BY 4.0 | None | Supported | Phase 03 / 08 | Planned |
| `ourairports` | OurAirports Open Dataset | OurAirports Community | `airports` | Public Domain | None | Supported | Phase 04 | Planned |
| `opensky-network` | OpenSky Network REST API | OpenSky Network Association | `aviation` | OpenSky Non-Commercial Terms | Optional | Partial / unverified | Phase 05 | Planned |
| `osm-overpass` | OpenStreetMap Overpass API | OpenStreetMap / Overpass Instances | `surveillance` | ODbL 1.0 | None | Supported | Phase 06 / 07 | Planned |
| `open-energy-infra` | Global Infrastructure Datasets | WRI / Open Infrastructure Map | `infrastructure` | CC BY 4.0 / ODbL | None | Needs evaluation | Phase 07 | Planned |

## Provider Notes & Limitations

- **Public Tile Servers (`carto-basemaps`):** Public basemap hosting operates under fair-use policies and should not be assumed to offer unlimited production throughput. Global Pulse includes a self-contained procedural **Reference Graticule** fallback style in `src/lib/map/map-styles.ts`.
- **Natural Earth (`natural-earth`):** Direct hotlinking to raw download servers is discouraged; Phase 02 should bundle simplified, attributed GeoJSON/TopoJSON assets or serve from a CORS-enabled static mirror.
- **OurAirports (`ourairports`):** Full global CSV snapshots are large; Phase 04 should parse records incrementally or inside a Web Worker with local caching.
- **OpenSky Network (`opensky-network`):** Anonymous REST access is heavily rate-limited and subject to non-commercial terms. Browser CORS behavior and current credit quotas must be verified before enabling polling.
- **Overpass API (`osm-overpass`):** Queries must remain bounded to the active viewport and throttled carefully to respect public community servers. Only publicly tagged location metadata should be retrieved.

## Adding a New Data Source

1. Add a metadata entry to `SOURCE_REGISTRY` in `src/services/sources/source-registry.ts`.
2. Create an isolated adapter in `src/services/adapters/` extending `BaseHttpSourceAdapter` with a strict Zod schema.
3. Document licensing, attribution obligations, CORS behavior, and rate limits in this file.
4. Register the adapter at feature initialization and include unit tests covering valid, empty, rate-limited, invalid, and CORS/network-error states.
