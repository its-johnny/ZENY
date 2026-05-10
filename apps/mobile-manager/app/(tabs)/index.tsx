/**
 * Events list screen — shows all events for the manager's companies.
 * Includes draft, published, and archived events (unlike the public consumer view).
 * Publish/archive actions are available inline.
 */
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { useQuery, useMutation } from '@apollo/client/react';
import {
  MY_COMPANY_EVENTS_QUERY,
  PUBLISH_EVENT_MUTATION,
  ARCHIVE_EVENT_MUTATION,
} from '@zeny/api-client';

type EventVisibility = 'draft' | 'published' | 'archived';

interface EventItem {
  id: string;
  title: string;
  startDate: string;
  visibility: EventVisibility;
  venue: { name: string };
}

interface EventEdge {
  node: EventItem;
  cursor: string;
}

const VISIBILITY_LABEL: Record<EventVisibility, string> = {
  draft: 'Borrador',
  published: 'Publicado',
  archived: 'Archivado',
};

const VISIBILITY_COLOR: Record<EventVisibility, string> = {
  draft: '#f59e0b',
  published: '#10b981',
  archived: '#9ca3af',
};

function VisibilityBadge({ visibility }: { visibility: EventVisibility }) {
  return (
    <View
      style={[styles.badge, { backgroundColor: VISIBILITY_COLOR[visibility] + '22' }]}
      /* Announce badge value to screen readers (43.5) */
      accessibilityLabel={`Estado: ${VISIBILITY_LABEL[visibility]}`}
      accessibilityRole="text"
    >
      <Text style={[styles.badgeText, { color: VISIBILITY_COLOR[visibility] }]}>
        {VISIBILITY_LABEL[visibility]}
      </Text>
    </View>
  );
}

function EventCard({ event, onRefetch }: { event: EventItem; onRefetch: () => void }) {
  const [publishEvent, { loading: publishing }] = useMutation(PUBLISH_EVENT_MUTATION);
  const [archiveEvent, { loading: archiving }] = useMutation(ARCHIVE_EVENT_MUTATION);

  const date = new Date(event.startDate).toLocaleDateString('es-ES', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  const handlePublish = async () => {
    try {
      await publishEvent({ variables: { id: event.id } });
      onRefetch();
    } catch {
      Alert.alert('Error', 'No se pudo publicar el evento.');
    }
  };

  const handleArchive = async () => {
    Alert.alert('Archivar evento', '¿Seguro que quieres archivar este evento?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Archivar',
        style: 'destructive',
        onPress: async () => {
          try {
            await archiveEvent({ variables: { id: event.id } });
            onRefetch();
          } catch {
            Alert.alert('Error', 'No se pudo archivar el evento.');
          }
        },
      },
    ]);
  };

  return (
    <Pressable
      style={styles.card}
      onPress={() => router.push(`/event/${event.id}`)}
      accessibilityRole="button"
      accessibilityLabel={`Ver evento ${event.title}, ${event.venue.name}, ${date}`}
      accessibilityHint="Abre los detalles del evento"
    >
      <View style={styles.cardHeader}>
        <Text style={styles.cardTitle} numberOfLines={2}>
          {event.title}
        </Text>
        <VisibilityBadge visibility={event.visibility} />
      </View>
      <Text style={styles.cardMeta}>{event.venue.name}</Text>
      <Text style={styles.cardMeta}>{date}</Text>

      <View style={styles.cardActions}>
        {event.visibility === 'draft' && (
          <Pressable
            style={[styles.actionBtn, styles.publishBtn]}
            onPress={handlePublish}
            disabled={publishing}
            accessibilityRole="button"
            accessibilityLabel="Publicar evento"
            accessibilityHint="Cambia el estado del evento a publicado"
            accessibilityState={{ disabled: publishing, busy: publishing }}
          >
            <Text style={styles.publishBtnText}>
              {publishing ? 'Publicando\u2026' : 'Publicar'}
            </Text>
          </Pressable>
        )}
        {event.visibility === 'published' && (
          <Pressable
            style={[styles.actionBtn, styles.archiveBtn]}
            onPress={handleArchive}
            disabled={archiving}
            accessibilityRole="button"
            accessibilityLabel="Archivar evento"
            accessibilityHint="Cambia el estado del evento a archivado"
            accessibilityState={{ disabled: archiving, busy: archiving }}
          >
            <Text style={styles.archiveBtnText}>
              {archiving ? 'Archivando\u2026' : 'Archivar'}
            </Text>
          </Pressable>
        )}
      </View>
    </Pressable>
  );
}

export default function EventsScreen() {
  const { data, loading, refetch, networkStatus } = useQuery(MY_COMPANY_EVENTS_QUERY, {
    variables: { first: 50 },
    notifyOnNetworkStatusChange: true,
  });

  const events: EventItem[] =
    data?.myCompanyEvents?.edges?.map((edge: EventEdge) => edge.node) ?? [];
  const isRefreshing = networkStatus === 4;

  if (loading && !isRefreshing && events.length === 0) {
    return (
      <View style={styles.center}>
        <ActivityIndicator
          size="large"
          color="#6366f1"
          accessibilityLabel="Cargando eventos"
        />
      </View>
    );
  }

  return (
    <FlatList<EventItem>
      style={styles.container}
      contentContainerStyle={styles.content}
      data={events}
      keyExtractor={(item: EventItem) => item.id}
      renderItem={({ item }: { item: EventItem }) => (
        <EventCard event={item} onRefetch={refetch} />
      )}
      ListHeaderComponent={
        <View style={styles.listHeader}>
          {/* accessibilityRole="header" marks this as a heading (43.5) */}
          <Text style={styles.heading} accessibilityRole="header">
            Mis eventos
          </Text>
          <Pressable
            style={styles.createBtn}
            onPress={() => router.push('/event/create')}
            accessibilityRole="button"
            accessibilityLabel="Crear nuevo evento"
            accessibilityHint="Abre el formulario para crear un nuevo evento"
          >
            <Text style={styles.createBtnText}>+ Nuevo</Text>
          </Pressable>
        </View>
      }
      ListEmptyComponent={
        <View style={styles.center} accessibilityLiveRegion="polite">
          <Text style={styles.emptyText}>No tienes eventos todav\u00eda</Text>
          <Pressable
            style={[styles.createBtn, { marginTop: 16 }]}
            onPress={() => router.push('/event/create')}
            accessibilityRole="button"
            accessibilityLabel="Crear primer evento"
          >
            <Text style={styles.createBtnText}>Crear primer evento</Text>
          </Pressable>
        </View>
      }
      refreshControl={
        <RefreshControl
          refreshing={isRefreshing}
          onRefresh={refetch}
          tintColor="#6366f1"
          accessibilityLabel="Actualizar lista de eventos"
        />
      }
    />
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9fafb' },
  content: { padding: 16, paddingBottom: 32 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 32 },
  listHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  heading: { fontSize: 24, fontWeight: '700', color: '#111827' },
  emptyText: { color: '#9ca3af', fontSize: 16 },
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    marginBottom: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 6,
  },
  cardTitle: { fontSize: 16, fontWeight: '700', color: '#111827', flex: 1, marginRight: 8 },
  cardMeta: { fontSize: 13, color: '#6b7280', marginBottom: 2 },
  badge: { borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 },
  badgeText: { fontSize: 11, fontWeight: '600' },
  cardActions: { flexDirection: 'row', marginTop: 12, gap: 8 },
  actionBtn: { borderRadius: 8, paddingHorizontal: 14, paddingVertical: 8 },
  publishBtn: { backgroundColor: '#10b98122' },
  publishBtnText: { color: '#10b981', fontWeight: '600', fontSize: 13 },
  archiveBtn: { backgroundColor: '#9ca3af22' },
  archiveBtnText: { color: '#6b7280', fontWeight: '600', fontSize: 13 },
  createBtn: {
    backgroundColor: '#6366f1',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  createBtnText: { color: '#fff', fontWeight: '700', fontSize: 13 },
});
