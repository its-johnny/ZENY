import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useQuery } from '@apollo/client/react';
import { useTranslation } from 'react-i18next';
import QRCode from 'react-native-qrcode-svg';
import { TICKET_QUERY } from '@zeny/api-client';
import { Badge, GlassSurface, Text, TOKENS } from '@zeny/mobile-ui';
import { AppShell } from '@/components/app-shell';
import { StateView } from '@/components/state-view';
import { useSecureScreen } from '@/lib/security/use-secure-screen';
import { useSafeScrollPadding } from '@/lib/hooks/use-safe-scroll-padding';

interface TicketDetailData {
  ticket?: {
    id: string;
    status: string;
    currentQrPayload?: { payload: string; expiresAt: string } | null;
    ticketType: { name: string };
    event: {
      title: string;
      startDate: string;
      venue?: { name?: string | null } | null;
    };
  } | null;
}

function resolveRouteId(id: string | string[] | undefined): string | undefined {
  if (Array.isArray(id)) return id[0];
  return id;
}

function isTicketActive(status: string): boolean {
  const normalized = status.toUpperCase();
  return normalized === 'ACTIVE' || normalized === 'VALID' || normalized === 'PENDING';
}

export default function TicketDetailScreen() {
  const params = useLocalSearchParams<{ id: string }>();
  const ticketId = resolveRouteId(params.id);
  const { t, i18n } = useTranslation();
  useSecureScreen('zeny-ticket-qr');
  const { data, loading, error, refetch } = useQuery<TicketDetailData>(TICKET_QUERY, {
    variables: { id: ticketId },
    skip: !ticketId,
    fetchPolicy: 'cache-and-network',
  });
  const ticket = data?.ticket;
  const safeScrollPadding = useSafeScrollPadding();
  const [now, setNow] = useState(Date.now());
  const expiresAt = ticket?.currentQrPayload?.expiresAt;
  const ticketActive = ticket ? isTicketActive(ticket.status) : false;

  useEffect(() => {
    // #region agent log
    fetch('http://127.0.0.1:7510/ingest/d8ceb3f0-9bfc-4842-bf7a-b285a4ecba20',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'474749'},body:JSON.stringify({sessionId:'474749',hypothesisId:'H1',location:'ticket/[id].tsx',message:'ticket detail query state',data:{ticketIdPrefix:ticketId?.slice(0,24),loading,hasTicket:Boolean(ticket),errorMessage:error?.message??null,graphQLErrorCount:error?.graphQLErrors?.length??0},timestamp:Date.now(),runId:'ticket-detail'})}).catch(()=>{});
    // #endregion
  }, [ticketId, loading, ticket, error]);

  useEffect(() => {
    if (!ticketActive) return;
    const poll = setInterval(() => void refetch(), 3000);
    return () => clearInterval(poll);
  }, [ticketActive, refetch]);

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

  if (!ticketId) {
    return <AppShell><StateView title={t('ticket.notFound')} description={t('ticket.invalidLink')} /></AppShell>;
  }

  if (loading && !ticket) return <AppShell><StateView title={t('ticket.loading')} loading /></AppShell>;

  if (error && !ticket) {
    return (
      <AppShell>
        <StateView
          title={t('ticket.notFound')}
          description={t('ticket.loadErrorDescription')}
          detail={error.message}
          actionLabel={t('ticket.refresh')}
          onAction={() => void refetch()}
        />
      </AppShell>
    );
  }

  if (!ticket) return <AppShell><StateView title={t('ticket.notFound')} /></AppShell>;

  const active = isTicketActive(ticket.status);
  const locale = i18n.language === 'en' ? 'en-US' : 'es-ES';
  const statusLabel = active
    ? t('ticket.status.valid')
    : t(`ticket.status.${ticket.status.toLowerCase()}`, { defaultValue: ticket.status.toUpperCase() });

  return (
    <AppShell>
      <ScrollView contentContainerStyle={[styles.content, safeScrollPadding]}>
        <GlassSurface style={styles.pass} accessible accessibilityLabel={t('ticket.passA11y', { title: ticket.event.title })}>
          <View style={styles.header}>
            <View style={styles.headerText}>
              <Text variant="xl" weight="bold" numberOfLines={2}>{ticket.event.title}</Text>
              <Text variant="xs" color="cyan" weight="semibold">{t('ticket.passType')}</Text>
            </View>
            <Badge label={statusLabel} type={active ? 'success' : 'warning'} />
          </View>

          <View style={styles.detail}>
            <Text variant="xs" color="textMuted">{t('ticket.typeLabel')}</Text>
            <Text variant="sm" weight="bold">{ticket.ticketType.name}</Text>
          </View>
          <View style={styles.detail}>
            <Text variant="xs" color="textMuted">{t('ticket.dateLabel')}</Text>
            <Text variant="sm" color="textSecondary">{new Date(ticket.event.startDate).toLocaleString(locale)}</Text>
          </View>
          <View style={styles.detail}>
            <Text variant="xs" color="textMuted">{t('ticket.venueLabel')}</Text>
            <Text variant="sm" color="textSecondary">{ticket.event.venue?.name ?? t('ticket.venuePending')}</Text>
          </View>

          <View style={styles.qrSection} accessible accessibilityLabel={t('ticket.qrA11y')}>
            {ticket.currentQrPayload?.payload ? (
              <>
                <View style={styles.qrBox}>
                  <QRCode value={ticket.currentQrPayload.payload} size={210} backgroundColor="#FFFFFF" color="#000000" />
                </View>
                <Text variant="sm" color="cyan" weight="bold">{t('ticket.showAtDoor')}</Text>
                <View style={styles.countdown}>
                  <ActivityIndicator color={TOKENS.colors.cyan} />
                  <Text variant="xs" color="textSecondary">{t('ticket.rotatesIn', { seconds: secondsLeft })}</Text>
                </View>
              </>
            ) : (
              <StateView
                title={t('ticket.qrUnavailable')}
                description={t('ticket.refreshWhenOnline')}
                actionLabel={t('ticket.refresh')}
                onAction={() => void refetch()}
              />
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
