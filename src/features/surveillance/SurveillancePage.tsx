import {ModulePlaceholderPage} from '@/components/shared/ModulePlaceholderPage';

export function SurveillancePage() {
  return (
    <ModulePlaceholderPage
      spec={{
        id: 'surveillance',
        title: 'Surveillance',
        subtitle: 'Publicly mapped camera locations derived from open community tagging.',
        phase: 'Phase 06',
        category: 'surveillance',
        summary:
          'No camera coordinates or feeds are queried in Phase 01. Phase 06 will focus strictly on publicly contributed geospatial metadata (such as OpenStreetMap tags) with bounded queries.',
        plannedCapabilities: [
          'Viewport-restricted Overpass QL queries for publicly tagged surveillance nodes.',
          'Clustered density rendering in MapLibre GL JS with clear zoom-level thresholds.',
          'Metadata inspection showing tag provenance, mount type, and orientation when mapped.',
          'Respectful rate-limit controls preventing accidental bursts against public Overpass servers.',
        ],
        candidateSourceIds: ['osm-overpass'],
        architectureNotes:
          'This module maps publicly documented location metadata only and will never embed unauthorized private streams or bypass provider restrictions.',
      }}
    />
  );
}
