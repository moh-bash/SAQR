import {ModulePlaceholderPage} from '@/components/shared/ModulePlaceholderPage';

export function AircraftPage() {
  return (
    <ModulePlaceholderPage
      spec={{
        id: 'aircraft',
        title: 'Aircraft',
        subtitle: 'Live ADS-B aircraft state vectors where browser-compatible open access permits.',
        phase: 'Phase 05',
        category: 'aviation',
        summary:
          'No live aircraft tracking or simulated flight telemetry is active. Phase 05 will evaluate CORS headers, anonymous quotas, and licensing terms before enabling optional viewport polling.',
        plannedCapabilities: [
          'Viewport-bounded state vector requests with explicit rate-limit backoff handling.',
          'Graceful fallback messaging when anonymous provider credit quotas are exhausted.',
          'Optional user-triggered refresh rather than aggressive background polling.',
          'Clear attribution and non-commercial usage notices directly alongside map layers.',
        ],
        candidateSourceIds: ['opensky-network'],
        architectureNotes:
          'Because Global Pulse has no backend proxy, aircraft tracking depends strictly on browser-allowed headers and provider-imposed anonymous rate limits.',
      }}
    />
  );
}
