import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@apollo/client/react';
import QRCode from 'react-native-qrcode-svg';
import { TICKET_QUERY } from '@zeny/api-client';

function useStatusConfig(status: string): { label: string; color: string; bg: string } {
  const { t } = useTranslation();
  switch (status) {
    case 'VALID': return { label: t('tickets.statusValid'), color: '#10b981', bg: '#d1fae5' };
    case 'ACTIVE': return { label: t('tickets.statusValid'), color: '#10b981', bg: '#d1fae5' };
    case 'USED': return { label: t('tickets.statusUsed'), color: '#9ca3af', bg: '#f3f4f6' };
    case 'CANCELLED': return { label: t('tickets.statusCancelled'), color: '#ef4444', bg: '#fee2e2' };
    default: return { label: status, color: '#6b7280', bg: '#f9fafb' };
  }
}

interface TicketData {
  ticket: {
    id: string;
    status: string;
    currentQrPayload?: {
      payload: string;
      expiresAt: string;
    } | null;
    ticketType: { name: string };
    event: {
      title: string;
      startDate: string;
      venue: { name: string; address: string };
    };
  } | null;
}

export default function TicketDetailScreen() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, loading, refetch } = useQuery<TicketData>(TICKET_QUERY, { variables: { id } });
  const ticket = data?.ticket;
  const { label, color, bg } = useStatusConfig(ticket?.status ?? '');
  const expiresAt = ticket?.currentQrPayload?.expiresAt;
  const [now, setNow] = useState(() => Date.now());

  const secondsLeft = useMemo(() => {
    if (!expiresAt) return 0;
    return Math.max(0, Math.ceil((new Date(expiresAt).getTime() - now) / 1000));
  }, [expiresAt, now]);

  useEffect(() => {
    const interval = setInterval(() => {
      const nextNow = Date.now();
      setNow(nextNow);

      if (expiresAt && new Date(expiresAt).getTime() <= nextNow) {
        void refetch();
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [expiresAt, refetch]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#6366f1" />
      </View>
    );
  }

  if (!ticket) {
    return (
      <View style={styles.center}>
        <Text style={styles.notFound}>{t('tickets.notFound')}</Text>
      </View>
    );
  }

  const eventDate = new Date(ticket.event.startDate).toLocaleDateString('es-ES', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Text style={styles.eventTitle}>{ticket.event.title}</Text>
          <View style={[styles.badge, { backgroundColor: bg }]}>
            <Text style={[styles.badgeText, { color }]}>{label}</Text>
          </View>
        </View>

        <View style={styles.divider} />

        <View style={styles.row}>
          <Text style={styles.label}>{t('tickets.type')}</Text>
          <Text style={styles.value}>{ticket.ticketType.name}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>{t('tickets.date')}</Text>
          <Text style={styles.value}>{eventDate}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>{t('tickets.venue')}</Text>
          <Text style={styles.value}>{ticket.event.venue.name}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>{t('tickets.address')}</Text>
          <Text style={styles.value}>{ticket.event.venue.address}</Text>
        </View>

        <View style={styles.divider} />

        {ticket.currentQrPayload?.payload ? (
          <View
            style={styles.qrContainer}
            accessible
            accessibilityLabel={t('tickets.qrLabel')}
          >
            <QRCode
              value={ticket.currentQrPayload.payload}
              size={200}
              backgroundColor="#f9fafb"
              color="#111827"
            />
            <Text style={styles.qrSub}>{t('tickets.showQrAtEntry')}</Text>
            <Text style={styles.qrCountdown}>{t('tickets.qrRotating')} · {secondsLeft}s</Text>
          </View>
        ) : (
          <View style={styles.qrContainer}>
            <Text style={styles.qrText}>QR</Text>
            <Text style={styles.qrSub}>{t('tickets.qrWillAppear')}</Text>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9fafb', padding: 20 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 32 },
  notFound: { color: '#9ca3af', fontSize: 16 },
  card: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 5,
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 },
  eventTitle: { fontSize: 18, fontWeight: '700', color: '#111827', flex: 1, marginRight: 8 },
  badge: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10 },
  badgeText: { fontSize: 12, fontWeight: '700' },
  divider: { height: 1, backgroundColor: '#f3f4f6', marginVertical: 16 },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  label: { fontSize: 14, color: '#9ca3af' },
  value: { fontSize: 14, color: '#111827', fontWeight: '500', flex: 1, textAlign: 'right' },
  qrContainer: { alignItems: 'center', paddingVertical: 24, backgroundColor: '#f9fafb', borderRadius: 12 },
  qrText: { fontSize: 48, color: '#e5e7eb' },
  qrSub: { fontSize: 13, color: '#9ca3af', marginTop: 8 },
  qrCountdown: { fontSize: 12, color: '#6b7280', marginTop: 6, fontWeight: '600' },
});
