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
import { motion } from 'framer-motion';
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
  Server,
  Sparkles,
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
    EXPIRED: 'text-foreground-secondary/70 border-glass-border bg-foreground/2',
  };

  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full border text-[9px] font-extrabold uppercase tracking-wide ${colors[status] ?? 'text-foreground-secondary border-glass-border bg-foreground/[0.02]'}`}>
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
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
      className="liquid-glass rounded-2xl p-5 space-y-4"
    >
      <div className="flex items-center gap-2.5 border-b border-glass-border/40 pb-3">
        <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-neon-cyan/30 to-primary/10 border border-glass-border">
          <Server className="h-3.5 w-3.5 text-neon-cyan" />
        </div>
        <h3 className="text-sm font-extrabold text-foreground uppercase tracking-wider">
          {t('health.title')}
        </h3>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {services.map((service, index) => (
          <motion.div
            key={service.key}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.1 + index * 0.05 }}
            className="flex flex-col justify-between p-3.5 rounded-xl liquid-glass liquid-glass-hover space-y-2.5"
          >
            <span className="text-[11px] font-bold text-foreground-secondary/80 uppercase tracking-wider">
              {service.label}
            </span>
            {loading ? (
              <span className="h-5 w-16 bg-foreground/5 rounded-full animate-pulse" />
            ) : (
              <div>
                <HealthStatusBadge status={health[service.key]} />
              </div>
            )}
          </motion.div>
        ))}
      </div>
    </motion.div>
  );
}

// ---------------------------------------------------------------------------
// Recent Activity Component (Compact high density grids)
// ---------------------------------------------------------------------------

function ActivityPanel({
  title,
  icon: Icon,
  iconClass,
  iconBg,
  children,
  delay,
}: Readonly<{
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  iconClass: string;
  iconBg: string;
  children: React.ReactNode;
  delay: number;
}>) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay, ease: [0.16, 1, 0.3, 1] }}
      className="liquid-glass liquid-glass-hover rounded-2xl p-5 space-y-4"
    >
      <div className="flex items-center gap-2.5 border-b border-glass-border/40 pb-3">
        <div
          className={`flex h-7 w-7 items-center justify-center rounded-lg border border-glass-border ${iconBg}`}
        >
          <Icon className={`h-3.5 w-3.5 ${iconClass}`} />
        </div>
        <h3 className="text-sm font-extrabold text-foreground uppercase tracking-wider">
          {title}
        </h3>
      </div>
      {children}
    </motion.div>
  );
}

function RecentActivitySection({ data, loading }: Readonly<{ data?: RecentActivityData; loading: boolean }>) {
  const t = useTranslations('backofficeDashboard');

  if (loading) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {[1, 2, 3].map((i) => (
          <div key={i} className="liquid-glass p-5 rounded-2xl space-y-4 animate-pulse">
            <div className="h-4 w-32 bg-foreground/5 rounded" />
            <div className="space-y-2.5">
              {[1, 2, 3, 4].map((j) => (
                <div key={j} className="h-10 bg-foreground/5 rounded-lg" />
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
      <ActivityPanel
        title={t('recentActivity.latestUsers')}
        icon={Users}
        iconClass="text-neon-cyan"
        iconBg="bg-gradient-to-br from-neon-cyan/30 to-primary/10"
        delay={0.05}
      >
        {users.length === 0 ? (
          <p className="text-xs text-foreground-secondary/70 italic py-2">
            {t('recentActivity.noActivity')}
          </p>
        ) : (
          <ul className="space-y-2.5 list-none p-0">
            {users.map((user, index) => (
              <motion.li
                key={user.id}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.35, delay: 0.15 + index * 0.04 }}
                className="flex flex-col p-2.5 rounded-xl border border-glass-border/40 bg-foreground/[0.03] hover:bg-foreground/[0.06] hover:border-neon-cyan/40 transition-colors duration-200 space-y-0.5"
              >
                <span className="text-xs font-bold text-foreground truncate">
                  {user.username}
                </span>
                <span className="text-[10px] text-foreground-secondary/80 truncate">
                  {user.email}
                </span>
                <span className="text-[9px] text-foreground-secondary/60 mt-1">
                  {formatDate(user.createdAt)}
                </span>
              </motion.li>
            ))}
          </ul>
        )}
      </ActivityPanel>

      <ActivityPanel
        title={t('recentActivity.latestEvents')}
        icon={CalendarDays}
        iconClass="text-neon-violet"
        iconBg="bg-gradient-to-br from-neon-violet/30 to-magenta/10"
        delay={0.1}
      >
        {events.length === 0 ? (
          <p className="text-xs text-foreground-secondary/70 italic py-2">
            {t('recentActivity.noActivity')}
          </p>
        ) : (
          <ul className="space-y-2.5 list-none p-0">
            {events.map((event, index) => (
              <motion.li
                key={event.id}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.35, delay: 0.2 + index * 0.04 }}
                className="flex flex-col p-2.5 rounded-xl border border-glass-border/40 bg-foreground/[0.03] hover:bg-foreground/[0.06] hover:border-neon-violet/40 transition-colors duration-200 space-y-0.5"
              >
                <span className="text-xs font-bold text-foreground truncate">
                  {event.title}
                </span>
                <span className="text-[10px] text-foreground-secondary/80 truncate flex items-center gap-1">
                  <Building2 className="h-3 w-3 text-neon-cyan" />
                  <span>{event.company.name}</span>
                </span>
                <span className="text-[9px] text-foreground-secondary/60 mt-1">
                  {formatDate(event.createdAt)}
                </span>
              </motion.li>
            ))}
          </ul>
        )}
      </ActivityPanel>

      <ActivityPanel
        title={t('recentActivity.latestOrders')}
        icon={Ticket}
        iconClass="text-neon-magenta"
        iconBg="bg-gradient-to-br from-neon-magenta/30 to-primary/10"
        delay={0.15}
      >
        {orders.length === 0 ? (
          <p className="text-xs text-foreground-secondary/70 italic py-2">
            {t('recentActivity.noActivity')}
          </p>
        ) : (
          <ul className="space-y-2.5 list-none p-0">
            {orders.map((order, index) => (
              <motion.li
                key={order.id}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.35, delay: 0.25 + index * 0.04 }}
                className="flex flex-col p-2.5 rounded-xl border border-glass-border/40 bg-foreground/[0.03] hover:bg-foreground/[0.06] hover:border-neon-magenta/40 transition-colors duration-200 space-y-1.5"
              >
                <div className="flex justify-between items-center">
                  <span className="text-xs font-black text-foreground">
                    {formatCurrency(order.totalAmount, order.currency)}
                  </span>
                  <OrderStatusBadge status={order.status} />
                </div>
                <span className="text-[10px] text-foreground-secondary/80 truncate">
                  {order.user.email}
                </span>
                <span className="text-[9px] text-foreground-secondary/60">
                  {formatDate(order.insertedAt)}
                </span>
              </motion.li>
            ))}
          </ul>
        )}
      </ActivityPanel>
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
          <h1 className="text-xl font-black text-foreground uppercase tracking-wider">{t('title')}</h1>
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
      
      {/* 1. Page Header (liquid-glass premium) */}
      <motion.div
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        className="relative flex flex-col sm:flex-row sm:items-center sm:justify-between p-5 rounded-2xl liquid-glass gradient-border gap-4 overflow-hidden"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 h-56 w-56 rounded-full bg-magenta/20 blur-3xl"
        />
        <div className="relative flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-primary/40 via-magenta/40 to-neon-cyan/30 border border-glass-border shadow-[0_10px_30px_-12px_rgba(192,38,211,0.5)]">
            <Activity className="h-5 w-5 text-white animate-pulse-glow" />
          </div>
          <div className="flex flex-col gap-0.5">
            <h1 className="text-xl sm:text-2xl font-black uppercase tracking-wider bg-gradient-to-r from-foreground via-foreground to-foreground-secondary bg-clip-text text-transparent">
              {t('title')}
            </h1>
            <p className="text-xs text-foreground-secondary/80 font-light">
              {t('subtitle')}
            </p>
          </div>
        </div>
        <div className="relative inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full liquid-glass border border-neon-violet/30 text-[10px] font-extrabold uppercase tracking-wider text-neon-cyan self-start sm:self-auto">
          <Sparkles className="h-3 w-3 text-magenta animate-pulse-glow" />
          <span>Admin Workspace</span>
        </div>
      </motion.div>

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
            accent="cyan"
            change={trends?.usersChange}
            index={0}
          />
          <CompactStatCard
            title={t('metrics.totalCompanies')}
            value={statsLoading ? '—' : formatNumber(stats?.totalCompanies ?? 0)}
            icon={<Building2 className="h-4.5 w-4.5 text-neon-violet" />}
            accent="violet"
            change={trends?.companiesChange}
            index={1}
          />
          <CompactStatCard
            title={t('metrics.totalEvents')}
            value={statsLoading ? '—' : formatNumber(stats?.totalEvents ?? 0)}
            icon={<CalendarDays className="h-4.5 w-4.5 text-neon-magenta" />}
            accent="magenta"
            change={trends?.eventsChange}
            index={2}
          />
          <CompactStatCard
            title={t('metrics.totalTicketsSold')}
            value={statsLoading ? '—' : formatNumber(stats?.totalTickets ?? 0)}
            icon={<Ticket className="h-4.5 w-4.5 text-neon-cyan animate-pulse" />}
            accent="cyan"
            change={trends?.ticketsChange}
            index={3}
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
  accent: 'cyan' | 'violet' | 'magenta';
  index: number;
}

const statAccentMap = {
  cyan: 'from-neon-cyan/25 via-neon-cyan/5 to-transparent',
  violet: 'from-primary/30 via-primary/5 to-transparent',
  magenta: 'from-magenta/30 via-magenta/5 to-transparent',
} as const;

function CompactStatCard({
  title,
  value,
  icon,
  change,
  accent,
  index,
}: CompactStatCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.5,
        delay: 0.05 + index * 0.06,
        ease: [0.16, 1, 0.3, 1],
      }}
      className="group relative liquid-glass liquid-glass-hover rounded-2xl p-4 flex flex-col justify-between space-y-3 overflow-hidden"
    >
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -top-12 -right-12 h-32 w-32 rounded-full bg-gradient-to-br ${statAccentMap[accent]} blur-2xl opacity-70 transition-opacity duration-500 group-hover:opacity-100`}
      />

      <div className="relative flex items-center justify-between">
        <span className="text-[10px] font-extrabold text-foreground-secondary/85 uppercase tracking-wider">
          {title}
        </span>
        <div className="p-1.5 rounded-lg bg-foreground/5 border border-glass-border/40 transition-transform duration-500 group-hover:scale-110 group-hover:-rotate-3">
          {icon}
        </div>
      </div>
      <div className="relative flex items-baseline justify-between pt-1">
        <span className="text-3xl font-black text-foreground leading-none tracking-tight">
          {value}
        </span>
        {change !== undefined && change !== 0 && (
          <div
            className={`flex items-center gap-0.5 text-[10px] font-black uppercase px-1.5 py-0.5 rounded-full border ${
              change > 0
                ? 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10'
                : 'text-red-400 border-red-500/30 bg-red-500/10'
            }`}
          >
            {change > 0 ? (
              <>
                <TrendingUp className="h-3 w-3" />
                <span>+{change}%</span>
              </>
            ) : (
              <>
                <TrendingDown className="h-3 w-3" />
                <span>{change}%</span>
              </>
            )}
          </div>
        )}
      </div>
    </motion.div>
  );
}
