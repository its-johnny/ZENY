import { useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { GlassSurface, Input, Text, TOKENS } from '@zeny/mobile-ui';
import { AppShell } from '@/components/app-shell';
import { A11yButton } from '@/components/a11y-button';
import { ScannerApiError } from '@/lib/scanner/api';
import { useScanner } from '@/lib/scanner/store';
import { useSafeScrollPadding } from '@/lib/hooks/use-safe-scroll-padding';

export default function ActivateScannerScreen() {
  const { t } = useTranslation();
  const { activate, hydrate, meta, initialising } = useScanner();
  const safeScrollPadding = useSafeScrollPadding();
  const [token, setToken] = useState('FEST01'); // manager@zeny.es — Noches de Verano Festival
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  useEffect(() => {
    if (!initialising && meta) router.replace('/scanner/scan');
  }, [initialising, meta]);

  const onActivate = async () => {
    setSubmitting(true);
    try {
      await activate(token.trim().toUpperCase());
      router.replace('/scanner/scan');
    } catch (error) {
      const message = error instanceof ScannerApiError && error.status === 401
        ? t('scannerActivate.invalidToken')
        : t('scannerActivate.activationFailed');
      Alert.alert(t('scannerActivate.failedTitle'), message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppShell>
      <ScrollView contentContainerStyle={[styles.content, safeScrollPadding]}>
        <Text variant="xxl" weight="bold" accessibilityRole="header">{t('scannerActivate.title')}</Text>
        <GlassSurface style={styles.card}>
          <Text variant="sm" color="textSecondary">
            {t('scannerActivate.demoHint')}
          </Text>
          <Input placeholder="FEST01" value={token} onChangeText={setToken} />
          <A11yButton label={t('scannerActivate.title')} onPress={onActivate} disabled={submitting}>
            {submitting ? t('scannerActivate.activating') : t('scannerActivate.title')}
          </A11yButton>
        </GlassSurface>
      </ScrollView>
    </AppShell>
  );
}

const styles = StyleSheet.create({
  content: { gap: TOKENS.spacing.lg, paddingBottom: TOKENS.spacing.xl },
  card: { padding: TOKENS.spacing.lg, gap: TOKENS.spacing.md },
});
