'use client';

import { useTranslations } from 'next-intl';
import { HealthDashboard } from '@/components/admin/health-dashboard';
import { SimpleBarChart, SimpleLineChart, StatCard } from '@/components/admin/charts';
import { Card, CardContent, CardHeader, CardTitle } from '@zeny/ui';

// Placeholder data — in production these would come from GraphQL queries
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

const userGrowthData = dayLabels.map((label, i) => ({
  label,
  value: 12 + Math.floor(Math.random() * 20) + i * 3,
}));

const eventCreationData = dayLabels.map((label, i) => ({
  label,
  value: 5 + Math.floor(Math.random() * 10) + (i % 3) * 2,
}));

export default function DashboardPage() {
  const t = useTranslations('dashboard');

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
            value="1,247"
            trend={{ value: 12, label: t('metrics.vsLastWeek') }}
          />
          <StatCard
            title={t('metrics.totalEvents')}
            value="384"
            trend={{ value: 8, label: t('metrics.vsLastWeek') }}
          />
          <StatCard
            title={t('metrics.totalCompanies')}
            value="56"
            trend={{ value: 3, label: t('metrics.vsLastWeek') }}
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
