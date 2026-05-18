/**
 * Manager Dashboard — polished home screen with quick stats, upcoming events, and activity.
 * Task 102.3: polished manager dashboard.
 * Shows event counts, upcoming timeline, recent activity, and quick actions.
 */
import { useMemo } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@apollo/client/react';
import { MY_COMPANY_EVENTS_QUERY } from '@zeny/api-client';

type EventVisibility = 'draft' | 'published' | 'archived';

interface EventItem {
  id: string;
  title: string;
  startDate: string;
  visibility: EventVisibility;
  venue: { name: string };
  updatedAt?: string;
  createdAt?: string;
}

interface EventEdge {
  node: EventItem;
  cursor: string;
}

// --- Quick Stats Cards ---

interface QuickStat {
  label: string;
  value: number;
  color: string;
  bgColor: string;
}

function QuickStatsRow({ stats }: { stats: QuickStat[] }) {
  return (
    <View style={styles.statsRow} accessibilityRole="summary">
      {stats.map((stat) => (
        <View
          key={stat.label}
          style={[styles.statCard, { backgroundColor: stat.bgColor }]}
          accessibilityLabel={`${stat.label}: ${stat.value}`}
        >
          <Text style={[styles.statValue, { color: stat.color }]}>{stat.value}</Text>
          <Text style={styles.statLabel}>{stat.label}</Text>
        </View>
      ))}
    </View>
  );
}

// --- Skeleton Loading ---

function SkeletonCard() {
  return (
    <View style={styles.skeletonCard} accessibilityLabel="Loading">
      <View style={styles.skeletonLine} />
      <View style={[styles.skeletonLine, { width: '60%' }]} />
    </View>
  );
}

function DashboardSkeleton() {
  const { t } = useTranslation();
  return (
    <View style={styles.container} accessibilityLabel={t('dashboard.loading')}>
      <View style={styles.content}>
        <View style={styles.statsRow}>
          {[1, 2, 3, 4].map((i) => (
            <View key={i} style={[styles.statCard, styles.skeletonStat]} />
          ))}
        </View>
        <SkeletonCard />
        <SkeletonCard />
        <SkeletonCard />
      </View>
    </View>
  );
}

// --- Upcoming Event Item ---

function UpcomingEventItem({ event }: { event: EventItem }) {
  const date = new Date(event.startDate).toLocaleDateString('es-ES', {
    day: 'numeric',
    month: 'short',
  });

  return (
    <Pressable
      style={styles.timelineItem}
      onPress={() => router.push(`/event/${event.id}`)}
      accessibilityRole="button"
      accessibilityLabel={`${event.title}, ${event.venue.name}, ${date}`}
    >
      <View style={styles.timelineDot} />
      <View style={styles.timelineContent}>
        <Text style={styles.timelineTitle} numberOfLines={1}>
          {event.title}
        </Text>
        <Text style={styles.timelineMeta}>
          {event.venue.name} · {date}
        </Text>
      </View>
    </Pressable>
  );
}

// --- Recent Activity Item ---

function ActivityItem({ event }: { event: EventItem }) {
  const { t } = useTranslation();
  const timeAgo = getRelativeTime(event.updatedAt || event.createdAt || event.startDate);

  return (
    <View style={styles.activityItem} accessibilityRole="text">
      <View style={styles.activityDot} />
      <View style={styles.activityContent}>
        <Text style={styles.activityText} numberOfLines={1}>
          {t('dashboard.eventUpdated', { title: event.title })}
        </Text>
        <Text style={styles.activityTime}>{timeAgo}</Text>
      </View>
    </View>
  );
}

function getRelativeTime(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const hours = Math.floor(diff / (1000 * 60 * 60));
  if (hours < 1) return '<1h';
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  return `${days}d`;
}

interface SectionItem {
  key: string;
  event?: EventItem;
}

interface MyCompanyEventsData {
  myCompanyEvents: {
    edges: EventEdge[];
    pageInfo: { hasNextPage: boolean; endCursor: string | null };
  };
}

// --- Main Dashboard ---

export default function DashboardScreen() {
  const { t } = useTranslation();
  const { data, loading, refetch, networkStatus } = useQuery<MyCompanyEventsData>(MY_COMPANY_EVENTS_QUERY, {
    variables: { first: 50 },
    notifyOnNetworkStatusChange: true,
  });

  const events: EventItem[] = useMemo(
    () => data?.myCompanyEvents?.edges?.map((edge: EventEdge) => edge.node) ?? [],
    [data],
  );

  const isRefreshing = networkStatus === 4;

  const stats: QuickStat[] = useMemo(() => {
    const total = events.length;
    const published = events.filter((e) => e.visibility === 'published').length;
    const draft = events.filter((e) => e.visibility === 'draft').length;
    const archived = events.filter((e) => e.visibility === 'archived').length;
    return [
      { label: t('dashboard.total'), value: total, color: '#6366f1', bgColor: '#6366f110' },
      { label: t('dashboard.published'), value: published, color: '#10b981', bgColor: '#10b98110' },
      { label: t('dashboard.drafts'), value: draft, color: '#f59e0b', bgColor: '#f59e0b10' },
      { label: t('dashboard.archived'), value: archived, color: '#9ca3af', bgColor: '#9ca3af10' },
    ];
  }, [events, t]);

  const upcomingEvents = useMemo(() => {
    const now = new Date();
    return events
      .filter((e) => new Date(e.startDate) >= now && e.visibility !== 'archived')
      .sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime())
      .slice(0, 5);
  }, [events]);

  const recentActivity = useMemo(() => {
    return [...events]
      .sort((a, b) => {
        const aDate = a.updatedAt || a.createdAt || a.startDate;
        const bDate = b.updatedAt || b.createdAt || b.startDate;
        return new Date(bDate).getTime() - new Date(aDate).getTime();
      })
      .slice(0, 3);
  }, [events]);

  if (loading && !isRefreshing && events.length === 0) {
    return <DashboardSkeleton />;
  }

  const sections: SectionItem[] = [
    { key: 'header' },
    { key: 'stats' },
    { key: 'upcoming-title' },
    ...upcomingEvents.map((e) => ({ key: `upcoming-${e.id}`, event: e })),
    ...(upcomingEvents.length === 0 ? [{ key: 'upcoming-empty' }] : []),
    { key: 'activity-title' },
    ...recentActivity.map((e) => ({ key: `activity-${e.id}`, event: e })),
    ...(recentActivity.length === 0 ? [{ key: 'activity-empty' }] : []),
  ];

  return (
    <FlatList<SectionItem>
      style={styles.container}
      contentContainerStyle={styles.content}
      data={sections}
      keyExtractor={(item: SectionItem) => item.key}
      renderItem={({ item }: { item: SectionItem }) => {
        if (item.key === 'header') {
          return (
            <View style={styles.header}>
              <Text style={styles.heading} accessibilityRole="header">
                {t('dashboard.title')}
              </Text>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <Pressable
                  style={[styles.createBtn, { backgroundColor: '#0f172a' }]}
                  onPress={() => router.push('/(scanner)/activate')}
                  accessibilityRole="button"
                  accessibilityLabel={t('scanner.modeTitle')}
                >
                  <Text style={styles.createBtnText}>{t('scanner.scan')}</Text>
                </Pressable>
                <Pressable
                  style={styles.createBtn}
                  onPress={() => router.push('/event/create')}
                  accessibilityRole="button"
                  accessibilityLabel={t('events.create')}
                >
                  <Text style={styles.createBtnText}>{t('events.new')}</Text>
                </Pressable>
              </View>
            </View>
          );
        }
        if (item.key === 'stats') {
          return <QuickStatsRow stats={stats} />;
        }
        if (item.key === 'upcoming-title') {
          return (
            <Text style={styles.sectionTitle} accessibilityRole="header">
              {t('dashboard.upcoming')}
            </Text>
          );
        }
        if (item.key === 'upcoming-empty') {
          return (
            <View style={styles.emptySection}>
              <Text style={styles.emptyText}>{t('dashboard.noUpcoming')}</Text>
            </View>
          );
        }
        if (item.key.startsWith('upcoming-') && item.event) {
          return <UpcomingEventItem event={item.event} />;
        }
        if (item.key === 'activity-title') {
          return (
            <Text style={styles.sectionTitle} accessibilityRole="header">
              {t('dashboard.recentActivity')}
            </Text>
          );
        }
        if (item.key === 'activity-empty') {
          return (
            <View style={styles.emptySection}>
              <Text style={styles.emptyText}>{t('dashboard.noActivity')}</Text>
            </View>
          );
        }
        if (item.key.startsWith('activity-') && item.event) {
          return <ActivityItem event={item.event} />;
        }
        return null;
      }}
      refreshControl={
        <RefreshControl
          refreshing={isRefreshing}
          onRefresh={refetch}
          tintColor="#6366f1"
          accessibilityLabel={t('dashboard.refresh')}
        />
      }
    />
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9fafb' },
  content: { padding: 16, paddingBottom: 32 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  heading: { fontSize: 24, fontWeight: '800', color: '#111827' },
  createBtn: {
    backgroundColor: '#6366f1',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  createBtnText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  statsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 24,
  },
  statCard: {
    flex: 1,
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
  },
  statValue: { fontSize: 20, fontWeight: '800' },
  statLabel: { fontSize: 10, color: '#6b7280', marginTop: 2, fontWeight: '500' },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 10,
    marginTop: 4,
  },
  timelineItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 14,
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 2,
  },
  timelineDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#6366f1',
    marginRight: 12,
  },
  timelineContent: { flex: 1 },
  timelineTitle: { fontSize: 14, fontWeight: '600', color: '#111827' },
  timelineMeta: { fontSize: 12, color: '#6b7280', marginTop: 2 },
  activityItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 4,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  activityDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#10b981',
    marginRight: 12,
  },
  activityContent: { flex: 1, flexDirection: 'row', justifyContent: 'space-between' },
  activityText: { fontSize: 13, color: '#374151', flex: 1, marginRight: 8 },
  activityTime: { fontSize: 12, color: '#9ca3af' },
  emptySection: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
    marginBottom: 12,
  },
  emptyText: { color: '#9ca3af', fontSize: 14 },
  // Skeleton styles
  skeletonCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 8,
  },
  skeletonLine: {
    height: 12,
    backgroundColor: '#e5e7eb',
    borderRadius: 6,
    marginBottom: 8,
    width: '80%',
  },
  skeletonStat: {
    height: 60,
    backgroundColor: '#e5e7eb',
  },
});
