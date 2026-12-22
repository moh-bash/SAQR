import {ModulePlaceholderPage} from '@/components/shared/ModulePlaceholderPage';

export function IndicatorsPage() {
  return (
    <ModulePlaceholderPage
      spec={{
        id: 'indicators',
        title: 'Global Indicators',
        subtitle: 'Economic, environmental, energy, and human development open time-series datasets.',
        phase: 'Phase 08',
        category: 'indicators',
        summary:
          'No indicator series are loaded yet. Phase 08 will provide interactive multi-series exploration using Apache ECharts backed by schema-validated public open-data endpoints.',
        plannedCapabilities: [
          'Unified indicator catalog spanning economy, emissions, energy, and development.',
          'Side-by-side multi-country chart comparisons with synchronized axis tooltips.',
          'Explicit missing-year gap handling so incomplete series are never interpolated silently.',
          'Client-side CSV/JSON export preserving original source citations and licenses.',
        ],
        candidateSourceIds: ['world-bank-indicators'],
        architectureNotes:
          'Indicators will maintain strict unit labeling and original provider series identifiers to keep comparisons verifiable.',
      }}
    />
  );
}
