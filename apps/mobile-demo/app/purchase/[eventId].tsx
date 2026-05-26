import { useMemo, useState } from 'react';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useApolloClient, useMutation, useQuery } from '@apollo/client/react';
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
  };
}

interface ConfirmDemoOrderData {
  confirmDemoOrder?: {
    id: string;
    status: string;
  };
}

export default function PurchaseScreen() {
  const { eventId } = useLocalSearchParams<{ eventId: string }>();
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [paying, setPaying] = useState(false);
  const { data, loading } = useQuery<TicketTypesData>(EVENT_TICKET_TYPES_QUERY, { variables: { eventId } });
  const [purchaseTickets] = useMutation<PurchaseData>(PURCHASE_TICKETS_MUTATION);
  const [confirmDemoOrder] = useMutation<ConfirmDemoOrderData>(CONFIRM_DEMO_ORDER_MUTATION);
  const client = useApolloClient();
  const ticketTypes: TicketType[] = data?.eventTicketTypes ?? [];

  const total = useMemo(() => {
    return ticketTypes.reduce((sum, ticket) => sum + ticket.price * (quantities[ticket.id] ?? 0), 0);
  }, [ticketTypes, quantities]);
  const totalQty = Object.values(quantities).reduce((sum, qty) => sum + qty, 0);
  const currency = ticketTypes[0]?.currency ?? 'EUR';

  const changeQty = (id: string, next: number, available: number) => {
    // Clamp to the available stock (and a 10-per-order cap) so the buyer can't
    // request more tickets than exist and hit a backend rejection at checkout.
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
        variables: { input: { eventId, items, paymentProvider: 'demo' } },
      });
      const order = result.data?.purchaseTickets;
      if (!order?.id) throw new Error('No se pudo crear la orden');

      // DEMO mode: confirm the order on the server without Stripe. This marks
      // it paid and activates the tickets in a single authenticated mutation.
      if (order.status !== 'paid') {
        const confirmation = await confirmDemoOrder({ variables: { orderId: order.id } });
        if (confirmation.data?.confirmDemoOrder?.status !== 'paid') {
          throw new Error('No se pudo confirmar la compra demo');
        }
      }

      await client.refetchQueries({ include: [MY_TICKETS_QUERY] });
      router.replace('/(tabs)/tickets');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Error desconocido';
      Alert.alert('Compra demo fallida', message);
    } finally {
      setPaying(false);
    }
  };

  if (loading) return <AppShell><StateView title="Cargando entradas" loading /></AppShell>;

  return (
    <AppShell>
      <ScrollView contentContainerStyle={styles.content}>
        <Text variant="xxl" weight="bold" accessibilityRole="header">Compra demo</Text>
        <Text variant="sm" color="textSecondary">Se crea una orden real y se confirma en modo demo (sin Stripe).</Text>

        {ticketTypes.map((ticket) => {
          const qty = quantities[ticket.id] ?? 0;
          return (
            <GlassSurface key={ticket.id} style={styles.row} accessible accessibilityLabel={`${ticket.name}, ${qty} seleccionadas`}>
              <View style={styles.rowText}>
                <Text variant="md" weight="bold">{ticket.name}</Text>
                <Text variant="xs" color="textSecondary">{(ticket.price / 100).toFixed(2)} {ticket.currency} · {ticket.available} disponibles</Text>
              </View>
              <View style={styles.stepper}>
                <A11yButton label={`Quitar ${ticket.name}`} onPress={() => changeQty(ticket.id, qty - 1, ticket.available)} variant="glass" style={styles.stepperButton}>-</A11yButton>
                <Text variant="lg" weight="bold" style={styles.qty}>{qty}</Text>
                <A11yButton label={`Anadir ${ticket.name}`} onPress={() => changeQty(ticket.id, qty + 1, ticket.available)} variant="glass" style={styles.stepperButton}>+</A11yButton>
              </View>
            </GlassSurface>
          );
        })}

        <GlassSurface style={styles.summary}>
          <Text variant="md" color="textSecondary">Total</Text>
          <Text variant="xxl" weight="bold" color="cyan">{(total / 100).toFixed(2)} {currency}</Text>
          <A11yButton label="Confirmar compra demo" onPress={onPay} disabled={paying || totalQty === 0}>
            {paying ? 'Confirmando...' : 'Confirmar compra demo'}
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
