'use client';

import { useTranslations } from 'next-intl';
import { useQuery } from '@apollo/client/react';
import {
  DASHBOARD_RECENT_ACTIVITY_QUERY,
  DASHBOARD_STATS_WITH_TRENDS_QUERY,
} from '@zeny/api-client';
import { StatCard } from '@/components/admin/charts';
import { Card, CardContent, CardHeader, CardTitle } from '@zeny/ui';
import { ErrorDisplay } from '@/components/admin/error-display';
import { useLoadingTimeout } from '@/lib/hooks/use-loading-timeout';
import { useCallback, useEffect, useState } from 'react';
import {
  Users,
  CalendarDays,
  Ticket,
  Activity,
  CheckCircle2,
  AlertTriangle,
  XCircle,
} from 'lucide-react';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface PlatformStats {
  totalUsers: number;
  totalEvents: number;
  totalCompanies: number;
  totalTickets: number;
  totalOrders: number;
  totalRevenue: number;
}

interface PlatformStatsTrend {
  usersChange: number;
  companiesChange: number;
  eventsChange: number;
  ticketsChange: number;
}

interface DashboardStatsData {
  platformStats: PlatformStats;
  platformStatsTrend: PlatformStatsTrend;
}

interface RecentUser {
  id: string;
  username: string;
  email: string;
  createdAt: string;
}

interface RecentEvent {
  id: string;
  title: string;
  company: { name: string };
  startDate: string;
  createdAt: string;
}

interface RecentOrder {
  id: string;
  status: string;
  totalAmount: number;
  currency: string;
  user: { email: string };
  insertedAt: string;
}

interface RecentActivityData {
  recentUsers: { edges: { node: RecentUser }[] };
  recentEvents: { edges: { node: RecentEvent }[] };
  recentOrders: { edges: { node: RecentOrder }[] };
}

type ServiceStatus = 'operational' | 'degraded' | 'down';

interface HealthState {
  api: ServiceStatus;
  database: ServiceStatus;
  redis: ServiceStatus;
  meilisearch: ServiceStatus;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function formatNumber(n: number): string {
  return n.toLocaleString();
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatCurrency(amount: number, currency: string): string {
  return new Intl.NumberFormat(undefined, {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
  }).format(amount / 100);
}

// ---------------------------------------------------------------------------
// Health Check Hook with 5s timeout
// ---------------------------------------------------------------------------

function useHealthCheck() {
  const [health, setHealth] = useState<HealthState>({
    api: 'down',
    database: 'down',
    redis: 'down',
    meilisearch: 'down',
  });
  const [loading, setLoading] = useState(true);

  const fetchHealth = useCallback(async () => {
    setLoading(true);
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000);

    try {
      let apiUrl = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';
      if (apiUrl.endsWith('/graphql')) {
        apiUrl = apiUrl.replace(/\/graphql$/, '');
      }
      const res = await fetch(`${apiUrl}/health`, { signal: controller.signal });
      clearTimeout(timeoutId);

      if (!res.ok) {
        setHealth({
          api: 'down',
          database: 'down',
          redis: 'down',
          meilisearch: 'down',
        });
        return;
      }

      const data = await res.json();
      const services = data.services ?? {};

      const resolveStatus = (s?: { status?: string }): ServiceStatus => {
        if (s?.status === 'healthy') return 'operational';
        if (s?.status === 'unhealthy') return 'degraded';
        return 'down';
      };

      setHealth({
        api: resolveStatus(services.api),
        database: resolveStatus(services.database),
        redis: resolveStatus(services.redis),
        meilisearch: resolveStatus(services.meilisearch),
      });
    } catch (err) {
      // AbortError is expected when the 15s timeout fires — not a real failure
      // that needs to be reported. For genuine network errors, mark all as down.
      if (err instanceof Error && err.name === 'AbortError') {
        // timed out — services remain 'down' as initialised
      } else {
        setHealth({
          api: 'down',
          database: 'down',
          redis: 'down',
          meilisearch: 'down',
        });
      }
    } finally {
      clearTimeout(timeoutId);
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchHealth();
  }, [fetchHealth]);

  return { health, loading, refetch: fetchHealth };
}

// ---------------------------------------------------------------------------
// Sub-components
// ---------------------------------------------------------------------------

function HealthStatusBadge({ status }: Readonly<{ status: ServiceStatus }>) {
  const t = useTranslations('dashboard');

  const config = {
    operational: {
      icon: CheckCircle2,
      color: 'text-green-500',
      bg: 'bg-green-500/10',
      label: t('health.operational'),
    },
    degraded: {
      icon: AlertTriangle,
      color: 'text-yellow-500',
      bg: 'bg-yellow-500/10',
      label: t('health.degraded'),
    },
    down: {
      icon: XCircle,
      color: 'text-red-500',
      bg: 'bg-red-500/10',
      label: t('health.down'),
    },
  };

  const { icon: Icon, color, bg, label } = config[status];

  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${color} ${bg}`}>
      <Icon className="h-3.5 w-3.5" />
      {label}
    </span>
  );
}

function HealthSection({ health, loading }: Readonly<{ health: HealthState; loading: boolean }>) {
  const t = useTranslations('dashboard');

  const services = [
    { key: 'api' as const, label: t('health.api') },
    { key: 'database' as const, label: t('health.database') },
    { key: 'redis' as const, label: t('health.redis') },
    { key: 'meilisearch' as const, label: t('health.meilisearch') },
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2">
          <Activity className="h-4 w-4" />
          {t('health.title')}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {services.map((service) => (
            <div
              key={service.key}
              className="flex items-center justify-between py-2 border-b border-border last:border-0"
            >
              <span className="text-sm font-medium text-foreground">
                {service.label}
              </span>
              {loading ? (
                <span className="h-6 w-20 bg-muted rounded-full animate-pulse" />
              ) : (
                <HealthStatusBadge status={health[service.key]} />
              )}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

function RecentActivitySection({ data, loading }: Readonly<{ data?: RecentActivityData; loading: boolean }>) {
  const t = useTranslations('dashboard');

  if (loading) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {[1, 2, 3].map((i) => (
          <Card key={i}>
            <CardHeader>
              <div className="h-5 w-32 bg-muted rounded animate-pulse" />
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {[1, 2, 3, 4, 5].map((j) => (
                  <div key={j} className="h-4 bg-muted rounded animate-pulse" />
                ))}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  const users = data?.recentUsers?.edges?.map((e) => e.node) ?? [];
  const events = data?.recentEvents?.edges?.map((e) => e.node) ?? [];
  const orders = data?.recentOrders?.edges?.map((e) => e.node) ?? [];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Latest User Registrations */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Users className="h-4 w-4" />
            {t('recentActivity.latestUsers')}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {users.length === 0 ? (
            <p className="text-sm text-foreground-secondary">{t('recentActivity.noActivity')}</p>
          ) : (
            <ul className="space-y-3">
              {users.map((user) => (
                <li key={user.id} className="flex flex-col gap-0.5">
                  <span className="text-sm font-medium text-foreground truncate">
                    {user.username}
                  </span>
                  <span className="text-xs text-foreground-secondary truncate">
                    {user.email}
                  </span>
                  <span className="text-xs text-foreground-secondary">
                    {formatDate(user.createdAt)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      {/* Latest Events */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <CalendarDays className="h-4 w-4" />
            {t('recentActivity.latestEvents')}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {events.length === 0 ? (
            <p className="text-sm text-foreground-secondary">{t('recentActivity.noActivity')}</p>
          ) : (
            <ul className="space-y-3">
              {events.map((event) => (
                <li key={event.id} className="flex flex-col gap-0.5">
                  <span className="text-sm font-medium text-foreground truncate">
                    {event.title}
                  </span>
                  <span className="text-xs text-foreground-secondary truncate">
                    {event.company.name}
                  </span>
                  <span className="text-xs text-foreground-secondary">
                    {formatDate(event.createdAt)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      {/* Latest Orders */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Ticket className="h-4 w-4" />
            {t('recentActivity.latestOrders')}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {orders.length === 0 ? (
            <p className="text-sm text-foreground-secondary">{t('recentActivity.noActivity')}</p>
          ) : (
            <ul className="space-y-3">
              {orders.map((order) => (
                <li key={order.id} className="flex flex-col gap-0.5">
                  <span className="text-sm font-medium text-foreground truncate">
                    {formatCurrency(order.totalAmount, order.currency)}
                  </span>
                  <span className="text-xs text-foreground-secondary truncate">
                    {order.user.email}
                  </span>
                  <div className="flex items-center gap-2">
                    <OrderStatusBadge status={order.status} />
                    <span className="text-xs text-foreground-secondary">
                      {formatDate(order.insertedAt)}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function OrderStatusBadge({ status }: Readonly<{ status: string }>) {
  const colors: Record<string, string> = {
    PAID: 'text-green-600 bg-green-500/10',
    PENDING: 'text-yellow-600 bg-yellow-500/10',
    FAILED: 'text-red-600 bg-red-500/10',
    REFUNDED: 'text-blue-600 bg-blue-500/10',
    EXPIRED: 'text-gray-600 bg-gray-500/10',
  };

  return (
    <span className={`inline-flex px-1.5 py-0.5 rounded text-[10px] font-medium ${colors[status] ?? 'text-foreground-secondary bg-muted'}`}>
      {status}
    </span>
  );
}

// ---------------------------------------------------------------------------
// Main Dashboard Page
// ---------------------------------------------------------------------------

export default function DashboardPage() {
  const t = useTranslations('dashboard');
  const tc = useTranslations('common');

  // Fetch stats with trends — fetchPolicy ensures fresh data on each page load
  const { data: statsData, loading: statsLoading, error: statsError, refetch: refetchStats } = useQuery<DashboardStatsData>(
    DASHBOARD_STATS_WITH_TRENDS_QUERY,
    { fetchPolicy: 'network-only' }
  );

  // Fetch recent activity — fresh on each load
  const { data: activityData, loading: activityLoading, error: activityError, refetch: refetchActivity } = useQuery<RecentActivityData>(
    DASHBOARD_RECENT_ACTIVITY_QUERY,
    { fetchPolicy: 'network-only' }
  );

  // Health check with 5s timeout
  const { health, loading: healthLoading } = useHealthCheck();

  // Loading timeout detection (30s)
  const timedOut = useLoadingTimeout(statsLoading || activityLoading);

  const stats = statsData?.platformStats;
  const trends = statsData?.platformStatsTrend;

  // Show timeout error if loading persists beyond 30s
  if (timedOut) {
    return (
      <div className="space-y-8">
        <div>
          <h1 className="text-2xl font-bold text-foreground">{t('title')}</h1>
          <p className="text-foreground-secondary mt-1">{t('subtitle')}</p>
        </div>
        <ErrorDisplay
          error={{ message: tc('timeoutError') }}
          onRetry={() => { void refetchStats(); void refetchActivity(); }}
        />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold text-foreground">{t('title')}</h1>
        <p className="text-foreground-secondary mt-1">{t('subtitle')}</p>
      </div>

      {/* Stats error */}
      {statsError && (
        <ErrorDisplay
          error={statsError}
          onRetry={() => void refetchStats()}
          isNetworkError={'networkError' in statsError && !!statsError.networkError}
        />
      )}

      {/* Platform Statistics Cards with Trend Indicators */}
      <section aria-labelledby="stats-heading">
        <h2 id="stats-heading" className="sr-only">
          {t('metrics.title')}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            title={t('metrics.totalUsers')}
            value={statsLoading ? '—' : formatNumber(stats?.totalUsers ?? 0)}
            trend={
              trends
                ? { value: trends.usersChange, label: t('metrics.vsLast30Days') }
                : undefined
            }
          />
          <StatCard
            title={t('metrics.totalCompanies')}
            value={statsLoading ? '—' : formatNumber(stats?.totalCompanies ?? 0)}
            trend={
              trends
                ? { value: trends.companiesChange, label: t('metrics.vsLast30Days') }
                : undefined
            }
          />
          <StatCard
            title={t('metrics.totalEvents')}
            value={statsLoading ? '—' : formatNumber(stats?.totalEvents ?? 0)}
            trend={
              trends
                ? { value: trends.eventsChange, label: t('metrics.vsLast30Days') }
                : undefined
            }
          />
          <StatCard
            title={t('metrics.totalTicketsSold')}
            value={statsLoading ? '—' : formatNumber(stats?.totalTickets ?? 0)}
            trend={
              trends
                ? { value: trends.ticketsChange, label: t('metrics.vsLast30Days') }
                : undefined
            }
          />
        </div>
      </section>

      {/* System Health Status */}
      <section aria-labelledby="health-heading">
        <h2 id="health-heading" className="sr-only">
          {t('health.title')}
        </h2>
        <HealthSection health={health} loading={healthLoading} />
      </section>

      {/* Recent Activity */}
      <section aria-labelledby="activity-heading">
        <h2 id="activity-heading" className="text-xl font-bold text-foreground mb-4">
          {t('recentActivity.title')}
        </h2>
        {activityError ? (
          <ErrorDisplay
            error={activityError}
            onRetry={() => void refetchActivity()}
            isNetworkError={'networkError' in activityError && !!activityError.networkError}
          />
        ) : (
          <RecentActivitySection data={activityData} loading={activityLoading} />
        )}
      </section>
    </div>
  );
}
