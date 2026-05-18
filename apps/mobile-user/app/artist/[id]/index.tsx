import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@apollo/client/react';
import { COMPANY_QUERY, EVENTS_QUERY } from '@zeny/api-client';
import { ProfileSkeleton, EventCardSkeleton } from '@/components/Skeleton';

interface Company {
  id: string;
  name: string;
  description: string | null;
  logoUrl: string | null;
  contactEmail: string | null;
  website: string | null;
}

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

interface CompanyData {
  company: Company | null;
}

interface EventsData {
  events: {
    edges: EventEdge[];
    pageInfo: { hasNextPage: boolean; endCursor: string | null };
  };
}

export default function ArtistProfileScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useTranslation();

  const { data: companyData, loading: companyLoading } = useQuery<CompanyData>(COMPANY_QUERY, {
    variables: { id },
    skip: !id,
  });

  const { data: eventsData, loading: eventsLoading, fetchMore } = useQuery<EventsData>(EVENTS_QUERY, {
    variables: { first: 10, filter: { companyId: id } },
    skip: !id,
  });

  const company: Company | undefined = companyData?.company ?? undefined;
  const events: Event[] = eventsData?.events?.edges?.map((e: EventEdge) => e.node) ?? [];
  const pageInfo = eventsData?.events?.pageInfo;

  const loadMore = () => {
    if (!pageInfo?.hasNextPage || eventsLoading) return;
    fetchMore({
      variables: { after: pageInfo.endCursor },
    });
  };

  if (companyLoading) {
    return (
      <View style={styles.container}>
        <ProfileSkeleton />
        <View style={styles.eventsSection}>
          {[1, 2, 3].map((i) => (
            <EventCardSkeleton key={i} />
          ))}
        </View>
      </View>
    );
  }

  if (!company) {
    return (
      <View style={styles.center}>
        <Text style={styles.emptyText}>{t('errors.notFound')}</Text>
      </View>
    );
  }

  const renderHeader = () => (
    <View style={styles.profileHeader}>
      <View style={styles.avatar}>
        <Text style={styles.avatarText}>{company.name.charAt(0).toUpperCase()}</Text>
      </View>
      <Text style={styles.name}>{company.name}</Text>
      {company.description && (
        <Text style={styles.description}>{company.description}</Text>
      )}
      {company.website && (
        <Text style={styles.website}>{company.website}</Text>
      )}
      <Text style={styles.eventsHeading}>{t('artist.events')}</Text>
    </View>
  );

  const renderEventCard = ({ item }: { item: Event }) => {
    const date = new Date(item.startDate).toLocaleDateString('es-ES', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });

    return (
      <Pressable
        style={styles.eventCard}
        onPress={() => router.push(`/event/${item.id}`)}
        accessibilityRole="button"
        accessibilityLabel={`${item.title}, ${date}`}
      >
        <View style={styles.eventCardImage} />
        <View style={styles.eventCardBody}>
          <Text style={styles.eventCardTitle} numberOfLines={2}>
            {item.title}
          </Text>
          <Text style={styles.eventCardMeta} numberOfLines={1}>
            {date} · {item.venue.name}
          </Text>
        </View>
      </Pressable>
    );
  };

  return (
    <FlatList
      style={styles.container}
      contentContainerStyle={styles.content}
      data={events}
      keyExtractor={(item: Event) => item.id}
      renderItem={renderEventCard}
      ListHeaderComponent={renderHeader}
      ListEmptyComponent={
        eventsLoading ? (
          <View>
            {[1, 2, 3].map((i) => (
              <EventCardSkeleton key={i} />
            ))}
          </View>
        ) : (
          <Text style={styles.emptyText}>{t('artist.noEvents')}</Text>
        )
      }
      onEndReached={loadMore}
      onEndReachedThreshold={0.5}
    />
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9fafb' },
  content: { paddingBottom: 32 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 32 },
  profileHeader: { alignItems: 'center', paddingTop: 24, paddingHorizontal: 16 },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#6366f1',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: { fontSize: 32, fontWeight: '700', color: '#fff' },
  name: { fontSize: 22, fontWeight: '700', color: '#111827', marginTop: 12 },
  description: { fontSize: 14, color: '#6b7280', textAlign: 'center', marginTop: 8, lineHeight: 20 },
  website: { fontSize: 13, color: '#6366f1', marginTop: 6 },
  eventsHeading: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    alignSelf: 'flex-start',
    marginTop: 24,
    marginBottom: 12,
  },
  eventsSection: { paddingHorizontal: 16 },
  eventCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    marginHorizontal: 16,
    marginBottom: 12,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  eventCardImage: { height: 120, backgroundColor: '#e5e7eb' },
  eventCardBody: { padding: 12 },
  eventCardTitle: { fontSize: 15, fontWeight: '600', color: '#111827', marginBottom: 4 },
  eventCardMeta: { fontSize: 12, color: '#6b7280' },
  emptyText: { color: '#9ca3af', fontSize: 15, textAlign: 'center', padding: 24 },
});
