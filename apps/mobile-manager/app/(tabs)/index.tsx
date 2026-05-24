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
  View,
} from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@apollo/client/react';
import { MY_COMPANY_EVENTS_QUERY } from '@zeny/api-client';
import {
  Screen,
  GlassSurface,
  Text,
  Button,
  Skeleton,
  TOKENS,
} from '@zeny/mobile-ui';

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
  color: 'cyan' | 'success' | 'warning' | 'textSecondary';
}

function QuickStatsRow({ stats }: { stats: QuickStat[] }) {
  return (
    <View style={styles.statsRow} accessibilityRole="summary">
      {stats.map((stat) => (
        <GlassSurface
          key={stat.label}
          style={styles.statCard}
        >
          <Text variant="xl" weight="bold" color={stat.color} style={styles.statValue}>
            {stat.value}
          </Text>
          <Text variant="xs" weight="semibold" color="textSecondary" style={styles.statLabel}>
            {stat.label}
          </Text>
        </GlassSurface>
      ))}
    </View>
  );
}

// --- Skeleton Loading ---

function SkeletonCard() {
  return (
    <GlassSurface style={styles.skeletonCard} accessibilityLabel="Loading">
      <Skeleton height={14} width="80%" style={{ marginBottom: 8 }} />
      <Skeleton height={10} width="50%" />
    </GlassSurface>
  );
}

function DashboardSkeleton() {
  const { t } = useTranslation();
  return (
    <Screen style={styles.container} accessibilityLabel={t('dashboard.loading')}>
      <View style={styles.content}>
        <View style={styles.statsRow}>
          {[1, 2, 3, 4].map((i) => (
            <GlassSurface key={i} style={[styles.statCard, { minHeight: 70 }]}>
              <Skeleton height={20} width="40%" style={{ marginBottom: 6 }} />
              <Skeleton height={10} width="70%" />
            </GlassSurface>
          ))}
        </View>
        <SkeletonCard />
        <SkeletonCard />
        <SkeletonCard />
      </View>
    </Screen>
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
      style={styles.pressableItem}
      onPress={() => router.push(`/event/${event.id}`)}
      accessibilityRole="button"
      accessibilityLabel={`${event.title}, ${event.venue.name}, ${date}`}
    >
      <GlassSurface style={styles.timelineItem}>
        <View style={styles.timelineDot} />
        <View style={styles.timelineContent}>
          <Text variant="sm" weight="semibold" style={styles.timelineTitle} numberOfLines={1}>
            {event.title}
          </Text>
          <Text variant="xs" color="textSecondary" style={styles.timelineMeta}>
            {event.venue.name} · {date}
          </Text>
        </View>
      </GlassSurface>
    </Pressable>
  );
}

// --- Recent Activity Item ---

function ActivityItem({ event }: { event: EventItem }) {
  const { t } = useTranslation();
  const timeAgo = getRelativeTime(event.updatedAt || event.createdAt || event.startDate);

  return (
    <GlassSurface style={styles.activityItem} accessibilityRole="text">
      <View style={styles.activityDot} />
      <View style={styles.activityContent}>
        <Text variant="sm" weight="medium" style={styles.activityText} numberOfLines={1}>
          {t('dashboard.eventUpdated', { title: event.title })}
        </Text>
        <Text variant="xs" color="textMuted" style={styles.activityTime}>{timeAgo}</Text>
      </View>
    </GlassSurface>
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
      { label: t('dashboard.total'), value: total, color: 'cyan' },
      { label: t('dashboard.published'), value: published, color: 'success' },
      { label: t('dashboard.drafts'), value: draft, color: 'warning' },
      { label: t('dashboard.archived'), value: archived, color: 'textSecondary' },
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
    <Screen style={styles.container}>
      <FlatList<SectionItem>
        style={styles.flex}
        contentContainerStyle={styles.content}
        data={sections}
        keyExtractor={(item: SectionItem) => item.key}
        renderItem={({ item }: { item: SectionItem }) => {
          if (item.key === 'header') {
            return (
              <View style={styles.header}>
                <Text variant="xl" weight="bold" accessibilityRole="header">
                  {t('dashboard.title')}
                </Text>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <Button
                    variant="neon"
                    onPress={() => router.push('/(scanner)/activate')}
                    style={styles.createBtn}
                    textStyle={styles.createBtnText}
                  >
                    {t('scanner.scan')}
                  </Button>
                  <Button
                    variant="glass"
                    onPress={() => router.push('/event/create')}
                    style={styles.createBtn}
                    textStyle={styles.createBtnText}
                  >
                    {t('events.new')}
                  </Button>
                </View>
              </View>
            );
          }
          if (item.key === 'stats') {
            return <QuickStatsRow stats={stats} />;
          }
          if (item.key === 'upcoming-title') {
            return (
              <Text variant="md" weight="bold" style={styles.sectionTitle} accessibilityRole="header">
                {t('dashboard.upcoming')}
              </Text>
            );
          }
          if (item.key === 'upcoming-empty') {
            return (
              <GlassSurface style={styles.emptySection}>
                <Text variant="sm" color="textSecondary">{t('dashboard.noUpcoming')}</Text>
              </GlassSurface>
            );
          }
          if (item.key.startsWith('upcoming-') && item.event) {
            return <UpcomingEventItem event={item.event} />;
          }
          if (item.key === 'activity-title') {
            return (
              <Text variant="md" weight="bold" style={styles.sectionTitle} accessibilityRole="header">
                {t('dashboard.recentActivity')}
              </Text>
            );
          }
          if (item.key === 'activity-empty') {
            return (
              <GlassSurface style={styles.emptySection}>
                <Text variant="sm" color="textSecondary">{t('dashboard.noActivity')}</Text>
              </GlassSurface>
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
            tintColor={TOKENS.colors.cyan}
            accessibilityLabel={t('dashboard.refresh')}
          />
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 0, backgroundColor: TOKENS.colors.background },
  flex: { flex: 1 },
  content: { padding: 16, paddingBottom: 32 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
    marginTop: 8,
  },
  createBtn: {
    height: 38,
    borderRadius: TOKENS.radii.md,
    paddingHorizontal: 12,
  },
  createBtnText: { fontSize: 13 },
  statsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 24,
  },
  statCard: {
    flex: 1,
    minWidth: '45%',
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statValue: { fontSize: 20 },
  statLabel: { marginTop: 2 },
  sectionTitle: {
    marginBottom: 12,
    marginTop: 8,
  },
  pressableItem: {
    marginBottom: 8,
  },
  timelineItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 12,
  },
  timelineDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: TOKENS.colors.cyan,
    marginRight: 12,
    ...TOKENS.shadows.glow,
  },
  timelineContent: { flex: 1 },
  timelineTitle: { color: TOKENS.colors.white },
  timelineMeta: { marginTop: 2 },
  activityItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    marginBottom: 8,
  },
  activityDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: TOKENS.colors.success,
    marginRight: 12,
  },
  activityContent: { flex: 1, flexDirection: 'row', justifyContent: 'space-between' },
  activityText: { color: TOKENS.colors.white, flex: 1, marginRight: 8 },
  activityTime: { alignSelf: 'center' },
  emptySection: {
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
    marginBottom: 12,
  },
  // Skeleton styles
  skeletonCard: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 8,
  },
});

