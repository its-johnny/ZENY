export type BackendHealthStatus = 'checking' | 'online' | 'offline';

export interface BackendHealthResult {
  status: Exclude<BackendHealthStatus, 'checking'>;
  statusCode?: number;
  reason?: string;
  checkedAt: number;
}

export type BackendHealthFetcher = (url: string, init?: RequestInit) => Promise<Response>;

const HEALTH_TIMEOUT_MS = 3000;

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  return 'No se pudo conectar con la API';
}

export async function checkBackendHealth(
  healthUrl: string,
  fetcher: BackendHealthFetcher = fetch,
  timeoutMs = HEALTH_TIMEOUT_MS,
): Promise<BackendHealthResult> {
  const controller = typeof AbortController === 'undefined' ? undefined : new AbortController();
  const timeout = controller
    ? setTimeout(() => controller.abort(), timeoutMs)
    : undefined;

  try {
    const response = await fetcher(healthUrl, {
      method: 'GET',
      signal: controller?.signal,
    });

    return {
      status: response.ok ? 'online' : 'offline',
      statusCode: response.status,
      reason: response.ok ? undefined : `La API respondio con estado ${response.status}`,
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
