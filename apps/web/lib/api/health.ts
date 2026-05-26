export type ApiHealthStatus = 'checking' | 'online' | 'offline';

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
      controller.abort('timeout');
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
