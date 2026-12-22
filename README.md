# Global Pulse

**Global Pulse** is an open-source, frontend-only global data observatory designed to bring independent public APIs and open datasets together into a single geospatial and analytical interface.

> **Current Stage:** Phase 01 — Project Foundation. External live API integrations are intentionally unlinked in this phase, and no simulated or fabricated statistics are displayed.

## Objectives

- Provide a unified, browser-only interface for exploring open global datasets across geography, demographics, aviation, publicly mapped cameras, infrastructure, and socioeconomic indicators.
- Maintain strict architectural transparency: zero custom backend, zero private database, zero server-side proxy, and zero fabricated telemetry.
- Isolate every external provider inside its own schema-validated adapter so new sources can be added independently without coupling unrelated features.
- Preserve clear licensing, attribution, and browser CORS constraints for every dataset.

## Technology Stack

| Layer | Technology |
| --- | --- |
| Build & Dev | Vite 8 |
| UI Framework | React 19 |
| Language | TypeScript (strict mode) |
| Styling | Tailwind CSS v4 + CSS custom properties |
| UI Primitives | shadcn/ui pattern + Radix UI primitives + Lucide React |
| Routing | React Router |
| Mapping Engine | MapLibre GL JS |
| Data Visualization | Apache ECharts |
| Async State & Caching | TanStack Query |
| Data Tables | TanStack Table |
| Client State | Zustand (persisted in LocalStorage) |
| Runtime Validation | Zod |
| Date Formatting | date-fns |
| Motion | Motion (respects `prefers-reduced-motion`) |
| Quality & Testing | ESLint, Prettier, Vitest, React Testing Library |

## Architecture Overview

Global Pulse runs entirely inside the browser:

- **Direct-to-provider requests:** Future adapters call public, CORS-compatible HTTP endpoints or load static open datasets via `src/services/api/http-client.ts`.
- **Isolated adapters:** Each provider implements `BaseHttpSourceAdapter` (or `DataSourceAdapter`) under `src/services/adapters/` and validates raw JSON payloads with Zod before returning normalized data.
- **Central source registry:** `src/services/sources/source-registry.ts` tracks metadata, licensing, documentation links, authentication requirements, CORS compatibility, rate limits, and connection status.
- **Independent map layer:** `src/components/shared/ObservatoryMap.tsx` wraps MapLibre GL JS with responsive resizing, WebGL fallback handling, style presets (including an offline-safe procedural graticule), visible attribution, and prepared GeoJSON clustering helpers.
- **No secrets or accounts:** User preferences (theme, units, date format, sidebar layout, map preset) are stored strictly in browser LocalStorage.

## Project Structure

```text
src/
  app/
    providers/        # QueryClient, MotionConfig, TooltipProvider, Theme sync
    router/           # React Router route definitions
  components/
    ui/               # Reusable shadcn/ui-style primitives
    layout/           # AppShell, Sidebar, MobileNavDrawer, Header, Search & Preferences dialogs
    shared/           # ObservatoryMap, EChartsContainer, EmptyState, ErrorBoundary, placeholders
  config/             # App metadata, nav items, Zod-validated client env config
  features/
    overview/         # Main observatory landing view & TanStack Table registry
    countries/        # Phase 02 scaffold
    population/       # Phase 03 scaffold
    airports/         # Phase 04 scaffold
    aviation/         # Phase 05 scaffold
    surveillance/     # Phase 06 scaffold
    infrastructure/   # Phase 07 scaffold
    indicators/       # Phase 08 scaffold
    settings/         # Appearance, map defaults, units, and architecture profile
    not-found/        # 404 route
  hooks/              # useTheme, useDocumentTitle, useDataSources
  lib/
    charts/           # Apache ECharts theme token builders
    map/              # MapLibre style presets & GeoJSON/cluster layer helpers
    utils/            # Formatting, cn helper, typed error factories
  services/
    adapters/         # Base adapter interface & runtime adapter registry
    api/              # Browser-only fetch client with timeout/rate-limit/CORS/Zod handling
    sources/          # Central declarative source registry
  store/              # Zustand stores (preferences & ephemeral UI state)
  test/               # Vitest & React Testing Library setup
  types/              # Shared TypeScript definitions
```

## Development Setup

### Prerequisites

- Node.js 20+ (LTS recommended)
- npm 10+

### Installation

```bash
npm install
```

### Running Locally

```bash
npm run dev
```

The development server starts on port `3000`.

### Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start Vite development server |
| `npm run typecheck` | Run strict TypeScript type checking |
| `npm run lint:eslint` | Run ESLint checks |
| `npm run lint` | Run TypeScript + ESLint checks |
| `npm run format` | Format files with Prettier |
| `npm run format:check` | Verify formatting with Prettier |
| `npm run test:run` | Run Vitest unit & component tests once |
| `npm run build` | Build production static bundle to `dist/` |
| `npm run preview` | Preview the production build locally |

## Open-Source Philosophy

- Prefer open standards and open-source rendering engines (MapLibre GL JS, Apache ECharts, React, Tailwind CSS).
- Never depend on proprietary mapping SDKs or undisclosed server proxies.
- Keep licensing and attribution visible in both documentation and the rendered interface.

## Data Source Licensing Principles

See [DATA_SOURCES.md](./DATA_SOURCES.md) for the complete registry and policy distinction between **open-source software**, **open data**, and **free API access**.

## Contributing

1. Open an issue describing the proposed feature or public data source adapter (including license, CORS status, and rate limits).
2. Keep changes scoped to a single feature or adapter without coupling unrelated modules.
3. Validate external payloads with Zod and handle loading, empty, rate-limit, CORS, and invalid-response states explicitly.
4. Run `npm run lint`, `npm run test:run`, and `npm run build` before submitting a pull request.
