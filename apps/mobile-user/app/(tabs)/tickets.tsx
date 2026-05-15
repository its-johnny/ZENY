import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@apollo/client/react';
import { MY_TICKETS_QUERY } from '@zeny/api-client';

interface Ticket {
  id: string;
  status: string;
  event: { title: string; startDate: string; venue: { name: string } };
  ticketType: { name: string };
}

interface TicketEdge {
  node: Ticket;
  cursor: string;
}

function useStatusLabel(status: string): { text: string; color: string } {
  const { t } = useTranslation();
  switch (status) {
    case 'VALID': return { text: t('tickets.statusValid'), color: '#10b981' };
    case 'USED': return { text: t('tickets.statusUsed'), color: '#9ca3af' };
    case 'CANCELLED': return { text: t('tickets.statusCancelled'), color: '#ef4444' };
    default: return { text: status, color: '#6b7280' };
  }
}

function TicketItem({ item }: { item: Ticket }) {
  const { text, color } = useStatusLabel(item.status);
  const date = new Date(item.event.startDate).toLocaleDateString('es-ES', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  return (
    <Pressable style={styles.ticket} onPress={() => router.push(`/ticket/${item.id}`)}>
      <View style={styles.ticketHeader}>
        <Text style={styles.ticketTitle} numberOfLines={1}>{item.event.title}</Text>
        <View style={[styles.badge, { backgroundColor: color + '20' }]}>
          <Text style={[styles.badgeText, { color }]}>{text}</Text>
        </View>
      </View>
      <Text style={styles.ticketSub}>{item.ticketType.name}</Text>
      <Text style={styles.ticketMeta}>{item.event.venue.name} · {date}</Text>
    </Pressable>
  );
}

export default function TicketsScreen() {
  const { t } = useTranslation();
  const { data, loading } = useQuery(MY_TICKETS_QUERY, {
    variables: { first: 50 },
  });

  const tickets: Ticket[] =
    data?.myTickets?.edges?.map((edge: TicketEdge) => edge.node) ?? [];

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#6366f1" />
      </View>
    );
  }

  return (
    <FlatList
      style={styles.container}
      contentContainerStyle={styles.content}
      data={tickets}
      keyExtractor={(item: Ticket) => item.id}
      ListHeaderComponent={<Text style={styles.heading}>{t('tickets.title')}</Text>}
      ListEmptyComponent={
        <View style={styles.center}>
          <Text style={styles.emptyText}>{t('tickets.noTickets')}</Text>
        </View>
      }
      renderItem={({ item }: { item: Ticket }) => <TicketItem item={item} />}
    />
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9fafb' },
  content: { padding: 16, paddingBottom: 32 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 32 },
  heading: { fontSize: 24, fontWeight: '700', color: '#111827', marginBottom: 16 },
  emptyText: { color: '#9ca3af', fontSize: 16 },
  ticket: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  ticketHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  ticketTitle: { fontSize: 15, fontWeight: '700', color: '#111827', flex: 1, marginRight: 8 },
  badge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  badgeText: { fontSize: 12, fontWeight: '600' },
  ticketSub: { fontSize: 13, color: '#6b7280', marginBottom: 2 },
  ticketMeta: { fontSize: 12, color: '#9ca3af' },
});
