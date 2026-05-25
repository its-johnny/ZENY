export type ApiHealthStatus = 'checking' | 'online' | 'offline';

export interface ApiHealthResult {
  status: Exclude<ApiHealthStatus, 'checking'>;
  statusCode?: number;
  reason?: string;
  checkedAt: number;
}

export type ApiHealthFetcher = (url: string, init?: RequestInit) => Promise<Response>;

const DEFAULT_API_BASE_URL = 'http://localhost:4000';
const HEALTH_TIMEOUT_MS = 3000;

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  return 'API unavailable';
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
  const timeout = controller
    ? setTimeout(() => controller.abort(), timeoutMs)
    : undefined;

  try {
    const response = await fetcher(healthUrl, {
      cache: 'no-store',
      method: 'GET',
      signal: controller?.signal,
    });

    return {
      status: response.ok ? 'online' : 'offline',
      statusCode: response.status,
      reason: response.ok ? undefined : `Health check returned ${response.status}`,
      checkedAt: Date.now(),
    };
  } catch (error) {
    return {
      status: 'offline',
      reason: getErrorMessage(error),
      checkedAt: Date.now(),
    };
  } finally {
    if (timeout) {
      clearTimeout(timeout);
    }
  }
}
