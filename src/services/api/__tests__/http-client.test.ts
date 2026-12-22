import {afterEach, describe, expect, it, vi} from 'vitest';
import {z} from 'zod';
import {fetchPublicJson} from '@/services/api/http-client';
import {DataSourceRequestError} from '@/lib/utils/errors';

const SampleSchema = z.object({name: z.string()});

describe('fetchPublicJson', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('returns validated JSON payload on HTTP 200', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({name: 'Global Pulse'}), {
          status: 200,
          headers: {'Content-Type': 'application/json'},
        }),
      ),
    );

    const data = await fetchPublicJson({
      sourceId: 'test-source',
      url: 'https://example.org/data.json',
      schema: SampleSchema,
    });
    expect(data).toEqual({name: 'Global Pulse'});
  });

  it('classifies HTTP 429 as RATE_LIMITED error', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response('Too many requests', {
          status: 429,
          headers: {'Retry-After': '15'},
        }),
      ),
    );

    await expect(
      fetchPublicJson({
        sourceId: 'test-source',
        url: 'https://example.org/data.json',
        schema: SampleSchema,
      }),
    ).rejects.toSatisfy((error: unknown) => {
      return (
        error instanceof DataSourceRequestError &&
        error.info.code === 'RATE_LIMITED' &&
        error.info.retryAfterMs === 15_000
      );
    });
  });

  it('classifies schema mismatches as INVALID_RESPONSE', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({wrongField: 42}), {
          status: 200,
          headers: {'Content-Type': 'application/json'},
        }),
      ),
    );

    await expect(
      fetchPublicJson({
        sourceId: 'test-source',
        url: 'https://example.org/data.json',
        schema: SampleSchema,
      }),
    ).rejects.toSatisfy((error: unknown) => {
      return error instanceof DataSourceRequestError && error.info.code === 'INVALID_RESPONSE';
    });
  });
});
