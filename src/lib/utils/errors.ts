import type {DataSourceError, DataSourceErrorCode} from '@/types/data-source';

export class DataSourceRequestError extends Error {
  public readonly info: DataSourceError;

  constructor(info: DataSourceError) {
    super(info.message);
    this.name = 'DataSourceRequestError';
    this.info = info;
  }
}

export function createDataSourceError(params: {
  code: DataSourceErrorCode;
  sourceId: string;
  message: string;
  statusCode?: number;
  retryAfterMs?: number;
  details?: string;
}): DataSourceError {
  return {
    code: params.code,
    sourceId: params.sourceId,
    message: params.message,
    statusCode: params.statusCode,
    retryAfterMs: params.retryAfterMs,
    details: params.details,
    timestamp: new Date().toISOString(),
  };
}

export function getHumanErrorMessage(error: DataSourceError): string {
  switch (error.code) {
    case 'CORS_BLOCKED':
      return 'This provider blocked direct browser access (CORS restriction).';
    case 'RATE_LIMITED':
      return error.retryAfterMs
        ? `Rate limit reached. Try again in ${Math.ceil(error.retryAfterMs / 1000)}s.`
        : 'Provider rate limit reached. Please wait before retrying.';
    case 'INVALID_RESPONSE':
      return 'Received data did not match the expected schema.';
    case 'EMPTY_RESPONSE':
      return 'Provider returned no matching records.';
    case 'TIMEOUT':
      return 'Request timed out before the provider responded.';
    case 'UNSUPPORTED_BROWSER_REQUEST':
      return 'This dataset cannot be queried directly from a browser without external permissions.';
    case 'HTTP_ERROR':
      return error.statusCode
        ? `Provider responded with HTTP status ${error.statusCode}.`
        : 'Provider returned an HTTP error response.';
    case 'NETWORK_ERROR':
    default:
      return error.message || 'Unable to reach the external data provider.';
  }
}
