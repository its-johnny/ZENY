import { useCallback } from 'react';
import {
  ActivityIndicator,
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
import { EVENTS_QUERY } from '@zeny/api-client';
import { EventCardSkeleton } from '@/components/Skeleton';

interface Event {
  id: string;
  title: string;
  startDate: string;
  venue: { name: string; address: string };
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

function EventCard({ event }: { event: Event }) {
  const { t } = useTranslation();
  const date = new Date(event.startDate).toLocaleDateString('es-ES', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  return (
    <Pressable
      style={styles.card}
      onPress={() => router.push(`/event/${event.id}`)}
      accessibilityRole="button"
      accessibilityLabel={`${event.title}, ${event.venue.name}, ${date}`}
      accessibilityHint={t('events.opensDetails')}
    >
      <View
        style={[styles.cardImage, styles.cardImagePlaceholder]}
        accessibilityElementsHidden
        importantForAccessibility="no"
      />
      <View style={styles.cardBody}>
        <Text style={styles.cardTitle} numberOfLines={2}>
          {event.title}
        </Text>
        <Text style={styles.cardVenue} numberOfLines={1}>
          {event.venue.name}
        </Text>
        <Text style={styles.cardDate}>{date}</Text>
      </View>
    </Pressable>
  );
}

function LoadingSkeletons() {
  return (
    <View style={styles.skeletonContainer}>
      {[1, 2, 3, 4].map((i) => (
        <EventCardSkeleton key={i} />
      ))}
    </View>
  );
}

export default function HomeScreen() {
  const { t } = useTranslation();
  const { data, loading, refetch, networkStatus, fetchMore } = useQuery<EventsData>(EVENTS_QUERY, {
    variables: { first: 20, filter: { visibility: 'PUBLISHED' } },
    notifyOnNetworkStatusChange: true,
  });

  const events: Event[] =
    data?.events?.edges?.map((edge: EventEdge) => edge.node) ?? [];
  const pageInfo = data?.events?.pageInfo;
  const isRefreshing = networkStatus === 4;

  const loadMore = useCallback(() => {
    if (!pageInfo?.hasNextPage || loading) return;
    fetchMore({
      variables: { after: pageInfo.endCursor },
    });
  }, [pageInfo, loading, fetchMore]);

  if (loading && !isRefreshing && events.length === 0) {
    return (
      <View style={styles.container}>
        <View style={styles.content}>
          <Text style={styles.heading} accessibilityRole="header">
            {t('events.upcoming')}
          </Text>
          <LoadingSkeletons />
        </View>
      </View>
    );
  }

  return (
    <FlatList
      style={styles.container}
      contentContainerStyle={styles.content}
      data={events}
      keyExtractor={(item: Event) => item.id}
      renderItem={({ item }: { item: Event }) => <EventCard event={item} />}
      ListHeaderComponent={
        <Text style={styles.heading} accessibilityRole="header">
          {t('events.upcoming')}
        </Text>
      }
      ListEmptyComponent={
        <View style={styles.center} accessibilityLiveRegion="polite">
          <Text style={styles.emptyText}>{t('events.noEvents')}</Text>
        </View>
      }
      ListFooterComponent={
        pageInfo?.hasNextPage ? (
          <View style={styles.footer}>
            <ActivityIndicator size="small" color="#6366f1" />
          </View>
        ) : null
      }
      refreshControl={
        <RefreshControl
          refreshing={isRefreshing}
          onRefresh={refetch}
          tintColor="#6366f1"
          accessibilityLabel={t('events.refreshEvents')}
        />
      }
      onEndReached={loadMore}
      onEndReachedThreshold={0.5}
    />
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9fafb' },
  content: { padding: 16, paddingBottom: 32 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 32 },
  heading: { fontSize: 24, fontWeight: '700', color: '#111827', marginBottom: 16 },
  emptyText: { color: '#9ca3af', fontSize: 16 },
  skeletonContainer: { gap: 0 },
  footer: { paddingVertical: 16, alignItems: 'center' },
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    marginBottom: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  cardImage: { height: 140 },
  cardImagePlaceholder: { backgroundColor: '#e5e7eb' },
  cardBody: { padding: 16 },
  cardTitle: { fontSize: 17, fontWeight: '700', color: '#111827', marginBottom: 4 },
  cardVenue: { fontSize: 13, color: '#6b7280', marginBottom: 2 },
  cardDate: { fontSize: 13, color: '#6b7280' },
});
