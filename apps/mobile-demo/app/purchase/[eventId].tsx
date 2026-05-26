import { useMemo, useState } from 'react';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useApolloClient, useMutation, useQuery } from '@apollo/client/react';
import { useTranslation } from 'react-i18next';
import {
  CONFIRM_DEMO_ORDER_MUTATION,
  EVENT_TICKET_TYPES_QUERY,
  MY_TICKETS_QUERY,
  PURCHASE_TICKETS_MUTATION,
} from '@zeny/api-client';
import { GlassSurface, Text, TOKENS } from '@zeny/mobile-ui';
import { AppShell } from '@/components/app-shell';
import { A11yButton } from '@/components/a11y-button';
import { StateView } from '@/components/state-view';
import { useDemoCheckoutCapability } from '@/lib/hooks/use-api-health';
import { useSafeScrollPadding } from '@/lib/hooks/use-safe-scroll-padding';

interface TicketType {
  id: string;
  name: string;
  price: number;
  currency: string;
  available: number;
}

interface TicketTypesData {
  eventTicketTypes?: TicketType[];
}

interface PurchaseData {
  purchaseTickets?: {
    id: string;
    totalAmount: number;
    currency: string;
    status: string;
    clientSecret?: string | null;
  };
}

interface ConfirmDemoOrderData {
  confirmDemoOrder?: {
    id: string;
    status: string;
  };
}

function isDemoCheckoutDisabledError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  const message = error.message.toLowerCase();
  if (message.includes('demo checkout is disabled') || message.includes('demo_disabled')) {
    return true;
  }
  if (
    'graphQLErrors' in error &&
    Array.isArray((error as { graphQLErrors: { message?: string }[] }).graphQLErrors)
  ) {
    return (error as { graphQLErrors: { message?: string }[] }).graphQLErrors.some((entry) => {
      const graphQlMessage = (entry.message ?? '').toLowerCase();
      return (
        graphQlMessage.includes('demo checkout is disabled') ||
        graphQlMessage.includes('demo_disabled')
      );
    });
  }
  return false;
}

export default function PurchaseScreen() {
  const { eventId } = useLocalSearchParams<{ eventId: string }>();
  const { t } = useTranslation();
  const { demoCheckout } = useDemoCheckoutCapability();
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [paying, setPaying] = useState(false);
  const { data, loading } = useQuery<TicketTypesData>(EVENT_TICKET_TYPES_QUERY, { variables: { eventId } });
  const [purchaseTickets] = useMutation<PurchaseData>(PURCHASE_TICKETS_MUTATION);
  const [confirmDemoOrder] = useMutation<ConfirmDemoOrderData>(CONFIRM_DEMO_ORDER_MUTATION);
  const client = useApolloClient();
  const ticketTypes: TicketType[] = data?.eventTicketTypes ?? [];
  const safeScrollPadding = useSafeScrollPadding();

  const total = useMemo(() => {
    return ticketTypes.reduce((sum, ticket) => sum + ticket.price * (quantities[ticket.id] ?? 0), 0);
  }, [ticketTypes, quantities]);
  const totalQty = Object.values(quantities).reduce((sum, qty) => sum + qty, 0);
  const currency = ticketTypes[0]?.currency ?? 'EUR';
  const confirmLabel = demoCheckout ? t('purchase.confirm') : t('purchase.continuePayment');

  const changeQty = (id: string, next: number, available: number) => {
    const max = Math.min(10, Math.max(0, available));
    setQuantities((current) => ({ ...current, [id]: Math.max(0, Math.min(next, max)) }));
  };

  const onPay = async () => {
    const items = Object.entries(quantities)
      .filter(([, quantity]) => quantity > 0)
      .map(([ticketTypeId, quantity]) => ({ ticketTypeId, quantity }));
    if (items.length === 0) return;

    setPaying(true);
    try {
      const result = await purchaseTickets({
        variables: { input: { eventId, items } },
      });
      const order = result.data?.purchaseTickets;
      if (!order?.id) throw new Error(t('purchase.noOrder'));

      if (order.totalAmount === 0 || order.status.toLowerCase() === 'paid') {
        await client.refetchQueries({ include: [MY_TICKETS_QUERY] });
        router.replace('/(tabs)/tickets');
        return;
      }

      if (order.clientSecret) {
        throw new Error(t('purchase.stripeNotSupported'));
      }

      try {
        const confirmation = await confirmDemoOrder({ variables: { orderId: order.id } });
        if (confirmation.data?.confirmDemoOrder?.status?.toLowerCase() !== 'paid') {
          throw new Error(t('purchase.confirmFailed'));
        }
      } catch (error) {
        if (isDemoCheckoutDisabledError(error)) {
          throw new Error(t('purchase.demoDisabled'));
        }
        throw error;
      }

      await client.refetchQueries({ include: [MY_TICKETS_QUERY] });
      router.replace('/(tabs)/tickets');
    } catch (error) {
      const message = error instanceof Error ? error.message : t('common.error');
      Alert.alert(t('purchase.failedTitle'), message);
    } finally {
      setPaying(false);
    }
  };

  if (loading) {
    return (
      <AppShell>
        <StateView title={t('purchase.loadingTickets')} loading />
      </AppShell>
    );
  }

  return (
    <AppShell>
      <ScrollView contentContainerStyle={[styles.content, safeScrollPadding]}>
        <Text variant="xxl" weight="bold" accessibilityRole="header">
          {t('purchase.title')}
        </Text>
        <Text variant="sm" color="textSecondary">
          {t('purchase.subtitle')}
        </Text>

        {ticketTypes.map((ticket) => {
          const qty = quantities[ticket.id] ?? 0;
          return (
            <GlassSurface
              key={ticket.id}
              style={styles.row}
              accessible
              accessibilityLabel={`${ticket.name}, ${qty}`}
            >
              <View style={styles.rowText}>
                <Text variant="md" weight="bold">
                  {ticket.name}
                </Text>
                <Text variant="xs" color="textSecondary">
                  {t('purchase.available', {
                    price: (ticket.price / 100).toFixed(2),
                    currency: ticket.currency,
                    count: ticket.available,
                  })}
                </Text>
              </View>
              <View style={styles.stepper}>
                <A11yButton
                  label={t('purchase.remove', { name: ticket.name })}
                  onPress={() => changeQty(ticket.id, qty - 1, ticket.available)}
                  variant="glass"
                  style={styles.stepperButton}
                >
                  -
                </A11yButton>
                <Text variant="lg" weight="bold" style={styles.qty}>
                  {qty}
                </Text>
                <A11yButton
                  label={t('purchase.add', { name: ticket.name })}
                  onPress={() => changeQty(ticket.id, qty + 1, ticket.available)}
                  variant="glass"
                  style={styles.stepperButton}
                >
                  +
                </A11yButton>
              </View>
            </GlassSurface>
          );
        })}

        <GlassSurface style={styles.summary}>
          <Text variant="md" color="textSecondary">
            {t('purchase.total')}
          </Text>
          <Text variant="xxl" weight="bold" color="cyan">
            {(total / 100).toFixed(2)} {currency}
          </Text>
          <A11yButton
            label={t('purchase.confirmA11y')}
            onPress={onPay}
            disabled={paying || totalQty === 0}
          >
            {paying ? t('purchase.confirming') : confirmLabel}
          </A11yButton>
        </GlassSurface>
      </ScrollView>
    </AppShell>
  );
}

const styles = StyleSheet.create({
  content: { gap: TOKENS.spacing.md, paddingBottom: TOKENS.spacing.xl },
  row: { padding: TOKENS.spacing.md, gap: TOKENS.spacing.md },
  rowText: { gap: TOKENS.spacing.xs },
  stepper: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: TOKENS.spacing.md },
  stepperButton: { width: 56 },
  qty: { minWidth: 40, textAlign: 'center' },
  summary: { padding: TOKENS.spacing.lg, gap: TOKENS.spacing.md },
});
