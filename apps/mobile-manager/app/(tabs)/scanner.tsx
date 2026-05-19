/**
 * Scanner tab — entry point to the fullscreen scanner mode.
 * Navigates to (scanner)/activate when the user taps "Start Scanner".
 */
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';

export default function ScannerTabScreen() {
  const { t } = useTranslation();

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <View style={styles.iconWrap}>
          <Ionicons name="scan" size={64} color="#6366f1" />
        </View>
        <Text style={styles.title} accessibilityRole="header">
          {t('scanner.modeTitle')}
        </Text>
        <Text style={styles.subtitle}>
          {t('scanner.enterTokenHint')}
        </Text>
        <Pressable
          style={styles.button}
          onPress={() => router.push('/(scanner)/activate')}
          accessibilityRole="button"
          accessibilityLabel={t('scanner.activate')}
        >
          <Ionicons name="qr-code-outline" size={20} color="#fff" style={styles.btnIcon} />
          <Text style={styles.buttonText}>{t('scanner.activate')}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9fafb' },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  iconWrap: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#6366f110',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: '#111827',
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 15,
    color: '#6b7280',
    textAlign: 'center',
    marginBottom: 32,
    lineHeight: 22,
  },
  button: {
    flexDirection: 'row',
    backgroundColor: '#6366f1',
    borderRadius: 14,
    paddingHorizontal: 24,
    paddingVertical: 16,
    alignItems: 'center',
  },
  btnIcon: { marginRight: 8 },
  buttonText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});
