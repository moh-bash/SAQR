import {ModulePlaceholderPage} from '@/components/shared/ModulePlaceholderPage';

export function PopulationPage() {
  return (
    <ModulePlaceholderPage
      spec={{
        id: 'population',
        title: 'Population',
        subtitle: 'Demographic distributions, urbanization rates, and historical population time series.',
        phase: 'Phase 03',
        category: 'demographics',
        summary:
          'No demographic statistics are displayed in Phase 01. Historical series and visualizations powered by Apache ECharts will be wired once the World Bank adapter is implemented.',
        plannedCapabilities: [
          'Multi-country historical population comparisons using Apache ECharts line and bar views.',
          'Urban versus rural distribution breakdowns with explicit reporting years and units.',
          'Sortable demographic index table with missing-value transparency.',
          'Source attribution linking directly to indicator definitions and methodology.',
        ],
        candidateSourceIds: ['world-bank-indicators'],
        architectureNotes:
          'All figures will carry their provider observation year and licensing metadata rather than blending unattributed estimates.',
      }}
    />
  );
}
