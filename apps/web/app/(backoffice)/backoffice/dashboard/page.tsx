'use client';

import { useTranslations } from 'next-intl';
import { useQuery } from '@apollo/client/react';
import {
  DASHBOARD_RECENT_ACTIVITY_QUERY,
  DASHBOARD_STATS_WITH_TRENDS_QUERY,
} from '@zeny/api-client';
import { ErrorDisplay } from '@/components/backoffice/error-display';
import { useLoadingTimeout } from '@/lib/backoffice/hooks/use-loading-timeout';
import { useCallback, useEffect, useState } from 'react';
import {
  Users,
  CalendarDays,
  Ticket,
  Activity,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  TrendingUp,
  TrendingDown,
  Building2,
  Server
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
// Health Check Hook with 15s timeout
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
      if (err instanceof Error && err.name === 'AbortError') {
        // Timeout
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
// Compact Badges
// ---------------------------------------------------------------------------

function HealthStatusBadge({ status }: Readonly<{ status: ServiceStatus }>) {
  const t = useTranslations('backofficeDashboard');

  const config = {
    operational: {
      icon: CheckCircle2,
      color: 'text-emerald-400 border-emerald-500/20 bg-emerald-500/5',
      label: t('health.operational'),
    },
    degraded: {
      icon: AlertTriangle,
      color: 'text-amber-400 border-amber-500/20 bg-amber-500/5',
      label: t('health.degraded'),
    },
    down: {
      icon: XCircle,
      color: 'text-red-400 border-red-500/20 bg-red-500/5',
      label: t('health.down'),
    },
  };

  const { icon: Icon, color, label } = config[status];

  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-[10px] font-extrabold uppercase tracking-wider ${color}`}>
      <Icon className="h-3 w-3" />
      <span>{label}</span>
    </span>
  );
}

function OrderStatusBadge({ status }: Readonly<{ status: string }>) {
  const colors: Record<string, string> = {
    PAID: 'text-emerald-400 border-emerald-500/20 bg-emerald-500/5',
    PENDING: 'text-amber-400 border-amber-500/20 bg-amber-500/5',
    FAILED: 'text-red-400 border-red-500/20 bg-red-500/5',
    REFUNDED: 'text-blue-400 border-blue-500/20 bg-blue-500/5',
    EXPIRED: 'text-foreground-secondary/70 border-glass-border bg-white/2',
  };

  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full border text-[9px] font-extrabold uppercase tracking-wide ${colors[status] ?? 'text-foreground-secondary border-glass-border bg-white/1'}`}>
      {status}
    </span>
  );
}

// ---------------------------------------------------------------------------
// Health Section Component (High density glass panel)
// ---------------------------------------------------------------------------

function HealthSection({ health, loading }: Readonly<{ health: HealthState; loading: boolean }>) {
  const t = useTranslations('backofficeDashboard');

  const services = [
    { key: 'api' as const, label: t('health.api') },
    { key: 'database' as const, label: t('health.database') },
    { key: 'redis' as const, label: t('health.redis') },
    { key: 'meilisearch' as const, label: t('health.meilisearch') },
  ];

  return (
    <div className="glass-panel p-5 rounded-xl border border-glass-border space-y-4">
      <div className="flex items-center gap-2 border-b border-glass-border/40 pb-3">
        <Server className="h-4.5 w-4.5 text-neon-cyan" />
        <h3 className="text-sm font-extrabold text-white uppercase tracking-wider">
          {t('health.title')}
        </h3>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {services.map((service) => (
          <div
            key={service.key}
            className="flex flex-col justify-between p-3.5 rounded-lg border border-glass-border/40 bg-white/2 space-y-2.5"
          >
            <span className="text-xs font-bold text-foreground-secondary/80">
              {service.label}
            </span>
            {loading ? (
              <span className="h-5 w-16 bg-white/5 rounded-full animate-pulse" />
            ) : (
              <div>
                <HealthStatusBadge status={health[service.key]} />
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Recent Activity Component (Compact high density grids)
// ---------------------------------------------------------------------------

function RecentActivitySection({ data, loading }: Readonly<{ data?: RecentActivityData; loading: boolean }>) {
  const t = useTranslations('backofficeDashboard');

  if (loading) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {[1, 2, 3].map((i) => (
          <div key={i} className="glass-panel p-5 rounded-xl border border-glass-border space-y-4 animate-pulse">
            <div className="h-4 w-32 bg-white/5 rounded" />
            <div className="space-y-2.5">
              {[1, 2, 3, 4].map((j) => (
                <div key={j} className="h-10 bg-white/2 rounded-lg" />
              ))}
            </div>
          </div>
        ))}
      </div>
    );
  }

  const users = data?.recentUsers?.edges?.map((e) => e.node) ?? [];
  const events = data?.recentEvents?.edges?.map((e) => e.node) ?? [];
  const orders = data?.recentOrders?.edges?.map((e) => e.node) ?? [];

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      
      {/* Latest Users */}
      <div className="glass-panel p-5 rounded-xl border border-glass-border space-y-4">
        <div className="flex items-center gap-2 border-b border-glass-border/40 pb-3">
          <Users className="h-4.5 w-4.5 text-neon-cyan" />
          <h3 className="text-sm font-extrabold text-white uppercase tracking-wider">
            {t('recentActivity.latestUsers')}
          </h3>
        </div>
        {users.length === 0 ? (
          <p className="text-xs text-foreground-secondary/70 italic py-2">{t('recentActivity.noActivity')}</p>
        ) : (
          <ul className="space-y-2.5 list-none p-0">
            {users.map((user) => (
              <li key={user.id} className="flex flex-col p-2.5 rounded-lg border border-glass-border/40 bg-white/1 space-y-0.5">
                <span className="text-xs font-bold text-white truncate">{user.username}</span>
                <span className="text-[10px] text-foreground-secondary/80 truncate">{user.email}</span>
                <span className="text-[9px] text-foreground-secondary/60 mt-1">{formatDate(user.createdAt)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Latest Events */}
      <div className="glass-panel p-5 rounded-xl border border-glass-border space-y-4">
        <div className="flex items-center gap-2 border-b border-glass-border/40 pb-3">
          <CalendarDays className="h-4.5 w-4.5 text-neon-violet" />
          <h3 className="text-sm font-extrabold text-white uppercase tracking-wider">
            {t('recentActivity.latestEvents')}
          </h3>
        </div>
        {events.length === 0 ? (
          <p className="text-xs text-foreground-secondary/70 italic py-2">{t('recentActivity.noActivity')}</p>
        ) : (
          <ul className="space-y-2.5 list-none p-0">
            {events.map((event) => (
              <li key={event.id} className="flex flex-col p-2.5 rounded-lg border border-glass-border/40 bg-white/1 space-y-0.5">
                <span className="text-xs font-bold text-white truncate">{event.title}</span>
                <span className="text-[10px] text-foreground-secondary/80 truncate flex items-center gap-1">
                  <Building2 className="h-3 w-3 text-neon-cyan" />
                  <span>{event.company.name}</span>
                </span>
                <span className="text-[9px] text-foreground-secondary/60 mt-1">{formatDate(event.createdAt)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Latest Orders */}
      <div className="glass-panel p-5 rounded-xl border border-glass-border space-y-4">
        <div className="flex items-center gap-2 border-b border-glass-border/40 pb-3">
          <Ticket className="h-4.5 w-4.5 text-neon-magenta" />
          <h3 className="text-sm font-extrabold text-white uppercase tracking-wider">
            {t('recentActivity.latestOrders')}
          </h3>
        </div>
        {orders.length === 0 ? (
          <p className="text-xs text-foreground-secondary/70 italic py-2">{t('recentActivity.noActivity')}</p>
        ) : (
          <ul className="space-y-2.5 list-none p-0">
            {orders.map((order) => (
              <li key={order.id} className="flex flex-col p-2.5 rounded-lg border border-glass-border/40 bg-white/1 space-y-1.5">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-black text-white">{formatCurrency(order.totalAmount, order.currency)}</span>
                  <OrderStatusBadge status={order.status} />
                </div>
                <span className="text-[10px] text-foreground-secondary/80 truncate">{order.user.email}</span>
                <span className="text-[9px] text-foreground-secondary/60">{formatDate(order.insertedAt)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

    </div>
  );
}

// ---------------------------------------------------------------------------
// Main Dashboard Page
// ---------------------------------------------------------------------------

export default function DashboardPage() {
  const t = useTranslations('backofficeDashboard');
  const tc = useTranslations('common');

  const { data: statsData, loading: statsLoading, error: statsError, refetch: refetchStats } = useQuery<DashboardStatsData>(
    DASHBOARD_STATS_WITH_TRENDS_QUERY,
    { fetchPolicy: 'network-only' }
  );

  const { data: activityData, loading: activityLoading, error: activityError, refetch: refetchActivity } = useQuery<RecentActivityData>(
    DASHBOARD_RECENT_ACTIVITY_QUERY,
    { fetchPolicy: 'network-only' }
  );

  const { health, loading: healthLoading } = useHealthCheck();

  const timedOut = useLoadingTimeout(statsLoading || activityLoading);

  const stats = statsData?.platformStats;
  const trends = statsData?.platformStatsTrend;

  if (timedOut) {
    return (
      <div className="space-y-6">
        <div className="flex flex-col gap-1">
          <h1 className="text-xl font-black text-white uppercase tracking-wider">{t('title')}</h1>
          <p className="text-xs text-foreground-secondary/80 font-light">{t('subtitle')}</p>
        </div>
        <ErrorDisplay
          error={{ message: tc('timeoutError') }}
          onRetry={() => { void refetchStats(); void refetchActivity(); }}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      
      {/* 1. Page Header (Ultra compact high density) */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between p-4 rounded-xl glass-panel border border-glass-border/30 gap-4">
        <div className="flex flex-col gap-0.5">
          <h1 className="text-xl font-black text-white uppercase tracking-wider flex items-center gap-2">
            <Activity className="h-5 w-5 text-neon-magenta animate-pulse" />
            <span>{t('title')}</span>
          </h1>
          <p className="text-xs text-foreground-secondary/80 font-light">{t('subtitle')}</p>
        </div>
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-neon-violet/30 bg-neon-violet/5 text-[10px] font-extrabold uppercase tracking-wider text-neon-cyan">
          <span>Admin Workspace</span>
        </div>
      </div>

      {/* Stats Error Handling */}
      {statsError && (
        <ErrorDisplay
          error={statsError}
          onRetry={() => void refetchStats()}
          isNetworkError={'networkError' in statsError && !!statsError.networkError}
        />
      )}

      {/* 2. Platform Statistics Cards */}
      <section aria-labelledby="stats-heading" className="space-y-3">
        <h2 id="stats-heading" className="sr-only">
          {t('metrics.title')}
        </h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <CompactStatCard
            title={t('metrics.totalUsers')}
            value={statsLoading ? '—' : formatNumber(stats?.totalUsers ?? 0)}
            icon={<Users className="h-4.5 w-4.5 text-neon-cyan" />}
            change={trends?.usersChange}
          />
          <CompactStatCard
            title={t('metrics.totalCompanies')}
            value={statsLoading ? '—' : formatNumber(stats?.totalCompanies ?? 0)}
            icon={<Building2 className="h-4.5 w-4.5 text-neon-violet" />}
            change={trends?.companiesChange}
          />
          <CompactStatCard
            title={t('metrics.totalEvents')}
            value={statsLoading ? '—' : formatNumber(stats?.totalEvents ?? 0)}
            icon={<CalendarDays className="h-4.5 w-4.5 text-neon-magenta" />}
            change={trends?.eventsChange}
          />
          <CompactStatCard
            title={t('metrics.totalTicketsSold')}
            value={statsLoading ? '—' : formatNumber(stats?.totalTickets ?? 0)}
            icon={<Ticket className="h-4.5 w-4.5 text-neon-cyan animate-pulse" />}
            change={trends?.ticketsChange}
          />
        </div>
      </section>

      {/* 3. System Health Status */}
      <section aria-labelledby="health-heading">
        <h2 id="health-heading" className="sr-only">
          {t('health.title')}
        </h2>
        <HealthSection health={health} loading={healthLoading} />
      </section>

      {/* 4. Recent Activity */}
      <section aria-labelledby="activity-heading" className="space-y-4">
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

// ---------------------------------------------------------------------------
// CompactStatCard Sub-component
// ---------------------------------------------------------------------------

interface CompactStatCardProps {
  title: string;
  value: string;
  icon: React.ReactNode;
  change?: number;
}

function CompactStatCard({ title, value, icon, change }: CompactStatCardProps) {
  return (
    <div className="glass-panel p-4 rounded-xl border border-glass-border/40 flex flex-col justify-between space-y-3 relative overflow-hidden bg-white/2">
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-extrabold text-foreground-secondary/85 uppercase tracking-wider">
          {title}
        </span>
        <div className="p-1.5 rounded-lg bg-white/3 border border-glass-border/30">
          {icon}
        </div>
      </div>
      <div className="flex items-baseline justify-between pt-1">
        <span className="text-2xl font-black text-white leading-none">
          {value}
        </span>
        {change !== undefined && change !== 0 && (
          <div className={`flex items-center gap-0.5 text-[10px] font-black uppercase ${change > 0 ? 'text-emerald-400' : 'text-red-400'}`}>
            {change > 0 ? (
              <>
                <TrendingUp className="h-3.5 w-3.5" />
                <span>+{change}%</span>
              </>
            ) : (
              <>
                <TrendingDown className="h-3.5 w-3.5" />
                <span>{change}%</span>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
