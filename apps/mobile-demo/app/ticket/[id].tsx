import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useQuery } from '@apollo/client/react';
import QRCode from 'react-native-qrcode-svg';
import { TICKET_QUERY } from '@zeny/api-client';
import { Badge, GlassSurface, Text, TOKENS } from '@zeny/mobile-ui';
import { AppShell } from '@/components/app-shell';
import { StateView } from '@/components/state-view';

interface TicketDetailData {
  ticket?: {
    id: string;
    status: string;
    currentQrPayload?: { payload: string; expiresAt: string } | null;
    ticketType: { name: string };
    event: {
      title: string;
      startDate: string;
      venue: { name: string };
    };
  } | null;
}

export default function TicketDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, loading, refetch } = useQuery<TicketDetailData>(TICKET_QUERY, { variables: { id } });
  const ticket = data?.ticket;
  const [now, setNow] = useState(Date.now());
  const expiresAt = ticket?.currentQrPayload?.expiresAt;

  useEffect(() => {
    const timer = setInterval(() => {
      const next = Date.now();
      setNow(next);
      if (expiresAt && new Date(expiresAt).getTime() <= next) void refetch();
    }, 1000);
    return () => clearInterval(timer);
  }, [expiresAt, refetch]);

  const secondsLeft = useMemo(() => {
    if (!expiresAt) return 0;
    return Math.max(0, Math.ceil((new Date(expiresAt).getTime() - now) / 1000));
  }, [expiresAt, now]);

  if (loading && !ticket) return <AppShell><StateView title="Cargando ticket" loading /></AppShell>;
  if (!ticket) return <AppShell><StateView title="Ticket no encontrado" /></AppShell>;

  const active = ticket.status === 'ACTIVE' || ticket.status === 'VALID';

  return (
    <AppShell>
      <ScrollView contentContainerStyle={styles.content}>
        <GlassSurface style={styles.pass} accessible accessibilityLabel={`Ticket para ${ticket.event.title}`}>
          <View style={styles.header}>
            <View style={styles.headerText}>
              <Text variant="xl" weight="bold" numberOfLines={2}>{ticket.event.title}</Text>
              <Text variant="xs" color="cyan" weight="semibold">CRYPTOGRAPHIC DIGITAL PASS</Text>
            </View>
            <Badge label={active ? 'VALIDO' : ticket.status} type={active ? 'success' : 'warning'} />
          </View>

          <View style={styles.detail}>
            <Text variant="xs" color="textMuted">ENTRADA</Text>
            <Text variant="sm" weight="bold">{ticket.ticketType.name}</Text>
          </View>
          <View style={styles.detail}>
            <Text variant="xs" color="textMuted">FECHA</Text>
            <Text variant="sm" color="textSecondary">{new Date(ticket.event.startDate).toLocaleString('es-ES')}</Text>
          </View>
          <View style={styles.detail}>
            <Text variant="xs" color="textMuted">VENUE</Text>
            <Text variant="sm" color="textSecondary">{ticket.event.venue.name}</Text>
          </View>

          <View style={styles.qrSection} accessible accessibilityLabel="Codigo QR dinamico del ticket">
            {ticket.currentQrPayload?.payload ? (
              <>
                <View style={styles.qrBox}>
                  <QRCode value={ticket.currentQrPayload.payload} size={210} backgroundColor="#FFFFFF" color="#000000" />
                </View>
                <Text variant="sm" color="cyan" weight="bold">Ensena este QR en la puerta</Text>
                <View style={styles.countdown}>
                  <ActivityIndicator color={TOKENS.colors.cyan} />
                  <Text variant="xs" color="textSecondary">Rota en {secondsLeft}s</Text>
                </View>
              </>
            ) : (
              <StateView title="QR no disponible" description="Refresca el ticket cuando tengas conexion." actionLabel="Refrescar" onAction={() => void refetch()} />
            )}
          </View>
        </GlassSurface>
      </ScrollView>
    </AppShell>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: TOKENS.spacing.xl },
  pass: { padding: TOKENS.spacing.lg, gap: TOKENS.spacing.md, overflow: 'hidden' },
  header: { flexDirection: 'row', alignItems: 'flex-start', gap: TOKENS.spacing.md },
  headerText: { flex: 1, gap: TOKENS.spacing.xs },
  detail: { gap: TOKENS.spacing.xs },
  qrSection: { alignItems: 'center', gap: TOKENS.spacing.md, marginTop: TOKENS.spacing.md },
  qrBox: { backgroundColor: '#FFFFFF', padding: TOKENS.spacing.md, borderRadius: TOKENS.radii.md },
  countdown: { flexDirection: 'row', alignItems: 'center', gap: TOKENS.spacing.sm },
});
