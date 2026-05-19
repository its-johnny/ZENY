/**
 * Full events list screen — placeholder.
 * Will show all company events with filtering and sorting options.
 */
import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

export default function AllEventsScreen() {
  const { t } = useTranslation();

  return (
    <View style={styles.container}>
      <Text style={styles.title} accessibilityRole="header">
        {t('events.allEvents', { defaultValue: 'All Events' })}
      </Text>
      <Text style={styles.subtitle}>
        {t('events.allEventsPlaceholder', { defaultValue: 'Full event list coming soon' })}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 15,
    color: '#6b7280',
    textAlign: 'center',
  },
});
