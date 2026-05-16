/**
 * Purchase flow: ticket type selection + quantity + Stripe payment sheet.
 *
 * Mobile equivalent of Phase 16 task 106.5. Backend is fully ready: this
 * screen consumes EVENT_TICKET_TYPES_QUERY for inventory, PURCHASE_TICKETS_MUTATION
 * to create the order + Stripe PaymentIntent, then mounts the Stripe Payment
 * Sheet with the returned client_secret.
 */
import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useMutation, useQuery } from '@apollo/client/react';
import { useStripe } from '@stripe/stripe-react-native';
import {
  EVENT_QUERY,
  EVENT_TICKET_TYPES_QUERY,
  PURCHASE_TICKETS_MUTATION,
} from '@zeny/api-client';

interface TicketType {
  id: string;
  name: string;
  description: string | null;
  price: number;
  currency: string;
  available: number;
  saleStart: string | null;
  saleEnd: string | null;
}

interface EventTicketTypesData {
  eventTicketTypes: TicketType[];
}

interface PurchaseOrder {
  id: string;
  totalAmount: number;
  currency: string;
  status: string;
  clientSecret: string | null;
}

interface PurchaseResult {
  purchaseTickets: PurchaseOrder;
}

function formatPrice(cents: number, currency: string) {
  const amount = (cents / 100).toFixed(2);
  return `${amount} ${currency}`;
}

function isOnSale(tt: TicketType): boolean {
  const now = Date.now();
  if (tt.saleStart && new Date(tt.saleStart).getTime() > now) return false;
  if (tt.saleEnd && new Date(tt.saleEnd).getTime() < now) return false;
  return tt.available > 0;
}

interface QuantityRowProps {
  ticketType: TicketType;
  qty: number;
  onChange: (next: number) => void;
}

function QuantityRow({ ticketType, qty, onChange }: QuantityRowProps) {
  const { t } = useTranslation();
  const sellable = isOnSale(ticketType);
  const max = Math.min(ticketType.available, 10);
  const incLabel = t('purchase.increase', { name: ticketType.name });
  const decLabel = t('purchase.decrease', { name: ticketType.name });

  return (
    <View
      style={[styles.tierRow, !sellable && styles.tierRowDisabled]}
      accessibilityRole="adjustable"
      accessibilityLabel={`${ticketType.name}, ${formatPrice(ticketType.price, ticketType.currency)}`}
    >
      <View style={styles.tierInfo}>
        <Text style={styles.tierName}>{ticketType.name}</Text>
        {ticketType.description && (
          <Text style={styles.tierDescription}>{ticketType.description}</Text>
        )}
        <Text style={styles.tierPrice}>
          {formatPrice(ticketType.price, ticketType.currency)}
        </Text>
        {sellable ? (
          <Text style={styles.tierAvailable}>
            {t('purchase.availableCount', { count: ticketType.available })}
          </Text>
        ) : (
          <Text style={styles.tierSoldOut}>{t('purchase.soldOut')}</Text>
        )}
      </View>

      <View style={styles.qtyControls}>
        <Pressable
          style={[styles.qtyBtn, qty === 0 && styles.qtyBtnDisabled]}
          onPress={() => onChange(Math.max(0, qty - 1))}
          disabled={qty === 0 || !sellable}
          accessibilityRole="button"
          accessibilityLabel={decLabel}
        >
          <Text style={styles.qtyBtnText}>−</Text>
        </Pressable>
        <Text style={styles.qtyValue} accessibilityLabel={`${ticketType.name}: ${qty}`}>
          {qty}
        </Text>
        <Pressable
          style={[styles.qtyBtn, (qty >= max || !sellable) && styles.qtyBtnDisabled]}
          onPress={() => onChange(Math.min(max, qty + 1))}
          disabled={qty >= max || !sellable}
          accessibilityRole="button"
          accessibilityLabel={incLabel}
        >
          <Text style={styles.qtyBtnText}>+</Text>
        </Pressable>
      </View>
    </View>
  );
}

export default function PurchaseScreen() {
  const { id: eventId } = useLocalSearchParams<{ id: string }>();
  const { t } = useTranslation();
  const { initPaymentSheet, presentPaymentSheet } = useStripe();

  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [paying, setPaying] = useState(false);

  const { data: eventData } = useQuery(EVENT_QUERY, {
    variables: { id: eventId },
    skip: !eventId,
  });

  const { data, loading, error } = useQuery<EventTicketTypesData>(
    EVENT_TICKET_TYPES_QUERY,
    {
      variables: { eventId },
      skip: !eventId,
    },
  );

  const [purchase] = useMutation<PurchaseResult>(PURCHASE_TICKETS_MUTATION);

  const ticketTypes = data?.eventTicketTypes ?? [];
  const eventTitle = (eventData as { event?: { title: string } } | undefined)?.event?.title ?? '';

  const { totalCents, totalQty, currency } = useMemo(() => {
    let cents = 0;
    let qty = 0;
    let cur = 'EUR';
    ticketTypes.forEach((tt: TicketType) => {
      const q = quantities[tt.id] ?? 0;
      cents += tt.price * q;
      qty += q;
      if (q > 0) cur = tt.currency;
    });
    return { totalCents: cents, totalQty: qty, currency: cur };
  }, [quantities, ticketTypes]);

  const onPurchase = async () => {
    if (totalQty === 0) return;
    setPaying(true);

    try {
      const items = Object.entries(quantities)
        .filter(([, q]) => q > 0)
        .map(([ticketTypeId, q]) => ({ ticketTypeId, quantity: q }));

      const { data: result } = await purchase({
        variables: { input: { eventId, items } },
      });

      const order = result?.purchaseTickets;
      if (!order) throw new Error('No order returned');

      // Free orders are auto-paid by the backend; skip the payment sheet.
      if (order.totalAmount === 0 || order.status === 'paid') {
        router.replace(`/purchase/${order.id}/confirmation`);
        return;
      }

      if (!order.clientSecret) {
        throw new Error('Stripe client_secret missing');
      }

      const { error: initError } = await initPaymentSheet({
        merchantDisplayName: 'ZENY',
        paymentIntentClientSecret: order.clientSecret,
        allowsDelayedPaymentMethods: false,
        returnURL: 'zeny://purchase-return',
      });

      if (initError) {
        Alert.alert(t('purchase.errorTitle'), initError.message);
        setPaying(false);
        return;
      }

      const { error: presentError } = await presentPaymentSheet();

      if (presentError) {
        if (presentError.code === 'Canceled') {
          // User cancelled: keep the user on this screen, order will expire.
          setPaying(false);
          return;
        }
        Alert.alert(t('purchase.errorTitle'), presentError.message);
        setPaying(false);
        return;
      }

      // Stripe accepted the payment; the webhook will flip the order to "paid"
      // server-side. We optimistically forward to the confirmation screen,
      // which polls myOrders until the status flips.
      router.replace(`/purchase/${order.id}/confirmation`);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      Alert.alert(t('purchase.errorTitle'), message);
      setPaying(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color="#6366f1" size="large" />
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.center}>
        <Text style={styles.error}>{t('purchase.loadError')}</Text>
      </View>
    );
  }

  if (ticketTypes.length === 0) {
    return (
      <View style={styles.center}>
        <Text style={styles.empty}>{t('purchase.noTicketsAvailable')}</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        {!!eventTitle && (
          <Text style={styles.title} accessibilityRole="header">
            {eventTitle}
          </Text>
        )}
        <Text style={styles.subtitle}>{t('purchase.selectTickets')}</Text>

        {ticketTypes.map((tt: TicketType) => (
          <QuantityRow
            key={tt.id}
            ticketType={tt}
            qty={quantities[tt.id] ?? 0}
            onChange={(next) => setQuantities((prev) => ({ ...prev, [tt.id]: next }))}
          />
        ))}
      </ScrollView>

      <View style={styles.footer}>
        <View style={styles.totalRow}>
          <Text style={styles.totalLabel}>
            {t('purchase.total', { count: totalQty })}
          </Text>
          <Text style={styles.totalAmount}>{formatPrice(totalCents, currency)}</Text>
        </View>
        <Pressable
          style={[styles.checkoutBtn, (totalQty === 0 || paying) && styles.checkoutBtnDisabled]}
          onPress={onPurchase}
          disabled={totalQty === 0 || paying}
          accessibilityRole="button"
          accessibilityLabel={t('purchase.checkout')}
          accessibilityState={{ disabled: totalQty === 0 || paying }}
        >
          {paying ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.checkoutBtnText}>{t('purchase.checkout')}</Text>
          )}
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 32 },
  content: { padding: 16, paddingBottom: 24 },
  title: { fontSize: 20, fontWeight: '800', color: '#111827', marginBottom: 4 },
  subtitle: { fontSize: 13, color: '#6b7280', marginBottom: 20 },
  error: { color: '#ef4444', fontSize: 15, textAlign: 'center' },
  empty: { color: '#9ca3af', fontSize: 15, textAlign: 'center' },
  tierRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#f9fafb',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  tierRowDisabled: { opacity: 0.55 },
  tierInfo: { flex: 1, marginRight: 12 },
  tierName: { fontSize: 16, fontWeight: '700', color: '#111827' },
  tierDescription: { fontSize: 13, color: '#6b7280', marginTop: 2 },
  tierPrice: { fontSize: 15, fontWeight: '700', color: '#6366f1', marginTop: 6 },
  tierAvailable: { fontSize: 12, color: '#10b981', marginTop: 2 },
  tierSoldOut: { fontSize: 12, color: '#ef4444', marginTop: 2, fontWeight: '700' },
  qtyControls: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  qtyBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#6366f1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyBtnDisabled: { backgroundColor: '#d1d5db' },
  qtyBtnText: { color: '#fff', fontSize: 20, fontWeight: '700', lineHeight: 22 },
  qtyValue: { fontSize: 18, fontWeight: '700', color: '#111827', minWidth: 24, textAlign: 'center' },
  footer: {
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
    padding: 16,
    paddingBottom: 32,
    backgroundColor: '#fff',
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: 12,
  },
  totalLabel: { fontSize: 14, color: '#6b7280' },
  totalAmount: { fontSize: 22, fontWeight: '800', color: '#111827' },
  checkoutBtn: {
    backgroundColor: '#6366f1',
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
  },
  checkoutBtnDisabled: { backgroundColor: '#a5b4fc' },
  checkoutBtnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});
