import { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useLazyQuery } from '@apollo/client/react';
import { SEARCH_EVENTS_QUERY } from '@zeny/api-client';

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
    <View style={styles.container}>
      <View style={styles.searchBar}>
        <TextInput
          style={styles.input}
          placeholder={t('search.placeholder')}
          value={query}
          onChangeText={handleSearch}
          autoCorrect={false}
          clearButtonMode="while-editing"
          accessibilityLabel={t('search.label')}
          accessibilityHint={t('search.hint')}
          returnKeyType="search"
        />
      </View>

      {loading && (
        <View style={styles.center}>
          <ActivityIndicator
            color="#6366f1"
            accessibilityLabel={t('search.searching')}
          />
        </View>
      )}

      {!loading && query.length >= 2 && results.length === 0 && (
        <View style={styles.center} accessibilityLiveRegion="polite">
          <Text style={styles.emptyText}>{t('search.noResults', { query })}</Text>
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
          });
          return (
            <Pressable
              style={styles.item}
              onPress={() => router.push(`/event/${item.id}`)}
              accessibilityRole="button"
              accessibilityLabel={`${item.title}, ${item.venue.name}, ${date}`}
              accessibilityHint={t('events.opensDetails')}
            >
              <Text style={styles.itemTitle} numberOfLines={1}>{item.title}</Text>
              <Text style={styles.itemSub}>{item.venue.name} · {date}</Text>
            </Pressable>
          );
        }}
        keyboardShouldPersistTaps="handled"
        accessibilityLabel={t('search.resultsLabel')}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9fafb' },
  searchBar: { padding: 16, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#f3f4f6' },
  input: {
    backgroundColor: '#f3f4f6',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
  },
  center: { padding: 32, alignItems: 'center' },
  emptyText: { color: '#9ca3af', fontSize: 15 },
  list: { padding: 16 },
  item: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  itemTitle: { fontSize: 15, fontWeight: '600', color: '#111827', marginBottom: 4 },
  itemSub: { fontSize: 13, color: '#6b7280' },
});
