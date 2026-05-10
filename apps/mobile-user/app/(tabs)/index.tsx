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
import { useQuery } from '@apollo/client/react';
import { EVENTS_QUERY } from '@zeny/api-client';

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

function EventCard({ event }: { event: Event }) {
  const date = new Date(event.startDate).toLocaleDateString('es-ES', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  return (
    <Pressable
      style={styles.card}
      onPress={() => router.push(`/event/${event.id}`)}
      /* Screen reader support — VoiceOver / TalkBack (43.5) */
      accessibilityRole="button"
      accessibilityLabel={`${event.title}, ${event.venue.name}, ${date}`}
      accessibilityHint="Opens event details"
    >
      {/* Cover placeholder — decorative, hidden from screen readers (43.5) */}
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

export default function HomeScreen() {
  const { data, loading, refetch, networkStatus } = useQuery(EVENTS_QUERY, {
    variables: { first: 20 },
    notifyOnNetworkStatusChange: true,
  });

  const events: Event[] =
    data?.events?.edges?.map((edge: EventEdge) => edge.node) ?? [];
  const isRefreshing = networkStatus === 4;

  if (loading && !isRefreshing && events.length === 0) {
    return (
      <View style={styles.center}>
        <ActivityIndicator
          testID="loading"
          size="large"
          color="#6366f1"
          accessibilityLabel="Loading events"
        />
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
        /* accessibilityRole="header" marks this as a heading for TalkBack (43.5) */
        <Text style={styles.heading} accessibilityRole="header">
          Eventos próximos
        </Text>
      }
      ListEmptyComponent={
        <View style={styles.center} accessibilityLiveRegion="polite">
          <Text style={styles.emptyText}>No hay eventos disponibles</Text>
        </View>
      }
      refreshControl={
        <RefreshControl
          refreshing={isRefreshing}
          onRefresh={refetch}
          tintColor="#6366f1"
          accessibilityLabel="Pull to refresh events"
        />
      }
    />
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9fafb' },
  content: { padding: 16, paddingBottom: 32 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 32 },
  heading: { fontSize: 24, fontWeight: '700', color: '#111827', marginBottom: 16 },
  emptyText: { color: '#9ca3af', fontSize: 16 },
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
