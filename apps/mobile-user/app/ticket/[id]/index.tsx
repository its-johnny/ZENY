import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@apollo/client/react';
import QRCode from 'react-native-qrcode-svg';
import { TICKET_QUERY } from '@zeny/api-client';
import { Screen, Text, GlassSurface, Badge, TOKENS } from '@zeny/mobile-ui';
import { useSecureScreen } from '@/lib/security/use-secure-screen';

interface TicketData {
  ticket: {
    id: string;
    status: string;
    currentQrPayload?: {
      payload: string;
      expiresAt: string;
    } | null;
    ticketType: { name: string };
    event: {
      title: string;
      startDate: string;
      venue: { name: string; address: string };
    };
  } | null;
}

export default function TicketDetailScreen() {
  const { t, i18n } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  useSecureScreen('zeny-user-ticket-qr');
  const { data, loading, refetch } = useQuery<TicketData>(TICKET_QUERY, { variables: { id } });
  const ticket = data?.ticket;
  const expiresAt = ticket?.currentQrPayload?.expiresAt;
  const [now, setNow] = useState(() => Date.now());

  const secondsLeft = useMemo(() => {
    if (!expiresAt) return 0;
    return Math.max(0, Math.ceil((new Date(expiresAt).getTime() - now) / 1000));
  }, [expiresAt, now]);

  useEffect(() => {
    const interval = setInterval(() => {
      const nextNow = Date.now();
      setNow(nextNow);

      if (expiresAt && new Date(expiresAt).getTime() <= nextNow) {
        void refetch();
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [expiresAt, refetch]);

  if (loading && !ticket) {
    return (
      <Screen style={styles.centerScreen}>
        <ActivityIndicator size="large" color={TOKENS.colors.violet} />
      </Screen>
    );
  }

  if (!ticket) {
    return (
      <Screen style={styles.centerScreen}>
        <Text variant="md" color="textMuted">{t('tickets.notFound')}</Text>
      </Screen>
    );
  }

  const locale = i18n.language === 'en' ? 'en-US' : 'es-ES';
  const eventDate = new Date(ticket.event.startDate).toLocaleDateString(locale, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const normalizedStatus =
    ticket.status === 'VALID' || ticket.status === 'ACTIVE'
      ? 'ACTIVE'
      : ticket.status === 'USED'
      ? 'USED'
      : 'CANCELLED';

  const statusLabel =
    normalizedStatus === 'ACTIVE'
      ? t('tickets.statusValid')
      : normalizedStatus === 'USED'
      ? t('tickets.statusUsed')
      : t('tickets.statusCancelled');

  const statusTypeMap: Record<string, 'success' | 'info' | 'error'> = {
    ACTIVE: 'success',
    USED: 'info',
    CANCELLED: 'error',
  };

  return (
    <Screen style={styles.screen}>
      <GlassSurface style={styles.passContainer}>
        {/* Pass Top Neon Gradient Border */}
        <View style={styles.topRefraction} />

        <View style={styles.headerRow}>
          <View style={{ flex: 1, paddingRight: TOKENS.spacing.sm }}>
            <Text variant="xl" weight="bold" color="white" numberOfLines={2}>
              {ticket.event.title}
            </Text>
            <Text variant="xs" color="cyan" weight="semibold" style={{ marginTop: 4 }}>
              {t('tickets.passType')}
            </Text>
          </View>
          <Badge label={statusLabel} type={statusTypeMap[normalizedStatus]} />
        </View>

        {/* Cutting line separator */}
        <View style={styles.dottedSeparator} />

        {/* Pass Details */}
        <View style={styles.detailsGrid}>
          <View style={styles.detailRow}>
            <Text variant="xs" color="textMuted">{t('tickets.type')}</Text>
            <Text variant="sm" weight="semibold" color="white" style={styles.detailVal}>
              {ticket.ticketType.name}
            </Text>
          </View>

          <View style={styles.detailRow}>
            <Text variant="xs" color="textMuted">{t('tickets.dateTime')}</Text>
            <Text variant="sm" weight="semibold" color="white" style={styles.detailVal}>
              {eventDate}
            </Text>
          </View>

          <View style={styles.detailRow}>
            <Text variant="xs" color="textMuted">{t('tickets.venue')}</Text>
            <Text variant="sm" weight="semibold" color="white" style={styles.detailVal}>
              {ticket.event.venue.name}
            </Text>
          </View>

          <View style={styles.detailRow}>
            <Text variant="xs" color="textMuted">{t('tickets.address')}</Text>
            <Text variant="sm" color="textSecondary" style={styles.detailVal}>
              {ticket.event.venue.address}
            </Text>
          </View>
        </View>

        {/* Rotating QR / TOTP Visual Overlay */}
        <View style={styles.qrSection}>
          {ticket.currentQrPayload?.payload ? (
            <View style={styles.qrBackgroundWrapper} accessible accessibilityLabel={t('tickets.qrLabel')}>
              <View style={styles.qrWhiteBox}>
                <QRCode
                  value={ticket.currentQrPayload.payload}
                  size={200}
                  backgroundColor="#FFFFFF"
                  color="#000000"
                />
              </View>
              
              <Text variant="sm" color="cyan" weight="bold" style={styles.qrTitle}>
                {t('tickets.showQrAtEntry')}
              </Text>
              
              <View style={styles.countdownContainer}>
                <View style={styles.spinnerWrapper}>
                  <ActivityIndicator size="small" color={TOKENS.colors.cyan} style={styles.rotatingSpinner} />
                </View>
                <Text variant="xs" color="magenta" weight="semibold" style={styles.countdownText}>
                  {t('tickets.qrRotating')} · {secondsLeft}s
                </Text>
              </View>
            </View>
          ) : (
            <View style={styles.qrPlaceholder}>
              <Text variant="title" color="textMuted" style={{ fontSize: 48 }}>QR</Text>
              <Text variant="sm" color="textMuted">{t('tickets.qrWillAppear')}</Text>
            </View>
          )}
        </View>
      </GlassSurface>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: {
    paddingTop: TOKENS.spacing.lg,
    paddingHorizontal: TOKENS.spacing.md,
  },
  centerScreen: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  passContainer: {
    padding: TOKENS.spacing.lg,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: TOKENS.radii.xl,
    overflow: 'hidden',
  },
  topRefraction: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 4,
    backgroundColor: TOKENS.colors.cyan,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginTop: TOKENS.spacing.xs,
  },
  dottedSeparator: {
    height: 1,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    borderStyle: 'dashed',
    marginVertical: TOKENS.spacing.lg,
  },
  detailsGrid: {
    gap: TOKENS.spacing.sm,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  detailVal: {
    flex: 1,
    textAlign: 'right',
    paddingLeft: TOKENS.spacing.md,
  },
  qrSection: {
    marginTop: TOKENS.spacing.xl,
    alignItems: 'center',
    width: '100%',
  },
  qrBackgroundWrapper: {
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderRadius: TOKENS.radii.lg,
    padding: TOKENS.spacing.lg,
    alignItems: 'center',
    width: '100%',
    borderWidth: 1,
    borderColor: 'rgba(6, 182, 212, 0.2)',
  },
  qrWhiteBox: {
    backgroundColor: '#FFFFFF',
    padding: TOKENS.spacing.md,
    borderRadius: TOKENS.radii.md,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 8,
    marginBottom: TOKENS.spacing.md,
  },
  qrTitle: {
    marginTop: TOKENS.spacing.xs,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  countdownContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: TOKENS.spacing.sm,
    backgroundColor: 'rgba(192, 38, 211, 0.08)',
    paddingHorizontal: TOKENS.spacing.md,
    paddingVertical: 6,
    borderRadius: TOKENS.radii.full,
    borderWidth: 1,
    borderColor: 'rgba(192, 38, 211, 0.2)',
  },
  spinnerWrapper: {
    marginRight: 6,
  },
  rotatingSpinner: {
    transform: [{ scale: 0.8 }],
  },
  countdownText: {
    letterSpacing: 0.2,
  },
  qrPlaceholder: {
    height: 240,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.02)',
    borderRadius: TOKENS.radii.lg,
    width: '100%',
    borderWidth: 1,
    borderColor: TOKENS.colors.border,
  },
});
