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
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useScanner } from '@/lib/scanner/store';
import { ScannerApiError } from '@/lib/scanner/api';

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
      <View style={styles.center}>
        <ActivityIndicator color="#6366f1" size="large" />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View style={styles.inner}>
        <Text style={styles.title} accessibilityRole="header">
          {t('scanner.modeTitle')}
        </Text>
        <Text style={styles.subtitle}>{t('scanner.enterTokenHint')}</Text>

        <TextInput
          style={[styles.input, error ? styles.inputError : null]}
          placeholder="DOOR1"
          autoCapitalize="characters"
          autoCorrect={false}
          autoComplete="off"
          maxLength={12}
          value={token}
          onChangeText={(value: string) => {
            setToken(value);
            setError(null);
          }}
          accessibilityLabel={t('scanner.tokenInputLabel')}
        />

        {error && (
          <Text style={styles.errorText} accessibilityLiveRegion="assertive">
            {error}
          </Text>
        )}

        <Pressable
          style={[styles.button, (submitting || token.trim().length === 0) && styles.buttonDisabled]}
          onPress={onSubmit}
          disabled={submitting || token.trim().length === 0}
          accessibilityRole="button"
          accessibilityLabel={t('scanner.activate')}
        >
          {submitting ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.buttonText}>{t('scanner.activate')}</Text>
          )}
        </Pressable>

        <Pressable
          style={styles.linkBtn}
          onPress={() => router.back()}
          accessibilityRole="button"
        >
          <Text style={styles.linkText}>{t('common.cancel')}</Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f172a' },
  inner: { flex: 1, justifyContent: 'center', paddingHorizontal: 24 },
  center: {
    flex: 1,
    backgroundColor: '#0f172a',
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: '#fff',
    textAlign: 'center',
    marginBottom: 12,
  },
  subtitle: {
    fontSize: 14,
    color: '#94a3b8',
    textAlign: 'center',
    marginBottom: 24,
  },
  input: {
    backgroundColor: '#1e293b',
    color: '#fff',
    borderWidth: 2,
    borderColor: '#334155',
    borderRadius: 14,
    paddingHorizontal: 20,
    paddingVertical: 18,
    fontSize: 24,
    fontWeight: '700',
    textAlign: 'center',
    letterSpacing: 4,
    marginBottom: 12,
  },
  inputError: { borderColor: '#ef4444' },
  errorText: {
    color: '#fca5a5',
    fontSize: 13,
    textAlign: 'center',
    marginBottom: 12,
  },
  button: {
    backgroundColor: '#6366f1',
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 8,
  },
  buttonDisabled: { opacity: 0.5 },
  buttonText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  linkBtn: { alignSelf: 'center', marginTop: 18, padding: 8 },
  linkText: { color: '#94a3b8', fontSize: 14 },
});
