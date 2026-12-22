import type {ZodType} from 'zod';
import {APP_CONFIG} from '@/config/app.config';
import {createDataSourceError, DataSourceRequestError} from '@/lib/utils/errors';

export interface BrowserFetchOptions<T> {
  sourceId: string;
  url: string;
  schema: ZodType<T>;
  timeoutMs?: number;
  signal?: AbortSignal;
  headers?: Record<string, string>;
}

function parseRetryAfterMs(headerValue: string | null): number | undefined {
  if (!headerValue) return undefined;
  const seconds = Number(headerValue);
  if (Number.isFinite(seconds) && seconds >= 0) {
    return seconds * 1000;
  }
  const parsedDate = Date.parse(headerValue);
  if (!Number.isNaN(parsedDate)) {
    return Math.max(0, parsedDate - Date.now());
  }
  return undefined;
}

/**
 * Direct browser-to-provider HTTP client for frontend-only open data access.
 * Enforces timeouts, classifies rate-limits and likely CORS/network failures,
 * and validates payloads against a Zod schema before returning typed data.
 */
export async function fetchPublicJson<T>({
  sourceId,
  url,
  schema,
  timeoutMs = APP_CONFIG.queryDefaults.requestTimeoutMs,
  signal,
  headers,
}: BrowserFetchOptions<T>): Promise<T> {
  const controller = new AbortController();
  const timer = globalThis.setTimeout(() => controller.abort('timeout'), timeoutMs);

  const onExternalAbort = () => controller.abort('aborted');
  if (signal) {
    if (signal.aborted) {
      globalThis.clearTimeout(timer);
      throw new DataSourceRequestError(
        createDataSourceError({
          code: 'NETWORK_ERROR',
          sourceId,
          message: 'Request was cancelled before starting.',
        }),
      );
    }
    signal.addEventListener('abort', onExternalAbort, {once: true});
  }

  try {
    const response = await fetch(url, {
      method: 'GET',
      mode: 'cors',
      credentials: 'omit',
      headers: {
        Accept: 'application/json',
        ...headers,
      },
      signal: controller.signal,
    });

    if (response.status === 429) {
      throw new DataSourceRequestError(
        createDataSourceError({
          code: 'RATE_LIMITED',
          sourceId,
          statusCode: 429,
          retryAfterMs: parseRetryAfterMs(response.headers.get('Retry-After')),
          message: 'Provider rate limit exceeded.',
        }),
      );
    }

    if (!response.ok) {
      throw new DataSourceRequestError(
        createDataSourceError({
          code: 'HTTP_ERROR',
          sourceId,
          statusCode: response.status,
          message: `HTTP ${response.status} ${response.statusText}`.trim(),
        }),
      );
    }

    let rawJson: unknown;
    try {
      rawJson = await response.json();
    } catch {
      throw new DataSourceRequestError(
        createDataSourceError({
          code: 'INVALID_RESPONSE',
          sourceId,
          message: 'Response body could not be parsed as JSON.',
        }),
      );
    }

    const parsed = schema.safeParse(rawJson);
    if (!parsed.success) {
      throw new DataSourceRequestError(
        createDataSourceError({
          code: 'INVALID_RESPONSE',
          sourceId,
          message: 'Response payload failed schema validation.',
          details: parsed.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`).join('; '),
        }),
      );
    }

    return parsed.data;
  } catch (error) {
    if (error instanceof DataSourceRequestError) {
      throw error;
    }

    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new DataSourceRequestError(
        createDataSourceError({
          code: 'TIMEOUT',
          sourceId,
          message: `Request exceeded ${timeoutMs}ms timeout.`,
        }),
      );
    }

    if (controller.signal.aborted && controller.signal.reason === 'timeout') {
      throw new DataSourceRequestError(
        createDataSourceError({
          code: 'TIMEOUT',
          sourceId,
          message: `Request exceeded ${timeoutMs}ms timeout.`,
        }),
      );
    }

    // Browsers throw TypeError on both offline failures and CORS denials without exposing details.
    if (error instanceof TypeError) {
      throw new DataSourceRequestError(
        createDataSourceError({
          code: 'CORS_BLOCKED',
          sourceId,
          message: 'Direct browser fetch failed due to a CORS policy or network error.',
          details: error.message,
        }),
      );
    }

    throw new DataSourceRequestError(
      createDataSourceError({
        code: 'NETWORK_ERROR',
        sourceId,
        message: error instanceof Error ? error.message : 'Unexpected network error.',
      }),
    );
  } finally {
    globalThis.clearTimeout(timer);
    if (signal) {
      signal.removeEventListener('abort', onExternalAbort);
    }
  }
}
