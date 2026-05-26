export type ApiHealthStatus = 'checking' | 'online' | 'offline';

export type ServiceStatus = 'operational' | 'degraded' | 'down';

export interface PlatformHealthState {
  api: ServiceStatus;
  database: ServiceStatus;
  redis: ServiceStatus;
  meilisearch: ServiceStatus;
}

const DEFAULT_PLATFORM_HEALTH: PlatformHealthState = {
  api: 'down',
  database: 'down',
  redis: 'down',
  meilisearch: 'down',
};

export interface ApiCapabilities {
  demoCheckout: boolean;
}

export const DEFAULT_API_CAPABILITIES: ApiCapabilities = {
  demoCheckout: false,
};

export function parseApiCapabilities(data: unknown): ApiCapabilities {
  if (!data || typeof data !== 'object' || !('capabilities' in data)) {
    return DEFAULT_API_CAPABILITIES;
  }

  const capabilities = (data as { capabilities?: { demo_checkout?: unknown } }).capabilities;

  return {
    demoCheckout: capabilities?.demo_checkout === true,
  };
}

export function resolveServiceStatus(s?: { status?: string }): ServiceStatus {
  if (s?.status === 'healthy') return 'operational';
  if (s?.status === 'unhealthy') return 'degraded';
  return 'down';
}

export function parsePlatformHealth(data: unknown): PlatformHealthState {
  const services =
    data && typeof data === 'object' && 'services' in data
      ? (data as { services?: Record<string, { status?: string }> }).services
      : undefined;

  return {
    api: resolveServiceStatus(services?.api),
    database: resolveServiceStatus(services?.database),
    redis: resolveServiceStatus(services?.redis),
    meilisearch: resolveServiceStatus(services?.meilisearch),
  };
}

export interface ApiHealthResult {
  status: Exclude<ApiHealthStatus, 'checking'>;
  statusCode?: number;
  reason?: string;
  checkedAt: number;
}

export type ApiHealthFetcher = (url: string, init?: RequestInit) => Promise<Response>;

const DEFAULT_API_BASE_URL = 'http://localhost:4000';
export const HEALTH_TIMEOUT_MS = 10000;

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    if (error.name === 'AbortError') {
      return 'Tiempo de espera agotado';
    }
    if (error.message.includes('aborted')) {
      return 'Tiempo de espera agotado';
    }
    return error.message;
  }
  return 'API no disponible';
}

export function normalizeApiBaseUrl(rawUrl = DEFAULT_API_BASE_URL): string {
  const trimmed = rawUrl.trim().replace(/\/+$/, '');
  return trimmed.replace(/\/graphql$/, '');
}

export function getApiHealthUrl(rawUrl?: string): string {
  return `${normalizeApiBaseUrl(rawUrl)}/health`;
}

export async function checkApiHealth(
  healthUrl: string,
  fetcher: ApiHealthFetcher = fetch,
  timeoutMs = HEALTH_TIMEOUT_MS,
): Promise<ApiHealthResult> {
  const controller = typeof AbortController === 'undefined' ? undefined : new AbortController();
  let timeoutId: ReturnType<typeof setTimeout> | undefined;

  if (controller) {
    timeoutId = setTimeout(() => {
      controller.abort();
    }, timeoutMs);
  }

  try {
    const response = await fetcher(healthUrl, {
      cache: 'no-store',
      method: 'GET',
      signal: controller?.signal,
    });

    if (timeoutId) {
      clearTimeout(timeoutId);
    }

    return {
      status: response.ok ? 'online' : 'offline',
      statusCode: response.status,
      reason: response.ok ? undefined : `Health check returned ${response.status}`,
      checkedAt: Date.now(),
    };
  } catch (error) {
    if (timeoutId) {
      clearTimeout(timeoutId);
    }

    return {
      status: 'offline',
      reason: getErrorMessage(error),
      checkedAt: Date.now(),
    };
  }
}

export async function checkApiHealthWithRetry(
  healthUrl: string,
  fetcher: ApiHealthFetcher = fetch,
  timeoutMs = HEALTH_TIMEOUT_MS,
): Promise<ApiHealthResult> {
  const first = await checkApiHealth(healthUrl, fetcher, timeoutMs);
  if (first.status === 'online') {
    return first;
  }

  return checkApiHealth(healthUrl, fetcher, timeoutMs);
}

export interface ApiHealthSnapshot {
  result: ApiHealthResult;
  services: PlatformHealthState;
  capabilities: ApiCapabilities;
}

async function readHealthPayload(
  response: Response,
): Promise<{ services: PlatformHealthState; capabilities: ApiCapabilities }> {
  try {
    const data: unknown = await response.json();
    return {
      services: parsePlatformHealth(data),
      capabilities: parseApiCapabilities(data),
    };
  } catch {
    return {
      services: DEFAULT_PLATFORM_HEALTH,
      capabilities: DEFAULT_API_CAPABILITIES,
    };
  }
}

export async function fetchApiHealthSnapshot(
  healthUrl: string,
  fetcher: ApiHealthFetcher = fetch,
  timeoutMs = HEALTH_TIMEOUT_MS,
): Promise<ApiHealthSnapshot> {
  const controller = typeof AbortController === 'undefined' ? undefined : new AbortController();
  let timeoutId: ReturnType<typeof setTimeout> | undefined;

  if (controller) {
    timeoutId = setTimeout(() => {
      controller.abort();
    }, timeoutMs);
  }

  try {
    const response = await fetcher(healthUrl, {
      cache: 'no-store',
      method: 'GET',
      signal: controller?.signal,
    });

    if (timeoutId) {
      clearTimeout(timeoutId);
    }

    if (!response.ok) {
      const { services, capabilities } = await readHealthPayload(response);

      return {
        result: {
          status: 'offline',
          statusCode: response.status,
          reason: `Health check returned ${response.status}`,
          checkedAt: Date.now(),
        },
        services,
        capabilities,
      };
    }

    const { services, capabilities } = await readHealthPayload(response);

    return {
      result: {
        status: 'online',
        statusCode: response.status,
        checkedAt: Date.now(),
      },
      services,
      capabilities,
    };
  } catch (error) {
    if (timeoutId) {
      clearTimeout(timeoutId);
    }

    return {
      result: {
        status: 'offline',
        reason: getErrorMessage(error),
        checkedAt: Date.now(),
      },
      services: DEFAULT_PLATFORM_HEALTH,
      capabilities: DEFAULT_API_CAPABILITIES,
    };
  }
}

export async function fetchApiHealthSnapshotWithRetry(
  healthUrl: string,
  fetcher: ApiHealthFetcher = fetch,
  timeoutMs = HEALTH_TIMEOUT_MS,
): Promise<ApiHealthSnapshot> {
  const first = await fetchApiHealthSnapshot(healthUrl, fetcher, timeoutMs);
  if (first.result.status === 'online') {
    return first;
  }

  return fetchApiHealthSnapshot(healthUrl, fetcher, timeoutMs);
}
