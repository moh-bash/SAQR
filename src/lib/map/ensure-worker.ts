import {setWorkerUrl} from 'maplibre-gl';

let configured = false;

/**
 * Configures MapLibre GL JS v6 to load its self-contained ES module worker
 * from /vendor/maplibre-gl-worker.mjs instead of relative to Vite's
 * pre-bundled deps directory (node_modules/.vite/deps/).
 */
export function ensureMapLibreWorker(): void {
  if (configured || typeof window === 'undefined') {
    return;
  }
  try {
    const workerUrl = new URL('/vendor/maplibre-gl-worker.mjs', window.location.origin).href;
    setWorkerUrl(workerUrl);
    configured = true;
  } catch {
    // Ignore in non-browser/test environments
  }
}
