export type SourceCategory =
  | 'geography'
  | 'demographics'
  | 'airports'
  | 'aviation'
  | 'surveillance'
  | 'infrastructure'
  | 'indicators'
  | 'basemap';

export type CorsCompatibility =
  | 'supported'
  | 'partial'
  | 'restricted'
  | 'unknown';

export type AuthRequirement =
  | 'none'
  | 'optional-key'
  | 'required-key'
  | 'oauth';

export type ConnectionStatus =
  | 'planned'
  | 'not-configured'
  | 'connecting'
  | 'connected'
  | 'empty'
  | 'rate-limited'
  | 'cors-blocked'
  | 'error'
  | 'unsupported';

export type DataSourceErrorCode =
  | 'NETWORK_ERROR'
  | 'CORS_BLOCKED'
  | 'RATE_LIMITED'
  | 'INVALID_RESPONSE'
  | 'EMPTY_RESPONSE'
  | 'UNSUPPORTED_BROWSER_REQUEST'
  | 'TIMEOUT'
  | 'HTTP_ERROR';

export interface DataSourceError {
  code: DataSourceErrorCode;
  message: string;
  sourceId: string;
  statusCode?: number;
  retryAfterMs?: number;
  details?: string;
  timestamp: string;
}

export interface SourceMetadata {
  id: string;
  name: string;
  provider: string;
  description: string;
  category: SourceCategory;
  documentationUrl: string;
  endpointUrl: string;
  license: string;
  licenseType: 'open-data' | 'open-source' | 'public-domain' | 'api-terms-restricted';
  authRequirement: AuthRequirement;
  corsCompatibility: CorsCompatibility;
  rateLimits: string;
  updateFrequency: string;
  lastSuccessfulUpdate: string | null;
  status: ConnectionStatus;
  plannedPhase: string;
  browserNotes: string;
}

export type RequestLifecycleState =
  | 'idle'
  | 'loading'
  | 'success'
  | 'empty'
  | 'error';

export interface DataResponseEnvelope<T> {
  sourceId: string;
  state: RequestLifecycleState;
  data: T | null;
  error: DataSourceError | null;
  fetchedAt: string | null;
  recordCount: number;
}

export interface UpdateLogEntry {
  id: string;
  sourceId: string;
  sourceName: string;
  status: ConnectionStatus;
  message: string;
  timestamp: string;
}
