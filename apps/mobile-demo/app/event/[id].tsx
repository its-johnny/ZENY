import { ScrollView, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useQuery } from '@apollo/client/react';
import { EVENT_QUERY, EVENT_TICKET_TYPES_QUERY } from '@zeny/api-client';
import { Badge, GlassSurface, Text, TOKENS } from '@zeny/mobile-ui';
import { AppShell } from '@/components/app-shell';
import { A11yButton } from '@/components/a11y-button';
import { StateView } from '@/components/state-view';

interface EventDetailData {
  event?: {
    id: string;
    title: string;
    description?: string | null;
    category?: string | null;
    startDate: string;
    venue?: { name?: string | null; address?: string | null } | null;
  } | null;
}

interface TicketTypesData {
  eventTicketTypes?: { id: string; name: string; price: number; currency: string; available: number }[];
}

import { useSafeScrollPadding } from '@/lib/hooks/use-safe-scroll-padding';

export default function EventDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const safeScrollPadding = useSafeScrollPadding();
  const { data, loading } = useQuery<EventDetailData>(EVENT_QUERY, { variables: { id } });
  const { data: ticketData } = useQuery<TicketTypesData>(EVENT_TICKET_TYPES_QUERY, { variables: { eventId: id } });
  const event = data?.event;
  const ticketTypes = ticketData?.eventTicketTypes ?? [];
  const hasTickets = ticketTypes.some((ticket: { available: number }) => ticket.available > 0);

  if (loading && !event) return <AppShell><StateView title="Cargando evento" loading /></AppShell>;
  if (!event) return <AppShell><StateView title="Evento no encontrado" /></AppShell>;

  return (
    <AppShell>
      <ScrollView contentContainerStyle={[styles.content, safeScrollPadding]}>
        <GlassSurface style={styles.hero} accessible accessibilityLabel={`Evento ${event.title}`}>
          <Badge label={event.category ?? 'EVENTO'} type="neon" />
          <Text variant="xxl" weight="bold">{event.title}</Text>
          <Text variant="sm" color="textSecondary">{event.description}</Text>
          <View style={styles.meta}>
            <Text variant="sm" color="cyan">{new Date(event.startDate).toLocaleString('es-ES')}</Text>
            <Text variant="sm" color="textSecondary">{event.venue?.name} · {event.venue?.address}</Text>
          </View>
          <A11yButton
            label="Comprar tickets demo"
            onPress={() => router.push(`/purchase/${event.id}`)}
            disabled={!hasTickets}
          >
            {hasTickets ? 'Comprar tickets demo' : 'Sin tickets disponibles'}
          </A11yButton>
        </GlassSurface>

        <Text variant="lg" weight="bold">Tipos de entrada</Text>
        {ticketTypes.map((ticket: { id: string; name: string; price: number; currency: string; available: number }) => (
          <GlassSurface key={ticket.id} style={styles.ticketType}>
            <View style={{ flex: 1 }}>
              <Text variant="md" weight="bold">{ticket.name}</Text>
              <Text variant="xs" color="textSecondary">{ticket.available} disponibles</Text>
            </View>
            <Text variant="md" weight="bold" color="cyan">
              {(ticket.price / 100).toFixed(2)} {ticket.currency}
            </Text>
          </GlassSurface>
        ))}
      </ScrollView>
    </AppShell>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: TOKENS.spacing.lg,
    paddingBottom: TOKENS.spacing.xl,
  },
  hero: {
    padding: TOKENS.spacing.lg,
    gap: TOKENS.spacing.md,
  },
  meta: {
    gap: TOKENS.spacing.xs,
  },
  ticketType: {
    padding: TOKENS.spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: TOKENS.spacing.md,
  },
});
