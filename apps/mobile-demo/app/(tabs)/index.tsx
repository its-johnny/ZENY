import { FlatList, RefreshControl, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { useQuery } from '@apollo/client/react';
import { EVENTS_QUERY } from '@zeny/api-client';
import { Badge, EventCard, Text, TOKENS } from '@zeny/mobile-ui';
import { AppShell } from '@/components/app-shell';
import { ScreenHeader } from '@/components/screen-header';
import { FadeInView } from '@/components/fade-in-view';
import { StateView } from '@/components/state-view';
import { useNetworkStatus } from '@/lib/hooks/use-network-status';

interface EventNode {
  id: string;
  title: string;
  startDate: string;
  venue?: { name?: string | null } | null;
}

interface EventsData {
  events?: {
    edges?: { node: EventNode }[];
  };
}

export default function EventsScreen() {
  const isOnline = useNetworkStatus();
  const { data, loading, error, refetch } = useQuery<EventsData>(EVENTS_QUERY, {
    variables: { first: 20 },
    notifyOnNetworkStatusChange: true,
  });
  const events: EventNode[] = data?.events?.edges?.map((edge: { node: EventNode }) => edge.node) ?? [];

  if (loading && events.length === 0) {
    return <AppShell><StateView title="Cargando eventos" loading /></AppShell>;
  }

  if (error && events.length === 0) {
    return (
      <AppShell>
        <StateView
          title="No conecta con la API"
          description="Revisa localhost, 10.0.2.2 o la IP LAN."
          detail={error.message}
          actionLabel="Reintentar"
          onAction={() => void refetch()}
        />
      </AppShell>
    );
  }

  return (
    <AppShell>
      <ScreenHeader
        eyebrow="Descubre"
        title="Eventos"
        description={
          events.length > 0
            ? `${events.length} experiencias listas para descubrir.`
            : 'Ejecuta las seeds demo para ver eventos.'
        }
        badge={
          <Badge
            label={isOnline ? 'EN VIVO' : 'CACHE LOCAL'}
            type={isOnline ? 'neon' : 'warning'}
          />
        }
      />

      {!isOnline && (
        <Text variant="sm" color="warning">
          Sin red: mostrando cache si Apollo la tiene disponible.
        </Text>
      )}

      <FlatList
        data={events}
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
            title="No hay eventos"
            description="Ejecuta las seeds demo y reintenta."
          />
        }
        renderItem={({ item, index }) => (
          <FadeInView index={index}>
            <EventCard
              title={item.title}
              date={new Date(item.startDate).toLocaleDateString('es-ES')}
              venue={item.venue?.name ?? 'Venue por confirmar'}
              onPress={() => router.push(`/event/${item.id}`)}
            />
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
});
