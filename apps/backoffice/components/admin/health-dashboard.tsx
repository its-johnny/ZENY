'use client';

import { useCallback, useEffect, useState } from 'react';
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

function toCardValue(s: string | undefined): string {
  if (s === 'healthy') return 'OK';
  if (s === 'unhealthy') return 'ERROR';
  return 'N/A';
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function HealthDashboard() {
  const [health, setHealth] = useState<HealthData | null>(null);
  const [loading, setLoading] = useState(true);
  const [lastChecked, setLastChecked] = useState<Date | null>(null);
  const [fetchError, setFetchError] = useState(false);

  const fetchHealth = useCallback(async () => {
    setLoading(true);
    setFetchError(false);
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';
      const res = await fetch(`${apiUrl}/health`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as HealthData;
      setHealth(data);
      setLastChecked(new Date());
    } catch {
      setHealth(null);
      setFetchError(true);
    } finally {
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
          <h1 className="text-2xl font-bold text-foreground">System Health</h1>
          <p className="text-foreground-secondary mt-1">
            Real-time status of all platform services
          </p>
        </div>
        <div className="flex items-center gap-3">
          {lastChecked && (
            <span className="text-xs text-foreground-secondary">
              Last checked: {lastChecked.toLocaleTimeString()}
            </span>
          )}
          <button
            type="button"
            onClick={() => void fetchHealth()}
            disabled={loading}
            aria-label="Refresh health status"
            className="px-3 py-1.5 text-xs bg-background-surface border border-border rounded-md text-foreground hover:bg-background-card transition-colors disabled:opacity-50"
          >
            {loading ? 'Checking…' : 'Refresh'}
          </button>
        </div>
      </div>

      {/* Service cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard
          title="Overall Status"
          value={loading ? '…' : fetchError ? 'UNREACHABLE' : overallOk ? 'OK' : 'DEGRADED'}
          status={loading ? 'unknown' : fetchError ? 'error' : overallOk ? 'ok' : 'degraded'}
          description="Platform health summary"
        />
        <StatsCard
          title="Database"
          value={loading ? '…' : toCardValue(db?.status)}
          status={loading ? 'unknown' : toCardStatus(db?.status)}
          description={db?.error ?? undefined}
        />
        <StatsCard
          title="Redis"
          value={loading ? '…' : toCardValue(redis?.status)}
          status={loading ? 'unknown' : toCardStatus(redis?.status)}
          description={redis?.error ?? undefined}
        />
        <StatsCard
          title="Meilisearch"
          value={loading ? '…' : toCardValue(meili?.status)}
          status={loading ? 'unknown' : toCardStatus(meili?.status)}
          description={meili?.error ?? undefined}
        />
      </div>

      {/* Timestamp */}
      {health?.timestamp && (
        <p className="text-xs text-foreground-secondary">
          API reported at: {new Date(health.timestamp).toLocaleString()}
        </p>
      )}

      {/* Unreachable banner */}
      {fetchError && (
        <div
          role="alert"
          className="rounded-lg border border-destructive bg-destructive/10 p-4"
        >
          <p className="text-destructive font-medium">
            Unable to reach the health endpoint. The API may be offline.
          </p>
        </div>
      )}
    </div>
  );
}
