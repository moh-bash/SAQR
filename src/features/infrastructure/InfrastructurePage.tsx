import {ModulePlaceholderPage} from '@/components/shared/ModulePlaceholderPage';

export function InfrastructurePage() {
  return (
    <ModulePlaceholderPage
      spec={{
        id: 'infrastructure',
        title: 'Infrastructure',
        subtitle: 'Energy generation assets, transmission networks, ports, and communications corridors.',
        phase: 'Phase 07',
        category: 'infrastructure',
        summary:
          'Global infrastructure layers will be integrated in Phase 07 once candidate static open datasets are evaluated for license compatibility, payload size, and browser memory impact.',
        plannedCapabilities: [
          'Line and point GeoJSON layers for power plants, substations, and major transit nodes.',
          'Fuel-mix and capacity summaries visualized with Apache ECharts.',
          'Asset provenance inspection displaying dataset vintage and open-data license.',
          'Client-side bounding box culling for smooth panning at global zoom levels.',
        ],
        candidateSourceIds: ['open-energy-infra', 'osm-overpass'],
        architectureNotes:
          'Heavy vector datasets will require simplified geometries or static tiling strategies to keep the frontend-only bundle responsive.',
      }}
    />
  );
}
