import { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useLazyQuery } from '@apollo/client/react';
import { SEARCH_EVENTS_QUERY } from '@zeny/api-client';
import { Screen, Text, Input, GlassSurface, TOKENS } from '@zeny/mobile-ui';

interface SearchResult {
  id: string;
  title: string;
  startDate: string;
  venue: { name: string; address: string };
}

interface SearchEdge {
  node: SearchResult;
  cursor: string;
}

interface SearchEventsData {
  searchEvents: {
    edges: SearchEdge[];
    pageInfo: { hasNextPage: boolean; endCursor: string | null };
  };
}

export default function SearchScreen() {
  const { t } = useTranslation();
  const [query, setQuery] = useState('');
  const [search, { data, loading }] = useLazyQuery<SearchEventsData>(SEARCH_EVENTS_QUERY);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const results: SearchResult[] =
    data?.searchEvents?.edges?.map((edge: SearchEdge) => edge.node) ?? [];

  const handleSearch = useCallback((text: string) => {
    setQuery(text);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (text.trim().length >= 2) {
      debounceRef.current = setTimeout(() => {
        search({ variables: { search: text.trim(), first: 20 } });
      }, 300);
    }
  }, [search]);

  return (
    <Screen style={styles.screen}>
      <View style={styles.header}>
        <Text variant="title" weight="bold" color="white" style={styles.title}>
          Search
        </Text>
        <Text variant="sm" color="textSecondary" style={styles.subtitle}>
          Discover live music, festivals, and exclusive club events
        </Text>
      </View>

      <View style={styles.searchBar}>
        <Input
          placeholder={t('search.placeholder') || "Search events..."}
          value={query}
          onChangeText={handleSearch}
          style={styles.inputOverride}
        />
      </View>

      {loading && (
        <View style={styles.center}>
          <ActivityIndicator
            color={TOKENS.colors.cyan}
            size="large"
            accessibilityLabel={t('search.searching')}
          />
        </View>
      )}

      {!loading && query.length >= 2 && results.length === 0 && (
        <View style={styles.center} accessibilityLiveRegion="polite">
          <Text variant="md" color="textMuted" style={styles.emptyText}>
            {t('search.noResults', { query })}
          </Text>
        </View>
      )}

      {!loading && query.length < 2 && (
        <View style={styles.center}>
          <Text variant="sm" color="textMuted" style={styles.emptyText}>
            Type at least 2 characters to search for events
          </Text>
        </View>
      )}

      <FlatList
        data={results}
        keyExtractor={(item: SearchResult) => item.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }: { item: SearchResult }) => {
          const date = new Date(item.startDate).toLocaleDateString('es-ES', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
          });
          return (
            <Pressable
              onPress={() => router.push(`/event/${item.id}`)}
              accessibilityRole="button"
              accessibilityLabel={`${item.title}, ${item.venue.name}, ${date}`}
              accessibilityHint={t('events.opensDetails')}
              style={({ pressed }: { pressed: boolean }) => [
                styles.itemPressable,
                pressed && styles.itemPressed,
              ]}
            >
              <GlassSurface style={styles.itemSurface}>
                <View style={styles.itemTextContainer}>
                  <Text variant="xs" color="cyan" weight="bold" style={styles.itemDate}>
                    {date}
                  </Text>
                  <Text variant="lg" weight="bold" color="white" style={styles.itemTitle} numberOfLines={1}>
                    {item.title}
                  </Text>
                  <Text variant="sm" color="textSecondary" style={styles.itemSub}>
                    {item.venue.name}
                  </Text>
                </View>
              </GlassSurface>
            </Pressable>
          );
        }}
        keyboardShouldPersistTaps="handled"
        accessibilityLabel={t('search.resultsLabel')}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: {
    paddingHorizontal: 0,
    paddingTop: TOKENS.spacing.lg,
  },
  header: {
    paddingHorizontal: TOKENS.spacing.md,
    marginBottom: TOKENS.spacing.md,
  },
  title: {
    marginBottom: TOKENS.spacing.xs,
  },
  subtitle: {
    marginBottom: TOKENS.spacing.xs,
  },
  searchBar: {
    paddingHorizontal: TOKENS.spacing.md,
    marginBottom: TOKENS.spacing.sm,
  },
  inputOverride: {
    marginBottom: 0,
  },
  center: {
    padding: TOKENS.spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    textAlign: 'center',
  },
  list: {
    paddingHorizontal: TOKENS.spacing.md,
    paddingBottom: TOKENS.spacing.xl,
  },
  itemPressable: {
    marginBottom: TOKENS.spacing.md,
  },
  itemPressed: {
    opacity: 0.9,
    transform: [{ scale: 0.99 }],
  },
  itemSurface: {
    padding: TOKENS.spacing.md,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  itemTextContainer: {
    flex: 1,
  },
  itemDate: {
    textTransform: 'uppercase',
    marginBottom: TOKENS.spacing.xs,
  },
  itemTitle: {
    marginBottom: 4,
  },
  itemSub: {
    marginTop: 2,
  },
});

