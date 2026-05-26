import { useCallback, useEffect, useState } from 'react';
import {
  checkBackendHealth,
  DEFAULT_API_CAPABILITIES,
  type ApiCapabilities,
  type BackendHealthResult,
  type BackendHealthStatus,
} from '@/lib/api/health';
import { runtimeConfig } from '@/lib/config/runtime';

interface ApiHealthState {
  status: BackendHealthStatus;
  statusCode?: number;
  reason?: string;
  checkedAt?: number;
  capabilities: ApiCapabilities;
  refresh: () => Promise<void>;
}

const POLL_INTERVAL_MS = 15000;

export function useApiHealth(healthUrl = runtimeConfig.healthUrl): ApiHealthState {
  const [health, setHealth] = useState<Omit<ApiHealthState, 'refresh'>>({
    status: 'checking',
    capabilities: DEFAULT_API_CAPABILITIES,
  });

  const applyResult = useCallback((result: BackendHealthResult) => {
    setHealth(result);
  }, []);

  const refresh = useCallback(async () => {
    applyResult(await checkBackendHealth(healthUrl));
  }, [applyResult, healthUrl]);

  useEffect(() => {
    let active = true;

    const run = async () => {
      const result = await checkBackendHealth(healthUrl);
      if (active) {
        applyResult(result);
      }
    };

    void run();
    const interval = setInterval(() => {
      void run();
    }, POLL_INTERVAL_MS);

    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [applyResult, healthUrl]);

  return {
    ...health,
    refresh,
  };
}

export function useDemoCheckoutCapability(healthUrl = runtimeConfig.healthUrl): {
  demoCheckout: boolean;
  loading: boolean;
} {
  const { capabilities, status } = useApiHealth(healthUrl);
  return {
    demoCheckout: capabilities.demoCheckout,
    loading: status === 'checking',
  };
}
