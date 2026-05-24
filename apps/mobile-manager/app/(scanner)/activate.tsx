/**
 * Scanner activation screen — token entry.
 *
 * SCANNER_BEHAVIOUR.md §2: staff types a short alphanumeric token (e.g. "DOOR1"),
 * the server validates it, returns the encrypted hash cache, and the camera
 * opens immediately on success.
 */
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useScanner } from '@/lib/scanner/store';
import { ScannerApiError } from '@/lib/scanner/api';
import {
  Screen,
  GlassSurface,
  Text,
  Button,
  Input,
  TOKENS,
} from '@zeny/mobile-ui';

export default function ActivateScannerScreen() {
  const { t } = useTranslation();
  const { activate, hydrate, meta, initialising } = useScanner();
  const [token, setToken] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // If a previous activation is still valid, jump straight to the camera.
  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  useEffect(() => {
    if (!initialising && meta) {
      router.replace('/(scanner)/scan');
    }
  }, [initialising, meta]);

  const onSubmit = async () => {
    const trimmed = token.trim();
    if (trimmed.length === 0) return;
    setSubmitting(true);
    setError(null);
    try {
      await activate(trimmed.toUpperCase());
      router.replace('/(scanner)/scan');
    } catch (err) {
      if (err instanceof ScannerApiError) {
         if (err.status === 401) setError(t('scanner.invalidToken'));
         else setError(t('scanner.activationFailed'));
      } else {
        setError(t('scanner.activationFailed'));
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (initialising) {
    return (
      <Screen style={styles.center}>
        <ActivityIndicator color={TOKENS.colors.cyan} size="large" />
      </Screen>
    );
  }

  return (
    <Screen style={styles.container}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View style={styles.inner}>
          <GlassSurface style={styles.card}>
            <Text variant="xl" weight="bold" style={styles.title} accessibilityRole="header">
              {t('scanner.modeTitle')}
            </Text>
            <Text variant="sm" color="textSecondary" style={styles.subtitle}>{t('scanner.enterTokenHint')}</Text>

            <Input
              style={[styles.input, error ? styles.inputError : null]}
              placeholder="DOOR1"
              value={token}
              onChangeText={(value: string) => {
                setToken(value);
                setError(null);
              }}
            />

            {error && (
              <Text variant="xs" color="error" style={styles.errorText} accessibilityLiveRegion="assertive">
                {error}
              </Text>
            )}

            <Button
              variant="neon"
              onPress={onSubmit}
              loading={submitting}
              style={[styles.button, token.trim().length === 0 && styles.buttonDisabled]}
            >
              {t('scanner.activate')}
            </Button>

            <Button
              variant="glass"
              onPress={() => router.back()}
              style={styles.linkBtn}
            >
              {t('common.cancel')}
            </Button>
          </GlassSurface>
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 0, backgroundColor: TOKENS.colors.background },
  flex: { flex: 1 },
  inner: { flex: 1, justifyContent: 'center', paddingHorizontal: 20 },
  center: {
    flex: 1,
    backgroundColor: TOKENS.colors.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  card: {
    padding: 24,
    borderRadius: 20,
  },
  title: {
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    textAlign: 'center',
    marginBottom: 24,
  },
  input: {
    fontSize: 24,
    fontWeight: '700',
    textAlign: 'center',
    letterSpacing: 4,
    height: 58,
    marginBottom: 12,
    color: TOKENS.colors.white,
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
  },
  inputError: { borderColor: TOKENS.colors.error },
  errorText: {
    textAlign: 'center',
    marginBottom: 12,
  },
  button: {
    marginTop: 8,
    height: 52,
  },
  buttonDisabled: { opacity: 0.5 },
  linkBtn: { marginTop: 12, height: 48 },
});

