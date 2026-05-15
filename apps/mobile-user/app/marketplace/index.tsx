import { useCallback, useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@apollo/client/react';
import { EVENTS_QUERY } from '@zeny/api-client';
import { EventCardHorizontalSkeleton } from '@/components/Skeleton';

const CATEGORIES = [
  { key: 'music', icon: '🎵' },
  { key: 'sports', icon: '⚽' },
  { key: 'arts', icon: '🎨' },
  { key: 'food', icon: '🍕' },
  { key: 'tech', icon: '💻' },
  { key: 'nightlife', icon: '🌙' },
  { key: 'theater', icon: '🎭' },
  { key: 'comedy', icon: '😂' },
] as const;

interface Event {
  id: string;
  title: string;
  startDate: string;
  category: string | null;
  venue: { name: string; address: string };
  company: { id: string; name: string };
}

interface EventEdge {
  node: Event;
  cursor: string;
}

interface EventsData {
  events: {
    edges: EventEdge[];
    pageInfo: { hasNextPage: boolean; endCursor: string | null };
  };
}

function HorizontalEventCard({ event }: { event: Event }) {
  const date = new Date(event.startDate).toLocaleDateString('es-ES', {
    day: 'numeric',
    month: 'short',
  });

  return (
    <Pressable
      style={styles.horizontalCard}
      onPress={() => router.push(`/event/${event.id}`)}
      accessibilityRole="button"
      accessibilityLabel={`${event.title}, ${date}`}
    >
      <View style={styles.horizontalCardImage} />
      <Text style={styles.horizontalCardTitle} numberOfLines={2}>
        {event.title}
      </Text>
      <Text style={styles.horizontalCardMeta} numberOfLines={1}>
        {date} · {event.venue.name}
      </Text>
    </Pressable>
  );
}

function SectionHeader({ title, onSeeAll }: { title: string; onSeeAll?: () => void }) {
  const { t } = useTranslation();
  return (
    <View style={styles.sectionHeader}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {onSeeAll && (
        <Pressable onPress={onSeeAll}>
          <Text style={styles.seeAllText}>{t('common.seeAll')}</Text>
        </Pressable>
      )}
    </View>
  );
}

function HorizontalEventList({ events, loading }: { events: Event[]; loading: boolean }) {
  if (loading) {
    return (
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.horizontalList}>
        {[1, 2, 3].map((i) => (
          <EventCardHorizontalSkeleton key={i} />
        ))}
      </ScrollView>
    );
  }

  return (
    <FlatList
      horizontal
      showsHorizontalScrollIndicator={false}
      data={events}
      keyExtractor={(item: Event) => item.id}
      renderItem={({ item }: { item: Event }) => <HorizontalEventCard event={item} />}
      contentContainerStyle={styles.horizontalListContent}
      style={styles.horizontalList}
    />
  );
}

export default function MarketplaceScreen() {
  const { t } = useTranslation();
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  const { data: trendingData, loading: trendingLoading, refetch: refetchTrending } = useQuery<EventsData>(
    EVENTS_QUERY,
    {
      variables: {
        first: 10,
        filter: selectedCategory ? { category: selectedCategory } : undefined,
      },
      notifyOnNetworkStatusChange: true,
    },
  );

  const { data: upcomingData, loading: upcomingLoading, refetch: refetchUpcoming } = useQuery<EventsData>(
    EVENTS_QUERY,
    {
      variables: {
        first: 10,
        filter: { ...(selectedCategory ? { category: selectedCategory } : {}) },
      },
      notifyOnNetworkStatusChange: true,
    },
  );

  const trendingEvents = trendingData?.events?.edges?.map((e: EventEdge) => e.node) ?? [];
  const upcomingEvents = upcomingData?.events?.edges?.map((e: EventEdge) => e.node) ?? [];

  const [refreshing, setRefreshing] = useState(false);
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([refetchTrending(), refetchUpcoming()]);
    setRefreshing(false);
  }, [refetchTrending, refetchUpcoming]);

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#6366f1" />
      }
    >
      <Text style={styles.heading} accessibilityRole="header">
        {t('marketplace.title')}
      </Text>

      {/* Categories */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.categoriesRow}
        contentContainerStyle={styles.categoriesContent}
      >
        {CATEGORIES.map((cat) => (
          <Pressable
            key={cat.key}
            style={[
              styles.categoryChip,
              selectedCategory === cat.key && styles.categoryChipActive,
            ]}
            onPress={() =>
              setSelectedCategory(selectedCategory === cat.key ? null : cat.key)
            }
            accessibilityRole="button"
            accessibilityState={{ selected: selectedCategory === cat.key }}
            accessibilityLabel={t(`marketplace.categories.${cat.key}`)}
          >
            <Text style={styles.categoryIcon}>{cat.icon}</Text>
            <Text
              style={[
                styles.categoryText,
                selectedCategory === cat.key && styles.categoryTextActive,
              ]}
            >
              {t(`marketplace.categories.${cat.key}`)}
            </Text>
          </Pressable>
        ))}
      </ScrollView>

      {/* Trending Section */}
      <SectionHeader title={t('marketplace.trending')} />
      <HorizontalEventList events={trendingEvents} loading={trendingLoading} />

      {/* Upcoming Section */}
      <SectionHeader title={t('marketplace.upcoming')} />
      <HorizontalEventList events={upcomingEvents} loading={upcomingLoading} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9fafb' },
  content: { paddingBottom: 32 },
  heading: { fontSize: 28, fontWeight: '800', color: '#111827', paddingHorizontal: 16, paddingTop: 16 },
  categoriesRow: { marginTop: 16 },
  categoriesContent: { paddingHorizontal: 16, gap: 8 },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    marginRight: 8,
  },
  categoryChipActive: {
    backgroundColor: '#6366f1',
    borderColor: '#6366f1',
  },
  categoryIcon: { fontSize: 16 },
  categoryText: { fontSize: 13, fontWeight: '600', color: '#374151' },
  categoryTextActive: { color: '#fff' },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    marginTop: 24,
    marginBottom: 12,
  },
  sectionTitle: { fontSize: 20, fontWeight: '700', color: '#111827' },
  seeAllText: { fontSize: 14, color: '#6366f1', fontWeight: '600' },
  horizontalList: { paddingLeft: 16 },
  horizontalListContent: { paddingRight: 16 },
  horizontalCard: { width: 160, marginRight: 12 },
  horizontalCardImage: {
    width: 160,
    height: 100,
    borderRadius: 12,
    backgroundColor: '#e5e7eb',
  },
  horizontalCardTitle: { fontSize: 14, fontWeight: '600', color: '#111827', marginTop: 8 },
  horizontalCardMeta: { fontSize: 12, color: '#6b7280', marginTop: 2 },
});
