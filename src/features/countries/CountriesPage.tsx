import {ModulePlaceholderPage} from '@/components/shared/ModulePlaceholderPage';

export function CountriesPage() {
  return (
    <ModulePlaceholderPage
      spec={{
        id: 'countries',
        title: 'Countries',
        subtitle: 'Sovereign states, administrative codes, capitals, regions, and vector boundaries.',
        phase: 'Phase 02',
        category: 'geography',
        summary:
          'No country records are fetched yet. Phase 02 will connect independent public geography datasets and render country boundaries directly inside the MapLibre canvas.',
        plannedCapabilities: [
          'Searchable directory of countries using TanStack Table with ISO alpha-2/alpha-3 filters.',
          'Interactive choropleth and boundary selection on the MapLibre GL JS viewport.',
          'Country profile views showing official codes, currencies, languages, and regions.',
          'Schema-validated browser caching via TanStack Query and Zod.',
        ],
        candidateSourceIds: ['natural-earth', 'rest-countries'],
        architectureNotes:
          'Static Natural Earth geometry assets should be trimmed and bundled or fetched from a CORS-enabled mirror to avoid overloading community servers.',
      }}
    />
  );
}
