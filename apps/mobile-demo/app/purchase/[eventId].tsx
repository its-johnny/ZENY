import { useMemo, useState } from 'react';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useApolloClient, useMutation, useQuery } from '@apollo/client/react';
import { EVENT_TICKET_TYPES_QUERY, MY_TICKETS_QUERY, PURCHASE_TICKETS_MUTATION } from '@zeny/api-client';
import { GlassSurface, Text, TOKENS } from '@zeny/mobile-ui';
import { AppShell } from '@/components/app-shell';
import { A11yButton } from '@/components/a11y-button';
import { StateView } from '@/components/state-view';
import { confirmMockCheckout } from '@/lib/checkout/mock-checkout';
import { runtimeConfig } from '@/lib/config/runtime';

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
    paymentId?: string | null;
  };
}

export default function PurchaseScreen() {
  const { eventId } = useLocalSearchParams<{ eventId: string }>();
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [paying, setPaying] = useState(false);
  const { data, loading } = useQuery<TicketTypesData>(EVENT_TICKET_TYPES_QUERY, { variables: { eventId } });
  const [purchaseTickets] = useMutation<PurchaseData>(PURCHASE_TICKETS_MUTATION);
  const client = useApolloClient();
  const ticketTypes: TicketType[] = data?.eventTicketTypes ?? [];

  const total = useMemo(() => {
    return ticketTypes.reduce((sum, ticket) => sum + ticket.price * (quantities[ticket.id] ?? 0), 0);
  }, [ticketTypes, quantities]);
  const totalQty = Object.values(quantities).reduce((sum, qty) => sum + qty, 0);
  const currency = ticketTypes[0]?.currency ?? 'EUR';

  const changeQty = (id: string, next: number) => {
    setQuantities((current) => ({ ...current, [id]: Math.max(0, Math.min(next, 10)) }));
  };

  const onPay = async () => {
    const items = Object.entries(quantities)
      .filter(([, quantity]) => quantity > 0)
      .map(([ticketTypeId, quantity]) => ({ ticketTypeId, quantity }));
    if (items.length === 0) return;

    setPaying(true);
    try {
      const result = await purchaseTickets({
        variables: { input: { eventId, items, paymentProvider: 'stripe' } },
      });
      const order = result.data?.purchaseTickets;
      if (!order?.id || !order?.paymentId) throw new Error('Order missing mock payment id');

      if (!runtimeConfig.mockCheckoutEnabled) {
        Alert.alert(
          'Mock checkout desactivado',
          'La orden se creo pero no se puede confirmar sin EXPO_PUBLIC_DEMO_MOCK_CHECKOUT=true. Activa el mock en .env y vuelve a intentar.',
        );
        return;
      }

      await confirmMockCheckout({
        webhookUrl: runtimeConfig.webhookUrl,
        orderId: order.id,
        paymentId: order.paymentId,
        amount: order.totalAmount,
        currency: order.currency,
      });

      await new Promise((resolve) => setTimeout(resolve, 900));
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
        <Text variant="sm" color="textSecondary">Se crea una orden real y se confirma con el webhook mock local.</Text>
        {!runtimeConfig.mockCheckoutEnabled ? (
          <GlassSurface style={styles.warning}>
            <Text variant="sm" color="textSecondary">
              EXPO_PUBLIC_DEMO_MOCK_CHECKOUT no esta activo. La compra demo no podra confirmarse.
            </Text>
          </GlassSurface>
        ) : null}

        {ticketTypes.map((ticket) => {
          const qty = quantities[ticket.id] ?? 0;
          return (
            <GlassSurface key={ticket.id} style={styles.row} accessible accessibilityLabel={`${ticket.name}, ${qty} seleccionadas`}>
              <View style={styles.rowText}>
                <Text variant="md" weight="bold">{ticket.name}</Text>
                <Text variant="xs" color="textSecondary">{(ticket.price / 100).toFixed(2)} {ticket.currency} · {ticket.available} disponibles</Text>
              </View>
              <View style={styles.stepper}>
                <A11yButton label={`Quitar ${ticket.name}`} onPress={() => changeQty(ticket.id, qty - 1)} variant="glass" style={styles.stepperButton}>-</A11yButton>
                <Text variant="lg" weight="bold" style={styles.qty}>{qty}</Text>
                <A11yButton label={`Anadir ${ticket.name}`} onPress={() => changeQty(ticket.id, qty + 1)} variant="glass" style={styles.stepperButton}>+</A11yButton>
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
  warning: { padding: TOKENS.spacing.md },
});
