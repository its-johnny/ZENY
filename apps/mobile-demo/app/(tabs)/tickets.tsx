import { FlatList, Pressable, RefreshControl, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { useQuery } from '@apollo/client/react';
import { MY_TICKETS_QUERY } from '@zeny/api-client';
import { Badge, TicketCard, TOKENS } from '@zeny/mobile-ui';
import { AppShell } from '@/components/app-shell';
import { ScreenHeader } from '@/components/screen-header';
import { FadeInView } from '@/components/fade-in-view';
import { StateView } from '@/components/state-view';

interface TicketNode {
  id: string;
  status: string;
  qrCodeHash?: string | null;
  ticketType?: { name?: string | null } | null;
  event?: { title?: string | null; startDate?: string | null } | null;
}

interface MyTicketsData {
  myTickets?: TicketNode[];
}

function normalizeTicketStatus(status: string): 'ACTIVE' | 'USED' | 'CANCELLED' {
  if (status === 'USED' || status === 'VALIDATED') return 'USED';
  if (status === 'CANCELLED' || status === 'REVOKED') return 'CANCELLED';
  return 'ACTIVE';
}

export default function TicketsScreen() {
  const { data, loading, error, refetch } = useQuery<MyTicketsData>(MY_TICKETS_QUERY, {
    variables: { limit: 50, offset: 0 },
    notifyOnNetworkStatusChange: true,
  });
  const tickets: TicketNode[] = data?.myTickets ?? [];

  if (loading && tickets.length === 0) {
    return <AppShell><StateView title="Cargando tickets" loading /></AppShell>;
  }

  if (error && tickets.length === 0) {
    return (
      <AppShell>
        <StateView
          title="No se pudieron cargar tus tickets"
          description="Comprueba la sesion y la API local."
          detail={error.message}
          actionLabel="Reintentar"
          onAction={() => void refetch()}
        />
      </AppShell>
    );
  }

  const activeCount = tickets.filter(
    (t) => normalizeTicketStatus(t.status) === 'ACTIVE',
  ).length;

  return (
    <AppShell>
      <ScreenHeader
        eyebrow="Tu cartera"
        title="Mis tickets"
        description={
          tickets.length > 0
            ? `${activeCount} activos · ${tickets.length} en total.`
            : 'Aun no tienes tickets. Compra una entrada demo.'
        }
        badge={
          tickets.length > 0 ? (
            <Badge label={`${tickets.length} TICKETS`} type="neon" />
          ) : undefined
        }
      />

      <FlatList
        data={tickets}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl
            refreshing={loading}
            onRefresh={() => void refetch()}
            tintColor={TOKENS.colors.cyan}
          />
        }
        ListEmptyComponent={
          <StateView
            title="Aun no tienes tickets"
            description="Compra una entrada demo desde Eventos."
          />
        }
        renderItem={({ item, index }) => (
          <FadeInView index={index}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Abrir ticket de ${item.event?.title ?? 'evento'}`}
              hitSlop={8}
              onPress={() => router.push(`/ticket/${item.id}`)}
            >
              <TicketCard
                title={item.event?.title ?? 'Evento'}
                date={
                  item.event?.startDate
                    ? new Date(item.event.startDate).toLocaleDateString('es-ES')
                    : 'Fecha pendiente'
                }
                holder={item.ticketType?.name ?? 'Entrada'}
                code={item.qrCodeHash ?? item.id}
                status={normalizeTicketStatus(item.status)}
                style={styles.ticket}
              />
            </Pressable>
          </FadeInView>
        )}
      />
    </AppShell>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: TOKENS.spacing.md,
    paddingTop: TOKENS.spacing.md,
    paddingBottom: TOKENS.spacing.xl,
  },
  ticket: {
    minHeight: 140,
  },
});
