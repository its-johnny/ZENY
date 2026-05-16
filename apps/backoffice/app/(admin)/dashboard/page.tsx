'use client';

import { useTranslations } from 'next-intl';
import { useQuery } from '@apollo/client/react';
import { PLATFORM_STATS_QUERY } from '@zeny/api-client';
import { HealthDashboard } from '@/components/admin/health-dashboard';
import { SimpleBarChart, SimpleLineChart, StatCard } from '@/components/admin/charts';
import { Card, CardContent, CardHeader, CardTitle } from '@zeny/ui';

interface PlatformStats {
  totalUsers: number;
  totalEvents: number;
  eventsPublished: number;
  eventsDraft: number;
  eventsArchived: number;
  totalCompanies: number;
  totalTickets: number;
  ticketsActive: number;
  ticketsUsed: number;
  ticketsCancelled: number;
  totalOrders: number;
  ordersPaid: number;
  ordersPending: number;
  ordersExpired: number;
  totalRevenue: number;
}

interface PlatformStatsData {
  platformStats: PlatformStats;
}

// Static coherent demo data for charts (last 7 days activity)
function getLast7DaysLabels(): string[] {
  const labels: string[] = [];
  for (let i = 6; i >= 0; i--) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    labels.push(date.toLocaleDateString(undefined, { weekday: 'short' }));
  }
  return labels;
}

const dayLabels = getLast7DaysLabels();

// Static coherent data — represents a realistic growth pattern
const userGrowthData = dayLabels.map((label, i) => ({
  label,
  value: [14, 18, 22, 16, 28, 32, 25][i],
}));

const eventCreationData = dayLabels.map((label, i) => ({
  label,
  value: [5, 8, 6, 12, 9, 15, 11][i],
}));

function formatNumber(n: number): string {
  return n.toLocaleString();
}

export default function DashboardPage() {
  const t = useTranslations('dashboard');
  const { data, loading } = useQuery<PlatformStatsData>(PLATFORM_STATS_QUERY);

  const stats = data?.platformStats;

  return (
    <div className="space-y-8">
      {/* System Health Section */}
      <HealthDashboard />

      {/* Platform Metrics */}
      <section aria-labelledby="metrics-heading">
        <h2 id="metrics-heading" className="text-xl font-bold text-foreground mb-4">
          {t('metrics.title')}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <StatCard
            title={t('metrics.totalUsers')}
            value={loading ? '—' : formatNumber(stats?.totalUsers ?? 0)}
          />
          <StatCard
            title={t('metrics.totalEvents')}
            value={loading ? '—' : formatNumber(stats?.totalEvents ?? 0)}
          />
          <StatCard
            title={t('metrics.totalCompanies')}
            value={loading ? '—' : formatNumber(stats?.totalCompanies ?? 0)}
          />
        </div>
      </section>

      {/* Charts Section */}
      <section aria-labelledby="charts-heading">
        <h2 id="charts-heading" className="text-xl font-bold text-foreground mb-4">
          {t('charts.title')}
        </h2>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">{t('charts.userGrowth')}</CardTitle>
            </CardHeader>
            <CardContent>
              <SimpleBarChart
                data={userGrowthData}
                height={180}
                barColor="var(--color-primary)"
                title={t('charts.userGrowth')}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">{t('charts.eventTrends')}</CardTitle>
            </CardHeader>
            <CardContent>
              <SimpleLineChart
                data={eventCreationData}
                height={180}
                lineColor="var(--color-accent, #8b5cf6)"
                fillColor="var(--color-accent, #8b5cf6)"
                title={t('charts.eventTrends')}
              />
            </CardContent>
          </Card>
        </div>
      </section>
    </div>
  );
}
