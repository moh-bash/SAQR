import {ModulePlaceholderPage} from '@/components/shared/ModulePlaceholderPage';

export function AirportsPage() {
  return (
    <ModulePlaceholderPage
      spec={{
        id: 'airports',
        title: 'Airports',
        subtitle: 'Global civil airports, runways, elevations, and ICAO/IATA reference codes.',
        phase: 'Phase 04',
        category: 'airports',
        summary:
          'Airport catalogs and clustered point markers are deferred to Phase 04. The MapLibre layer utility already includes clustering configuration ready for civil aviation datasets.',
        plannedCapabilities: [
          'Client-side parsing and caching of public-domain airport CSV snapshots.',
          'Clustered GeoJSON point rendering on the MapLibre GL JS canvas.',
          'Filtering by airport type, region, scheduled service flag, and elevation unit preference.',
          'Runway specification table powered by TanStack Table.',
        ],
        candidateSourceIds: ['ourairports'],
        architectureNotes:
          'Because global airport CSV datasets are multi-megabyte files, Phase 04 will parse records incrementally or inside a Web Worker to maintain UI responsiveness.',
      }}
    />
  );
}
