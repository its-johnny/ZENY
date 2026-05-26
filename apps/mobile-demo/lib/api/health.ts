export type BackendHealthStatus = 'checking' | 'online' | 'offline';

export interface ApiCapabilities {
  demoCheckout: boolean;
}

export const DEFAULT_API_CAPABILITIES: ApiCapabilities = {
  demoCheckout: false,
};

export interface BackendHealthResult {
  status: Exclude<BackendHealthStatus, 'checking'>;
  statusCode?: number;
  reason?: string;
  checkedAt: number;
  capabilities: ApiCapabilities;
}

export type BackendHealthFetcher = (url: string, init?: RequestInit) => Promise<Response>;

const HEALTH_TIMEOUT_MS = 3000;

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  return 'No se pudo conectar con la API';
}

export function parseApiCapabilities(data: unknown): ApiCapabilities {
  if (!data || typeof data !== 'object' || !('capabilities' in data)) {
    return DEFAULT_API_CAPABILITIES;
  }

  const capabilities = (data as { capabilities?: { demo_checkout?: unknown } }).capabilities;

  return {
    demoCheckout: capabilities?.demo_checkout === true,
  };
}

async function readHealthPayload(
  response: Response,
): Promise<ApiCapabilities> {
  try {
    const data: unknown = await response.json();
    return parseApiCapabilities(data);
  } catch {
    return DEFAULT_API_CAPABILITIES;
  }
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

    const capabilities = await readHealthPayload(response);

    return {
      status: response.ok ? 'online' : 'offline',
      statusCode: response.status,
      reason: response.ok ? undefined : `La API respondio con estado ${response.status}`,
      checkedAt: Date.now(),
      capabilities,
    };
  } catch (error) {
    return {
      status: 'offline',
      reason: getErrorMessage(error),
      checkedAt: Date.now(),
      capabilities: DEFAULT_API_CAPABILITIES,
    };
  } finally {
    if (timeout) {
      clearTimeout(timeout);
    }
  }
}
