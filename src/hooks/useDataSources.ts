import {useMemo} from 'react';
import {
  getSourcesByCategory,
  getSourcesSummary,
  INITIAL_UPDATE_LOG,
  SOURCE_REGISTRY,
} from '@/services/sources/source-registry';
import type {SourceCategory} from '@/types/data-source';

export function useDataSources(category?: SourceCategory) {
  const sources = useMemo(
    () => (category ? getSourcesByCategory(category) : SOURCE_REGISTRY),
    [category],
  );
  const summary = useMemo(() => getSourcesSummary(), []);

  return {
    sources,
    summary,
    updateLog: INITIAL_UPDATE_LOG,
  };
}
