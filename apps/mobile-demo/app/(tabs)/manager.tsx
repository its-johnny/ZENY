import { FlatList, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useQuery } from '@apollo/client/react';
import { MY_COMPANY_EVENTS_QUERY } from '@zeny/api-client';
import { Badge, EventCard, GlassSurface, ScannerStatus, Text, TOKENS } from '@zeny/mobile-ui';
import { AppShell } from '@/components/app-shell';
import { ScreenHeader } from '@/components/screen-header';
import { FadeInView } from '@/components/fade-in-view';
import { A11yButton } from '@/components/a11y-button';
import { StateView } from '@/components/state-view';
import { canUseManagerMode } from '@/lib/auth/roles';
import { useAuthStore } from '@/lib/auth/token-store';
import { useScanner } from '@/lib/scanner/store';
import { useTabScrollPadding } from '@/lib/hooks/use-safe-scroll-padding';

interface ManagerEvent {
  id: string;
  title: string;
  startDate: string;
  visibility: string;
  venue?: { name?: string | null } | null;
}

interface ManagerEventsData {
  myCompanyEvents?: {
    edges?: { node: ManagerEvent }[];
  };
}

export default function ManagerScreen() {
  const tabScrollPadding = useTabScrollPadding();
  const user = useAuthStore((state) => state.user);
  const scanner = useScanner();
  const { data, loading, refetch } = useQuery<ManagerEventsData>(MY_COMPANY_EVENTS_QUERY, {
    variables: { first: 30 },
    skip: !canUseManagerMode(user),
    notifyOnNetworkStatusChange: true,
  });
  const events: ManagerEvent[] = data?.myCompanyEvents?.edges?.map((edge: { node: ManagerEvent }) => edge.node) ?? [];

  if (!canUseManagerMode(user)) {
    return (
      <AppShell>
        <StateView
          title="Modo manager bloqueado"
          description="Inicia sesion con un manager o company admin demo."
        />
      </AppShell>
    );
  }

  return (
    <AppShell>
      <ScreenHeader
        eyebrow="Workspace"
        title="Manager"
        description="Gestiona eventos y activa el scanner para validar entradas."
        badge={
          <Badge
            label={scanner.connectivity === 'offline' ? 'OFFLINE' : 'ONLINE'}
            type={scanner.connectivity === 'offline' ? 'warning' : 'success'}
          />
        }
        trailing={
          <A11yButton
            label="Activar scanner"
            onPress={() => router.push('/scanner/activate')}
            variant="glass"
          >
            Activar
          </A11yButton>
        }
      />

      <FadeInView index={1}>
        <GlassSurface style={styles.status}>
          <ScannerStatus
            isOnline={scanner.connectivity !== 'offline'}
            pendingSyncCount={scanner.pendingCount}
            lastSyncTime={scanner.meta?.activatedAt}
          />
          <A11yButton
            label="Abrir scanner"
            onPress={() =>
              router.push(scanner.meta ? '/scanner/scan' : '/scanner/activate')
            }
          >
            {scanner.meta ? 'Abrir scanner' : 'Activar con token'}
          </A11yButton>
        </GlassSurface>
      </FadeInView>

      <FadeInView index={2}>
        <View style={styles.sectionTitle}>
          <View style={styles.sectionDot} />
          <Text variant="md" weight="bold">
            Eventos de tu empresa
          </Text>
        </View>
      </FadeInView>

      {loading && events.length === 0 ? (
        <StateView title="Cargando eventos manager" loading />
      ) : (
        <FlatList
          data={events}
          keyExtractor={(item) => item.id}
          contentContainerStyle={[styles.list, tabScrollPadding]}
          onRefresh={() => void refetch()}
          refreshing={loading}
          ListEmptyComponent={
            <StateView
              title="Sin eventos asignados"
              description="Usa las cuentas manager de la chuleta demo."
            />
          }
          renderItem={({ item, index }) => (
            <FadeInView index={index + 3}>
              <EventCard
                title={`${item.title} (${item.visibility})`}
                date={new Date(item.startDate).toLocaleDateString('es-ES')}
                venue={item.venue?.name ?? 'Venue'}
                onPress={() => router.push(`/event/${item.id}`)}
              />
            </FadeInView>
          )}
        />
      )}
    </AppShell>
  );
}

const styles = StyleSheet.create({
  status: {
    padding: TOKENS.spacing.md,
    gap: TOKENS.spacing.md,
    marginBottom: TOKENS.spacing.lg,
  },
  sectionTitle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: TOKENS.spacing.sm,
    marginBottom: TOKENS.spacing.sm,
  },
  sectionDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: TOKENS.colors.magenta,
  },
  list: {
    gap: TOKENS.spacing.md,
  },
});
