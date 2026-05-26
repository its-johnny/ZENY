'use client';

import { AlertTriangle, RefreshCw } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import {
  fetchApiHealthSnapshotWithRetry,
  getApiHealthUrl,
  type ApiHealthResult,
  type ApiHealthStatus,
} from '@/lib/api/health';
import { useApiHealthStore } from '@/lib/api/health-store';

function subscribeToReducedMotion(onStoreChange: () => void) {
  const media = window.matchMedia('(prefers-reduced-motion: reduce)');
  media.addEventListener('change', onStoreChange);
  return () => media.removeEventListener('change', onStoreChange);
}

function getReducedMotionSnapshot() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function getReducedMotionServerSnapshot() {
  return false;
}

function usePrefersReducedMotion() {
  return useSyncExternalStore(
    subscribeToReducedMotion,
    getReducedMotionSnapshot,
    getReducedMotionServerSnapshot,
  );
}

interface ApiHealthState {
  status: ApiHealthStatus;
  statusCode?: number;
  reason?: string;
  checkedAt?: number;
}

const HEALTH_URL = getApiHealthUrl(process.env.NEXT_PUBLIC_API_URL);
const POLL_INTERVAL_MS = 15000;

export function ApiHealthBanner() {
  const [health, setHealth] = useState<ApiHealthState>({ status: 'checking' });
  const [refreshing, setRefreshing] = useState(false);
  const inFlightRef = useRef(false);
  const prefersReducedMotion = usePrefersReducedMotion();
  const setBannerStatus = useApiHealthStore((s) => s.setBannerStatus);
  const setServices = useApiHealthStore((s) => s.setServices);
  const setServicesLoading = useApiHealthStore((s) => s.setServicesLoading);

  const applyResult = useCallback(
    (result: ApiHealthResult) => {
      setHealth(result);
      setBannerStatus(result.status);
    },
    [setBannerStatus],
  );

  const runCheck = useCallback(
    async (active: () => boolean): Promise<ApiHealthResult | null> => {
      if (inFlightRef.current) {
        return null;
      }

      inFlightRef.current = true;
      if (active()) {
        setServicesLoading(true);
      }
      try {
        const snapshot = await fetchApiHealthSnapshotWithRetry(HEALTH_URL);
        if (active()) {
          setServices(snapshot.services);
        }
        return snapshot.result;
      } finally {
        inFlightRef.current = false;
        if (active()) {
          setServicesLoading(false);
        }
      }
    },
    [setServices, setServicesLoading],
  );

  const refresh = useCallback(async () => {
    let active = true;
    setRefreshing(true);
    try {
      const result = await runCheck(() => active);
      if (active && result) {
        applyResult(result);
      }
    } finally {
      if (active) {
        setRefreshing(false);
      }
    }
  }, [applyResult, runCheck]);

  useEffect(() => {
    let active = true;
    const isActive = () => active;

    const run = async () => {
      const result = await runCheck(isActive);
      if (active && result) {
        applyResult(result);
      }
    };

    void run();
    const interval = window.setInterval(() => {
      void run();
    }, POLL_INTERVAL_MS);

    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, [applyResult, runCheck]);

  const reason = health.statusCode ? `Estado ${health.statusCode}` : health.reason ?? 'Sin respuesta';

  return (
    <AnimatePresence>
      {health.status === 'offline' ? (
        <motion.div
          key="api-health-offline"
          role="status"
          aria-live="polite"
          initial={prefersReducedMotion ? false : { y: -40, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={prefersReducedMotion ? undefined : { y: -40, opacity: 0 }}
          transition={{ duration: prefersReducedMotion ? 0 : 0.25, ease: 'easeOut' }}
          className="relative z-[60] border-b border-amber-300/30 bg-[#1a1210]/90 px-4 py-3 text-white shadow-lg backdrop-blur-xl"
        >
          <div className="mx-auto flex max-w-7xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-300" aria-hidden="true" />
              <div className="min-w-0">
                <p className="text-sm font-semibold">Backend apagado</p>
                <p className="text-sm text-white/78">
                  La web no puede conectar con la API en{' '}
                  <span className="break-all font-medium text-white">{HEALTH_URL}</span>. Arranca Phoenix en
                  localhost:4000 para login, eventos y compras.
                </p>
                <p className="text-xs text-amber-200">{reason}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => void refresh()}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md border border-white/15 bg-white/10 px-4 py-2 text-sm font-semibold text-white transition hover:bg-white/16 focus-visible:ring-2 focus-visible:ring-amber-200"
              aria-label="Reintentar conexion con la API"
              disabled={refreshing}
            >
              <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} aria-hidden="true" />
              Reintentar
            </button>
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
