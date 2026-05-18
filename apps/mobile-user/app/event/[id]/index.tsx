import { ActivityIndicator, Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@apollo/client/react';
import { EVENT_QUERY, EVENT_TICKET_TYPES_QUERY } from '@zeny/api-client';

interface TicketTypeRef {
  id: string;
  available: number;
}

interface EventTicketTypesData {
  eventTicketTypes: TicketTypeRef[];
}

interface EventData {
  event: {
    id: string;
    title: string;
    description: string | null;
    category: string | null;
    startDate: string;
    venue: { name: string; address: string };
  } | null;
}

export default function EventDetailScreen() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, loading } = useQuery<EventData>(EVENT_QUERY, { variables: { id } });
  const { data: ticketTypesData } = useQuery<EventTicketTypesData>(EVENT_TICKET_TYPES_QUERY, {
    variables: { eventId: id },
    skip: !id,
  });

  const hasTicketsForSale = (ticketTypesData?.eventTicketTypes ?? []).some(
    (tt: TicketTypeRef) => tt.available > 0,
  );

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator
          size="large"
          color="#6366f1"
          accessibilityLabel={t('events.loadingEvents')}
        />
      </View>
    );
  }

  const event = data?.event;

  if (!event) {
    return (
      <View
        style={styles.center}
        accessibilityLiveRegion="assertive"
        accessibilityLabel={t('events.notFound')}
      >
        <Text style={styles.notFound}>{t('events.notFound')}</Text>
      </View>
    );
  }

  const date = new Date(event.startDate).toLocaleDateString('es-ES', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  return (
    <ScrollView style={styles.container}>
      <View
        style={[styles.cover, styles.coverPlaceholder]}
        accessibilityElementsHidden
        importantForAccessibility="no"
      />

      <View style={styles.body}>
        <Text style={styles.title} accessibilityRole="header">
          {event.title}
        </Text>
        <Text style={styles.date} accessibilityLabel={`${t('events.date')}: ${date}`}>
          {date}
        </Text>

        <View
          style={styles.venueRow}
          accessibilityLabel={`${t('events.location')}: ${event.venue.name}, ${event.venue.address}`}
        >
          <Text style={styles.venueName}>{event.venue.name}</Text>
          <Text style={styles.venueAddress}>{event.venue.address}</Text>
        </View>

        {event.description && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle} accessibilityRole="header">
              {t('events.aboutEvent')}
            </Text>
            <Text style={styles.description}>{event.description}</Text>
          </View>
        )}

        {event.category && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle} accessibilityRole="header">
              {t('events.category')}
            </Text>
            <Text style={styles.description}>{event.category}</Text>
          </View>
        )}

        <Pressable
          style={styles.shareBtn}
          onPress={async () => {
            try {
              await Share.share({
                title: event.title,
                message: `${event.title} — https://zeny.app/events/${id}`,
                url: `https://zeny.app/events/${id}`,
              });
            } catch {
              // User cancelled or share failed
            }
          }}
          accessibilityRole="button"
          accessibilityLabel={t('events.share')}
        >
          <Text style={styles.shareBtnText}>{t('events.share')}</Text>
        </Pressable>

        <Pressable
          style={[styles.buyBtn, !hasTicketsForSale && { opacity: 0.5 }]}
          onPress={() => hasTicketsForSale && router.push(`/event/${id}/purchase`)}
          accessibilityRole="button"
          accessibilityLabel={t('events.buyTicket')}
          accessibilityState={{ disabled: !hasTicketsForSale }}
          disabled={!hasTicketsForSale}
        >
          <Text style={styles.buyBtnText}>
            {hasTicketsForSale ? t('events.buyTicket') : t('purchase.soldOut')}
          </Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 32 },
  notFound: { color: '#9ca3af', fontSize: 16 },
  cover: { width: '100%', height: 220 },
  coverPlaceholder: { backgroundColor: '#e5e7eb' },
  body: { padding: 20 },
  title: { fontSize: 24, fontWeight: '800', color: '#111827', marginBottom: 8 },
  date: { fontSize: 14, color: '#6366f1', fontWeight: '600', marginBottom: 12 },
  venueRow: { marginBottom: 20 },
  venueName: { fontSize: 16, fontWeight: '600', color: '#374151' },
  venueAddress: { fontSize: 14, color: '#9ca3af', marginTop: 2 },
  section: { marginBottom: 24 },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#9ca3af',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 12,
  },
  description: { fontSize: 15, color: '#374151', lineHeight: 22 },
  buyBtn: {
    backgroundColor: '#6366f1',
    borderRadius: 14,
    paddingVertical: 18,
    alignItems: 'center',
    marginTop: 8,
  },
  buyBtnText: { color: '#fff', fontWeight: '700', fontSize: 17 },
  shareBtn: {
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 8,
  },
  shareBtnText: { color: '#6366f1', fontWeight: '600', fontSize: 15 },
});
