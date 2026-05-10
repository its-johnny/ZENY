import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useQuery } from '@apollo/client/react';
import { EVENT_QUERY } from '@zeny/api-client';

export default function EventDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, loading } = useQuery(EVENT_QUERY, { variables: { id } });

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator
          size="large"
          color="#6366f1"
          accessibilityLabel="Cargando evento"
        />
      </View>
    );
  }

  const event = data?.event;

  if (!event) {
    return (
      <View
        style={styles.center}
        accessibilityLiveRegion="assertive"
        accessibilityLabel="Evento no encontrado"
      >
        <Text style={styles.notFound}>Evento no encontrado</Text>
      </View>
    );
  }

  const date = new Date(event.startDate).toLocaleDateString('es-ES', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  return (
    <ScrollView style={styles.container}>
      {/* Cover placeholder — decorative, hidden from screen readers (43.5) */}
      <View
        style={[styles.cover, styles.coverPlaceholder]}
        accessibilityElementsHidden
        importantForAccessibility="no"
      />

      <View style={styles.body}>
        {/* accessibilityRole="header" marks the title as a heading (43.5) */}
        <Text style={styles.title} accessibilityRole="header">
          {event.title}
        </Text>
        <Text style={styles.date} accessibilityLabel={`Fecha: ${date}`}>
          {date}
        </Text>

        <View
          style={styles.venueRow}
          accessibilityLabel={`Lugar: ${event.venue.name}, ${event.venue.address}`}
        >
          <Text style={styles.venueName}>{event.venue.name}</Text>
          <Text style={styles.venueAddress}>{event.venue.address}</Text>
        </View>

        {event.description && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle} accessibilityRole="header">
              Sobre el evento
            </Text>
            <Text style={styles.description}>{event.description}</Text>
          </View>
        )}

        {event.category && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle} accessibilityRole="header">
              Categoría
            </Text>
            <Text style={styles.description}>{event.category}</Text>
          </View>
        )}

        {/* Buy button — disabled until purchase flow is implemented (43.5) */}
        <Pressable
          style={[styles.buyBtn, { opacity: 0.5 }]}
          accessibilityRole="button"
          accessibilityLabel="Comprar entradas"
          accessibilityHint="Abre el proceso de compra de entradas"
          accessibilityState={{ disabled: true }}
          disabled
        >
          <Text style={styles.buyBtnText}>Comprar entradas</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 32 },
  notFound: { color: '#9ca3af', fontSize: 16 },
  cover: { width: '100%', height: 220 },
  coverPlaceholder: { backgroundColor: '#e5e7eb' },
  body: { padding: 20 },
  title: { fontSize: 24, fontWeight: '800', color: '#111827', marginBottom: 8 },
  date: { fontSize: 14, color: '#6366f1', fontWeight: '600', marginBottom: 12 },
  venueRow: { marginBottom: 20 },
  venueName: { fontSize: 16, fontWeight: '600', color: '#374151' },
  venueAddress: { fontSize: 14, color: '#9ca3af', marginTop: 2 },
  section: { marginBottom: 24 },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#9ca3af',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 12,
  },
  description: { fontSize: 15, color: '#374151', lineHeight: 22 },
  buyBtn: {
    backgroundColor: '#6366f1',
    borderRadius: 14,
    paddingVertical: 18,
    alignItems: 'center',
    marginTop: 8,
  },
  buyBtnText: { color: '#fff', fontWeight: '700', fontSize: 17 },
});
