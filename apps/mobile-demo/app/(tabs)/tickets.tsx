import { FlatList, Pressable, RefreshControl, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { useQuery } from '@apollo/client/react';
import { useTranslation } from 'react-i18next';
import { MY_TICKETS_QUERY, flattenMyTickets, formatTicketDisplayCode } from '@zeny/api-client';
import { Badge, TicketCard, TOKENS } from '@zeny/mobile-ui';
import { AppShell } from '@/components/app-shell';
import { ScreenHeader } from '@/components/screen-header';
import { FadeInView } from '@/components/fade-in-view';
import { StateView } from '@/components/state-view';
import { useTabScrollPadding } from '@/lib/hooks/use-safe-scroll-padding';

interface TicketNode {
  id: string;
  status: string;
  qrCodeHash?: string | null;
  ticketType?: { name?: string | null } | null;
  event?: { title?: string | null; startDate?: string | null } | null;
}

interface MyTicketsData {
  myTickets?: {
    edges?: Array<{ node: TicketNode } | null> | null;
  } | null;
}

function normalizeTicketStatus(status: string): 'ACTIVE' | 'USED' | 'CANCELLED' {
  const normalized = status.toUpperCase();
  if (normalized === 'USED' || normalized === 'VALIDATED') return 'USED';
  if (normalized === 'CANCELLED' || normalized === 'REVOKED' || normalized === 'REFUNDED') return 'CANCELLED';
  return 'ACTIVE';
}

export default function TicketsScreen() {
  const { t, i18n } = useTranslation();
  const tabScrollPadding = useTabScrollPadding();
  const { data, loading, error, refetch } = useQuery<MyTicketsData>(MY_TICKETS_QUERY, {
    variables: { first: 50 },
    notifyOnNetworkStatusChange: true,
  });
  const tickets: TicketNode[] = flattenMyTickets(data?.myTickets);
  const locale = i18n.language === 'en' ? 'en-US' : 'es-ES';

  const cardLabels = {
    holderLabel: t('tickets.holderLabel'),
    codeLabel: t('tickets.codeLabel'),
    statusActive: t('tickets.status.active'),
    statusUsed: t('tickets.status.used'),
    statusCancelled: t('tickets.status.cancelled'),
  };

  if (loading && tickets.length === 0) {
    return <AppShell><StateView title={t('tickets.loading')} loading /></AppShell>;
  }

  if (error && tickets.length === 0) {
    return (
      <AppShell>
        <StateView
          title={t('tickets.loadErrorTitle')}
          description={t('tickets.loadErrorDescription')}
          detail={error.message}
          actionLabel={t('tickets.retry')}
          onAction={() => void refetch()}
        />
      </AppShell>
    );
  }

  const activeCount = tickets.filter(
    (item) => normalizeTicketStatus(item.status) === 'ACTIVE',
  ).length;

  return (
    <AppShell>
      <ScreenHeader
        eyebrow={t('tickets.eyebrow')}
        title={t('tickets.title')}
        description={
          tickets.length > 0
            ? t('tickets.summary', { active: activeCount, total: tickets.length })
            : t('tickets.emptyHint')
        }
        badge={
          tickets.length > 0 ? (
            <Badge label={t('tickets.countBadge', { count: tickets.length })} type="neon" />
          ) : undefined
        }
      />

      <FlatList
        data={tickets}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[styles.list, tabScrollPadding]}
        refreshControl={
          <RefreshControl
            refreshing={loading}
            onRefresh={() => void refetch()}
            tintColor={TOKENS.colors.cyan}
          />
        }
        ListEmptyComponent={
          <StateView
            title={t('tickets.emptyTitle')}
            description={t('tickets.emptyDescription')}
          />
        }
        renderItem={({ item, index }) => (
          <FadeInView index={index}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('tickets.openA11y', { title: item.event?.title ?? t('tickets.eventFallback') })}
              hitSlop={8}
              onPress={() => router.push(`/ticket/${item.id}`)}
            >
              <TicketCard
                title={item.event?.title ?? t('tickets.eventFallback')}
                date={
                  item.event?.startDate
                    ? new Date(item.event.startDate).toLocaleDateString(locale)
                    : t('tickets.datePending')
                }
                holder={item.ticketType?.name ?? t('tickets.typeFallback')}
                code={formatTicketDisplayCode(item.id)}
                status={normalizeTicketStatus(item.status)}
                labels={cardLabels}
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
  },
  ticket: {
    minHeight: 140,
  },
});
