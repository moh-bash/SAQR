import type {DataSourceAdapter} from './base-adapter';

/**
 * Runtime registry mapping source IDs to independent adapter instances.
 * New providers can be registered in subsequent phases without modifying unrelated features.
 */
class AdapterRegistry {
  private readonly adapters = new Map<string, DataSourceAdapter<unknown, unknown>>();

  register<TParams, TNormalized>(adapter: DataSourceAdapter<TParams, TNormalized>): void {
    this.adapters.set(
      adapter.metadata.id,
      adapter as DataSourceAdapter<unknown, unknown>,
    );
  }

  get<TParams = unknown, TNormalized = unknown>(
    sourceId: string,
  ): DataSourceAdapter<TParams, TNormalized> | undefined {
    return this.adapters.get(sourceId) as DataSourceAdapter<TParams, TNormalized> | undefined;
  }

  has(sourceId: string): boolean {
    return this.adapters.has(sourceId);
  }

  listIds(): string[] {
    return Array.from(this.adapters.keys());
  }

  count(): number {
    return this.adapters.size;
  }
}

export const adapterRegistry = new AdapterRegistry();
