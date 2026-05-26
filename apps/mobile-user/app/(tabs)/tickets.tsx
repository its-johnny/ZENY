import { ActivityIndicator, FlatList, Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@apollo/client/react';
import { MY_TICKETS_QUERY, flattenMyTickets } from '@zeny/api-client';
import { Screen, Text, TicketCard, TOKENS } from '@zeny/mobile-ui';

interface Ticket {
  id: string;
  status: string;
  event: { title: string; startDate: string; venue: { name: string } };
  ticketType: { name: string };
}

interface MyTicketsData {
  myTickets?: {
    edges?: Array<{ node: Ticket } | null> | null;
  } | null;
}

export default function TicketsScreen() {
  const { t } = useTranslation();
  const { data, loading } = useQuery<MyTicketsData>(MY_TICKETS_QUERY, {
    variables: { first: 50 },
    fetchPolicy: 'cache-and-network',
  });

  const tickets: Ticket[] = flattenMyTickets(data?.myTickets);

  if (loading && tickets.length === 0) {
    return (
      <Screen style={styles.centerScreen}>
        <ActivityIndicator size="large" color={TOKENS.colors.violet} />
      </Screen>
    );
  }

  return (
    <Screen style={styles.screen}>
      <FlatList
        style={styles.container}
        contentContainerStyle={styles.content}
        data={tickets}
        keyExtractor={(item: Ticket) => item.id}
        ListHeaderComponent={
          <View style={styles.header}>
            <Text variant="title" weight="bold" color="white" style={styles.heading}>
              {t('tickets.title')}
            </Text>
            <Text variant="sm" color="textSecondary" style={styles.subheading}>
              Your premium cryptographically secured digital passes
            </Text>
          </View>
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text variant="md" color="textMuted" style={styles.emptyText}>
              {t('tickets.noTickets')}
            </Text>
          </View>
        }
        renderItem={({ item }: { item: Ticket }) => {
          const date = new Date(item.event.startDate).toLocaleDateString('es-ES', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
          });
          const normalizedStatus =
            item.status === 'VALID' || item.status === 'ACTIVE'
              ? 'ACTIVE'
              : item.status === 'USED'
              ? 'USED'
              : 'CANCELLED';

          return (
            <Pressable
              onPress={() => router.push(`/ticket/${item.id}`)}
              style={({ pressed }: { pressed: boolean }) => [
                styles.ticketPressable,
                pressed && styles.ticketPressed,
              ]}
            >
              <TicketCard
                title={item.event.title}
                date={`${date} · ${item.event.venue.name}`}
                holder={item.ticketType.name}
                code={item.id.slice(-8).toUpperCase()}
                status={normalizedStatus}
              />
            </Pressable>
          );
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: {
    paddingHorizontal: 0,
    paddingTop: TOKENS.spacing.lg,
  },
  container: {
    flex: 1,
  },
  content: {
    paddingHorizontal: TOKENS.spacing.md,
    paddingBottom: TOKENS.spacing.xl,
  },
  centerScreen: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    marginBottom: TOKENS.spacing.lg,
  },
  heading: {
    marginBottom: TOKENS.spacing.xs,
  },
  subheading: {
    marginBottom: TOKENS.spacing.xs,
  },
  emptyContainer: {
    paddingVertical: TOKENS.spacing.xxl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    textAlign: 'center',
  },
  ticketPressable: {
    marginBottom: TOKENS.spacing.md,
  },
  ticketPressed: {
    opacity: 0.9,
    transform: [{ scale: 0.98 }],
  },
});

