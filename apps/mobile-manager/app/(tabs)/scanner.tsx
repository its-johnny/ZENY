/**
 * Scanner tab — entry point to the fullscreen scanner mode.
 * Navigates to (scanner)/activate when the user taps "Start Scanner".
 */
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import {
  Screen,
  GlassSurface,
  Text,
  Button,
  TOKENS,
} from '@zeny/mobile-ui';

export default function ScannerTabScreen() {
  const { t } = useTranslation();

  return (
    <Screen style={styles.container}>
      <View style={styles.content}>
        <GlassSurface style={styles.card}>
          <View style={styles.iconWrap}>
            <Ionicons name="scan" size={48} color={TOKENS.colors.cyan} />
          </View>
          <Text variant="xl" weight="bold" style={styles.title} accessibilityRole="header">
            {t('scanner.modeTitle')}
          </Text>
          <Text variant="sm" color="textSecondary" style={styles.subtitle}>
            {t('scanner.enterTokenHint')}
          </Text>
          <Button
            variant="neon"
            onPress={() => router.push('/(scanner)/activate')}
            style={styles.button}
          >
            <Ionicons name="qr-code-outline" size={18} color="#fff" style={styles.btnIcon} />
            {t('scanner.activate')}
          </Button>
        </GlassSurface>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 0, backgroundColor: TOKENS.colors.background },
  content: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  card: {
    padding: 32,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconWrap: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: 'rgba(6, 182, 212, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
    borderWidth: 1,
    borderColor: 'rgba(6, 182, 212, 0.2)',
  },
  title: {
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    textAlign: 'center',
    marginBottom: 32,
    lineHeight: 22,
  },
  button: {
    width: '100%',
    height: 52,
  },
  btnIcon: { marginRight: 8 },
});

