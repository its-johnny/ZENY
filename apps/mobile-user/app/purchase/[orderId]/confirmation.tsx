/**
 * Order confirmation screen.
 *
 * Displayed after the Stripe Payment Sheet completes. Polls myOrders/myTickets
 * every 2s until the order flips to "paid" (Stripe webhook → Tickets.confirm_payment),
 * then shows the success state with a CTA to view the user's tickets.
 */
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@apollo/client/react';
import { MY_ORDERS_QUERY } from '@zeny/api-client';

const IS_EXPO_GO =
  Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

interface Order {
  id: string;
  totalAmount: number;
  currency: string;
  status: 'pending' | 'paid' | 'failed' | 'refunded' | 'expired';
  eventId: string;
  tickets: { id: string; status: string }[];
}

interface MyOrdersData {
  myOrders: Order[];
}

const POLL_INTERVAL_MS = 2000;
const POLL_TIMEOUT_MS = 60_000;

function formatPrice(cents: number, currency: string) {
  return `${(cents / 100).toFixed(2)} ${currency}`;
}

export default function ConfirmationScreen() {
  const { orderId } = useLocalSearchParams<{ orderId: string }>();
  const { t } = useTranslation();
  const [elapsed, setElapsed] = useState(0);

  const { data, refetch } = useQuery<MyOrdersData>(MY_ORDERS_QUERY, {
    variables: { limit: 50 },
    pollInterval: POLL_INTERVAL_MS,
    notifyOnNetworkStatusChange: true,
  });

  useEffect(() => {
    const start = Date.now();
    const id = setInterval(() => setElapsed(Date.now() - start), 500);
    return () => clearInterval(id);
  }, []);

  const order = data?.myOrders.find((o: Order) => o.id === orderId);
  const status = order?.status ?? 'pending';
  const isPaid = status === 'paid';
  const isFailed = status === 'failed' || status === 'expired';
  const timedOut = elapsed >= POLL_TIMEOUT_MS;

  // Send push notification on successful purchase (fires once)
  const notificationSent = useRef(false);
  useEffect(() => {
    if (isPaid && order && !notificationSent.current) {
      notificationSent.current = true;
      // Skip in Expo Go (SDK 53+) where notifications are unavailable.
      if (IS_EXPO_GO) return;
      // Lazy-load to avoid evaluating expo-notifications at module load.
      import('@/lib/notifications')
        .then(({ schedulePurchaseConfirmationNotification }) => {
          return schedulePurchaseConfirmationNotification({
            orderId: order.id,
            eventTitle: order.eventId, // TODO: resolve event title from eventId
            ticketCount: order.tickets.length,
            totalAmount: formatPrice(order.totalAmount, order.currency),
          });
        })
        .catch((err) => console.warn('[Purchase] notification failed:', err));
    }
  }, [isPaid, order]);

  if (isPaid) {
    return (
      <ScrollView contentContainerStyle={styles.center}>
        <View style={styles.successCircle}>
          <Ionicons name="checkmark" size={64} color="#fff" />
        </View>
        <Text style={styles.successTitle}>{t('purchase.confirmedTitle')}</Text>
        <Text style={styles.successSubtitle}>{t('purchase.confirmedSubtitle')}</Text>

        {!!order && (
          <View style={styles.orderCard}>
            <View style={styles.row}>
              <Text style={styles.label}>{t('purchase.tickets')}</Text>
              <Text style={styles.value}>{order.tickets.length}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.label}>{t('purchase.totalPaid')}</Text>
              <Text style={styles.value}>{formatPrice(order.totalAmount, order.currency)}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.label}>{t('purchase.orderId')}</Text>
              <Text style={styles.valueMono} numberOfLines={1} ellipsizeMode="middle">
                {order.id}
              </Text>
            </View>
          </View>
        )}

        <Pressable
          style={styles.primaryBtn}
          onPress={() => router.replace('/(tabs)/tickets')}
          accessibilityRole="button"
        >
          <Text style={styles.primaryBtnText}>{t('purchase.viewMyTickets')}</Text>
        </Pressable>
        <Pressable
          style={styles.secondaryBtn}
          onPress={() => router.replace('/(tabs)')}
          accessibilityRole="button"
        >
          <Text style={styles.secondaryBtnText}>{t('purchase.backToHome')}</Text>
        </Pressable>
      </ScrollView>
    );
  }

  if (isFailed) {
    return (
      <View style={styles.center}>
        <View style={styles.failCircle}>
          <Ionicons name="close" size={64} color="#fff" />
        </View>
        <Text style={styles.failTitle}>{t('purchase.failedTitle')}</Text>
        <Text style={styles.failSubtitle}>{t('purchase.failedSubtitle')}</Text>
        <Pressable
          style={styles.primaryBtn}
          onPress={() => router.replace('/(tabs)')}
          accessibilityRole="button"
        >
          <Text style={styles.primaryBtnText}>{t('purchase.backToHome')}</Text>
        </Pressable>
      </View>
    );
  }

  if (timedOut) {
    return (
      <View style={styles.center}>
        <Text style={styles.warnTitle}>{t('purchase.takingLongerTitle')}</Text>
        <Text style={styles.warnSubtitle}>{t('purchase.takingLongerSubtitle')}</Text>
        <Pressable style={styles.primaryBtn} onPress={() => refetch()}>
          <Text style={styles.primaryBtnText}>{t('common.retry')}</Text>
        </Pressable>
        <Pressable style={styles.secondaryBtn} onPress={() => router.replace('/(tabs)/tickets')}>
          <Text style={styles.secondaryBtnText}>{t('purchase.viewMyTickets')}</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.center}>
      <ActivityIndicator color="#6366f1" size="large" />
      <Text style={styles.pendingTitle}>{t('purchase.confirmingTitle')}</Text>
      <Text style={styles.pendingSubtitle}>{t('purchase.confirmingSubtitle')}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  center: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    backgroundColor: '#fff',
  },
  successCircle: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: '#10b981',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  successTitle: { fontSize: 22, fontWeight: '800', color: '#111827', marginBottom: 8 },
  successSubtitle: { fontSize: 14, color: '#6b7280', textAlign: 'center', marginBottom: 24 },
  failCircle: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: '#ef4444',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  failTitle: { fontSize: 22, fontWeight: '800', color: '#111827', marginBottom: 8 },
  failSubtitle: { fontSize: 14, color: '#6b7280', textAlign: 'center', marginBottom: 24 },
  pendingTitle: { fontSize: 20, fontWeight: '700', color: '#111827', marginTop: 20 },
  pendingSubtitle: { fontSize: 14, color: '#6b7280', textAlign: 'center', marginTop: 8 },
  warnTitle: { fontSize: 20, fontWeight: '700', color: '#111827', marginBottom: 8 },
  warnSubtitle: { fontSize: 14, color: '#6b7280', textAlign: 'center', marginBottom: 24 },
  orderCard: {
    backgroundColor: '#f9fafb',
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
    width: '100%',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  label: { fontSize: 14, color: '#6b7280' },
  value: { fontSize: 14, color: '#111827', fontWeight: '600' },
  valueMono: { fontSize: 12, color: '#374151', fontFamily: 'Courier', maxWidth: 200 },
  primaryBtn: {
    backgroundColor: '#6366f1',
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 32,
    alignItems: 'center',
    width: '100%',
    marginBottom: 12,
  },
  primaryBtnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  secondaryBtn: {
    paddingVertical: 12,
    paddingHorizontal: 24,
    alignItems: 'center',
  },
  secondaryBtnText: { color: '#6366f1', fontWeight: '600', fontSize: 15 },
});
