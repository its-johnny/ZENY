/**
 * Event statistics screen — placeholder stats for ticket sales, scans, and revenue.
 * Task 102.2: event statistics screen.
 * Shows placeholder data until real analytics are implemented.
 */
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { useTranslation } from 'react-i18next';

interface StatCard {
  label: string;
  value: string;
  color: string;
}

function StatCardView({ label, value, color }: StatCard) {
  return (
    <View style={[styles.statCard, { borderLeftColor: color }]} accessibilityRole="text">
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function PlaceholderChart() {
  const bars = [
    { height: 20, label: 'Mon' },
    { height: 35, label: 'Tue' },
    { height: 15, label: 'Wed' },
    { height: 50, label: 'Thu' },
    { height: 40, label: 'Fri' },
    { height: 60, label: 'Sat' },
    { height: 45, label: 'Sun' },
  ];

  return (
    <View style={styles.chart} accessibilityLabel="Revenue chart placeholder">
      <View style={styles.chartBars}>
        {bars.map((bar) => (
          <View key={bar.label} style={styles.chartBarCol}>
            <View
              style={[
                styles.chartBar,
                { height: bar.height, opacity: 0.3 },
              ]}
            />
            <Text style={styles.chartBarLabel}>{bar.label}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

export default function EventStatsScreen() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();

  const stats: StatCard[] = [
    { label: t('stats.totalTickets'), value: '0', color: '#6366f1' },
    { label: t('stats.scansToday'), value: '0', color: '#10b981' },
    { label: t('stats.revenue'), value: '€0', color: '#f59e0b' },
  ];

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Pressable
        onPress={() => router.back()}
        style={styles.backBtn}
        accessibilityRole="button"
        accessibilityLabel={t('common.back')}
      >
        <Text style={styles.backBtnText}>← {t('common.back')}</Text>
      </Pressable>

      <Text style={styles.heading} accessibilityRole="header">
        {t('stats.title')}
      </Text>

      <View style={styles.statsGrid}>
        {stats.map((stat) => (
          <StatCardView key={stat.label} {...stat} />
        ))}
      </View>

      <Text style={styles.sectionTitle}>{t('stats.revenueChart')}</Text>
      <PlaceholderChart />

      <View style={styles.placeholderMessage}>
        <Text style={styles.placeholderIcon}>📊</Text>
        <Text style={styles.placeholderText}>{t('stats.placeholder')}</Text>
      </View>

      <Pressable
        style={styles.viewEventBtn}
        onPress={() => router.push(`/event/${id}`)}
        accessibilityRole="button"
        accessibilityLabel={t('stats.viewEvent')}
      >
        <Text style={styles.viewEventBtnText}>{t('stats.viewEvent')}</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9fafb' },
  content: { padding: 20, paddingBottom: 40 },
  backBtn: { marginBottom: 12 },
  backBtnText: { fontSize: 15, color: '#6366f1', fontWeight: '600' },
  heading: { fontSize: 24, fontWeight: '800', color: '#111827', marginBottom: 20 },
  statsGrid: { flexDirection: 'row', gap: 10, marginBottom: 24 },
  statCard: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 14,
    borderLeftWidth: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 2,
  },
  statValue: { fontSize: 22, fontWeight: '800', color: '#111827' },
  statLabel: { fontSize: 11, color: '#6b7280', marginTop: 4, fontWeight: '500' },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 12,
  },
  chart: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 2,
  },
  chartBars: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    height: 80,
  },
  chartBarCol: { alignItems: 'center', flex: 1 },
  chartBar: {
    width: 20,
    backgroundColor: '#6366f1',
    borderRadius: 4,
  },
  chartBarLabel: { fontSize: 10, color: '#6b7280', marginTop: 4 },
  placeholderMessage: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 24,
    alignItems: 'center',
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 2,
  },
  placeholderIcon: { fontSize: 32, marginBottom: 8 },
  placeholderText: { fontSize: 14, color: '#6b7280', textAlign: 'center', lineHeight: 20 },
  viewEventBtn: {
    backgroundColor: '#6366f110',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  viewEventBtnText: { color: '#6366f1', fontWeight: '700', fontSize: 15 },
});
