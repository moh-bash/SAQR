import {describe, expect, it} from 'vitest';
import {
  getSourceById,
  getSourcesSummary,
  INITIAL_UPDATE_LOG,
  SOURCE_REGISTRY,
} from '@/services/sources/source-registry';

describe('SOURCE_REGISTRY', () => {
  it('contains unique source IDs and valid documentation URLs', () => {
    const ids = new Set(SOURCE_REGISTRY.map((source) => source.id));
    expect(ids.size).toBe(SOURCE_REGISTRY.length);
    for (const source of SOURCE_REGISTRY) {
      expect(source.documentationUrl.startsWith('https://')).toBe(true);
      expect(source.lastSuccessfulUpdate).toBeNull();
    }
  });

  it('reports accurate connected source counts for integrated Atlas feeds', () => {
    const summary = getSourcesSummary();
    expect(summary.total).toBe(SOURCE_REGISTRY.length);
    expect(summary.connected).toBeGreaterThanOrEqual(4);
    expect(getSourceById('radio-browser')?.provider).toBe('Radio Browser Contributors');
    expect(getSourceById('adsb-lol')?.category).toBe('aviation');
    expect(INITIAL_UPDATE_LOG).toHaveLength(0);
  });

  it('resolves known source by id', () => {
    const source = getSourceById('world-bank-indicators');
    expect(source?.provider).toBe('The World Bank Group');
    expect(getSourceById('nonexistent-source')).toBeUndefined();
  });
});
