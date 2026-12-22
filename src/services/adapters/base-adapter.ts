import type {ZodType} from 'zod';
import {fetchPublicJson} from '@/services/api/http-client';
import {createDataSourceError, DataSourceRequestError} from '@/lib/utils/errors';
import type {DataResponseEnvelope, SourceMetadata} from '@/types/data-source';

export interface DataSourceAdapter<TParams, TNormalized> {
  readonly metadata: SourceMetadata;
  fetch(params: TParams, signal?: AbortSignal): Promise<DataResponseEnvelope<TNormalized>>;
}

export abstract class BaseHttpSourceAdapter<TParams, TRaw, TNormalized>
  implements DataSourceAdapter<TParams, TNormalized>
{
  public abstract readonly metadata: SourceMetadata;
  protected abstract readonly schema: ZodType<TRaw>;

  protected abstract buildUrl(params: TParams): string;
  protected abstract normalize(raw: TRaw): TNormalized;
  protected abstract countRecords(data: TNormalized): number;

  public async fetch(
    params: TParams,
    signal?: AbortSignal,
  ): Promise<DataResponseEnvelope<TNormalized>> {
    if (this.metadata.corsCompatibility === 'restricted') {
      return {
        sourceId: this.metadata.id,
        state: 'error',
        data: null,
        error: createDataSourceError({
          code: 'UNSUPPORTED_BROWSER_REQUEST',
          sourceId: this.metadata.id,
          message: 'Direct browser requests are restricted by this provider.',
        }),
        fetchedAt: null,
        recordCount: 0,
      };
    }

    try {
      const url = this.buildUrl(params);
      const raw = await fetchPublicJson({
        sourceId: this.metadata.id,
        url,
        schema: this.schema,
        signal,
      });
      const data = this.normalize(raw);
      const recordCount = this.countRecords(data);
      const fetchedAt = new Date().toISOString();

      if (recordCount === 0) {
        return {
          sourceId: this.metadata.id,
          state: 'empty',
          data,
          error: null,
          fetchedAt,
          recordCount: 0,
        };
      }

      return {
        sourceId: this.metadata.id,
        state: 'success',
        data,
        error: null,
        fetchedAt,
        recordCount,
      };
    } catch (error) {
      if (error instanceof DataSourceRequestError) {
        return {
          sourceId: this.metadata.id,
          state: 'error',
          data: null,
          error: error.info,
          fetchedAt: null,
          recordCount: 0,
        };
      }

      return {
        sourceId: this.metadata.id,
        state: 'error',
        data: null,
        error: createDataSourceError({
          code: 'NETWORK_ERROR',
          sourceId: this.metadata.id,
          message: error instanceof Error ? error.message : 'Adapter execution failed.',
        }),
        fetchedAt: null,
        recordCount: 0,
      };
    }
  }
}
