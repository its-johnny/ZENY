import { useCallback } from 'react';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@apollo/client/react';
import { EVENTS_QUERY } from '@zeny/api-client';
import { Screen, Text, EventCard, Skeleton, TOKENS } from '@zeny/mobile-ui';

interface Event {
  id: string;
  title: string;
  startDate: string;
  venue: { name: string; address: string };
  imageUrl?: string | null;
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

function LoadingSkeletons() {
  return (
    <View style={styles.skeletonContainer}>
      {[1, 2, 3].map((i) => (
        <View key={i} style={styles.skeletonCard}>
          <Skeleton height={140} borderRadius={TOKENS.radii.lg} />
          <View style={styles.skeletonTextContainer}>
            <Skeleton width="40%" height={16} style={{ marginBottom: 8 }} />
            <Skeleton width="80%" height={20} style={{ marginBottom: 8 }} />
            <Skeleton width="60%" height={14} />
          </View>
        </View>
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
      <Screen style={styles.container}>
        <View style={styles.content}>
          <Text variant="title" weight="bold" style={styles.heading} accessibilityRole="header">
            {t('events.upcoming')}
          </Text>
          <LoadingSkeletons />
        </View>
      </Screen>
    );
  }

  return (
    <Screen style={styles.container}>
      <FlatList
        data={events}
        keyExtractor={(item: Event) => item.id}
        renderItem={({ item }: { item: Event }) => {
          const formattedDate = new Date(item.startDate).toLocaleDateString('es-ES', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
          });
          return (
            <EventCard
              title={item.title}
              date={formattedDate}
              venue={item.venue.name}
              imageUrl={item.imageUrl}
              onPress={() => router.push(`/event/${item.id}`)}
              style={styles.cardSpacing}
            />
          );
        }}
        contentContainerStyle={styles.content}
        ListHeaderComponent={
          <Text variant="title" weight="bold" style={styles.heading} accessibilityRole="header">
            {t('events.upcoming')}
          </Text>
        }
        ListEmptyComponent={
          <View style={styles.center} accessibilityLiveRegion="polite">
            <Text variant="md" color="textSecondary" style={styles.emptyText}>{t('events.noEvents')}</Text>
          </View>
        }
        ListFooterComponent={
          pageInfo?.hasNextPage ? (
            <View style={styles.footer}>
              <ActivityIndicator size="small" color={TOKENS.colors.magenta} />
            </View>
          ) : null
        }
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={refetch}
            tintColor={TOKENS.colors.magenta}
            colors={[TOKENS.colors.magenta]}
            accessibilityLabel={t('events.refreshEvents')}
          />
        }
        onEndReached={loadMore}
        onEndReachedThreshold={0.5}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 0,
    backgroundColor: TOKENS.colors.background,
  },
  content: {
    padding: 16,
    paddingBottom: 32,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
    marginTop: 64,
  },
  heading: {
    marginBottom: 24,
    marginTop: 48,
    color: TOKENS.colors.white,
  },
  emptyText: {
    textAlign: 'center',
  },
  skeletonContainer: {
    gap: 16,
  },
  skeletonCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderRadius: TOKENS.radii.lg,
    borderWidth: 1,
    borderColor: TOKENS.colors.border,
    overflow: 'hidden',
    marginBottom: 16,
  },
  skeletonTextContainer: {
    padding: 16,
  },
  footer: {
    paddingVertical: 16,
    alignItems: 'center',
  },
  cardSpacing: {
    marginBottom: 16,
  },
});

