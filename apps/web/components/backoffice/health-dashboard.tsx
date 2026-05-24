'use client';

import { useCallback, useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { StatsCard } from './stats-card';

// ---------------------------------------------------------------------------
// Types — aligned with the actual /health endpoint response
// ---------------------------------------------------------------------------

interface ServiceHealth {
  status: 'healthy' | 'unhealthy';
  error?: string;
}

interface HealthData {
  status: string;
  timestamp: string;
  services: {
    database?: ServiceHealth;
    redis?: ServiceHealth;
    meilisearch?: ServiceHealth;
    api?: ServiceHealth;
  };
}

type CardStatus = 'ok' | 'degraded' | 'error' | 'unknown';

function toCardStatus(s: string | undefined): CardStatus {
  if (s === 'healthy') return 'ok';
  if (s === 'unhealthy') return 'error';
  return 'unknown';
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function HealthDashboard() {
  const [health, setHealth] = useState<HealthData | null>(null);
  const [loading, setLoading] = useState(true);
  const [lastChecked, setLastChecked] = useState<Date | null>(null);
  const [fetchError, setFetchError] = useState(false);
  const t = useTranslations('dashboard');
  const tc = useTranslations('common');

  function toCardValue(s: string | undefined): string {
    if (s === 'healthy') return t('ok');
    if (s === 'unhealthy') return t('error');
    return t('na');
  }

  const fetchHealth = useCallback(async () => {
    setLoading(true);
    setFetchError(false);
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000);
    try {
      let apiUrl = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';
      if (apiUrl.endsWith('/graphql')) {
        apiUrl = apiUrl.replace(/\/graphql$/, '');
      }
      const res = await fetch(`${apiUrl}/health`, { signal: controller.signal });
      clearTimeout(timeoutId);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as HealthData;
      setHealth(data);
      setLastChecked(new Date());
    } catch {
      setHealth(null);
      setFetchError(true);
    } finally {
      clearTimeout(timeoutId);
      setLoading(false);
    }
  }, []);

  // Fetch on mount and auto-refresh every 30 seconds
  useEffect(() => {
    void fetchHealth();
    const interval = setInterval(() => void fetchHealth(), 30_000);
    return () => clearInterval(interval);
  }, [fetchHealth]);

  const db = health?.services?.database;
  const redis = health?.services?.redis;
  const meili = health?.services?.meilisearch;
  const api = health?.services?.api;

  const overallOk =
    health !== null &&
    [db, redis, meili, api].every((s) => !s || s.status === 'healthy');

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">{t('title')}</h1>
          <p className="text-foreground-secondary mt-1">{t('subtitle')}</p>
        </div>
        <div className="flex items-center gap-3">
          {lastChecked && (
            <span className="text-xs text-foreground-secondary">
              {t('lastChecked', { time: lastChecked.toLocaleTimeString() })}
            </span>
          )}
          <button
            type="button"
            onClick={() => void fetchHealth()}
            disabled={loading}
            aria-label={t('refreshLabel')}
            className="px-3 py-1.5 text-xs bg-background-surface border border-border rounded-md text-foreground hover:bg-background-card transition-colors disabled:opacity-50"
          >
            {loading ? tc('checking') : tc('refresh')}
          </button>
        </div>
      </div>

      {/* Service cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard
          title={t('overallStatus')}
          value={loading ? '…' : fetchError ? t('unreachable') : overallOk ? t('ok') : t('degraded')}
          status={loading ? 'unknown' : fetchError ? 'error' : overallOk ? 'ok' : 'degraded'}
          description={t('platformSummary')}
        />
        <StatsCard
          title={t('database')}
          value={loading ? '…' : toCardValue(db?.status)}
          status={loading ? 'unknown' : toCardStatus(db?.status)}
          description={db?.error ?? undefined}
        />
        <StatsCard
          title={t('redis')}
          value={loading ? '…' : toCardValue(redis?.status)}
          status={loading ? 'unknown' : toCardStatus(redis?.status)}
          description={redis?.error ?? undefined}
        />
        <StatsCard
          title={t('meilisearch')}
          value={loading ? '…' : toCardValue(meili?.status)}
          status={loading ? 'unknown' : toCardStatus(meili?.status)}
          description={meili?.error ?? undefined}
        />
      </div>

      {/* Timestamp */}
      {health?.timestamp && (
        <p className="text-xs text-foreground-secondary">
          {t('apiReportedAt', { time: new Date(health.timestamp).toLocaleString() })}
        </p>
      )}

      {/* Unreachable banner */}
      {fetchError && (
        <div
          role="alert"
          className="rounded-lg border border-destructive bg-destructive/10 p-4"
        >
          <p className="text-destructive font-medium">{t('unreachableMessage')}</p>
        </div>
      )}
    </div>
  );
}
