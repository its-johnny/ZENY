import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { GlassSurface, Input, Text, TOKENS } from '@zeny/mobile-ui';
import { AppShell } from '@/components/app-shell';
import { A11yButton } from '@/components/a11y-button';
import { BrandLogo, BrandTitle } from '@/components/brand-logo';
import { runtimeConfig } from '@/lib/config/runtime';
import { useAuthStore } from '@/lib/auth/token-store';

export default function LoginScreen() {
  const login = useAuthStore((state) => state.login);
  const insets = useSafeAreaInsets();
  const [email, setEmail] = useState('user@zeny.es');
  const [password, setPassword] = useState('User123!');
  const [submitting, setSubmitting] = useState(false);

  const onSubmit = async () => {
    setSubmitting(true);
    try {
      await login(email.trim(), password);
      router.replace('/(tabs)');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Error desconocido';
      Alert.alert('No se pudo iniciar sesion', message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppShell>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.flex}>
        <ScrollView
          contentContainerStyle={[
            styles.scroll,
            { paddingBottom: Math.max(insets.bottom, TOKENS.spacing.lg) + TOKENS.spacing.md },
          ]}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.brand} accessible accessibilityRole="header">
            <BrandLogo />
            <BrandTitle />
            <Text variant="sm" color="textSecondary" style={styles.centerText}>
              Consumer y manager en una sola app conectada a {runtimeConfig.apiBaseUrl}
            </Text>
            <Text variant="xs" color="textSecondary" style={styles.centerText}>
              USB: ejecuta `adb reverse tcp:4000 tcp:4000` y usa localhost. WiFi: pon la IP LAN del PC en `.env` y abre el puerto 4000 en el firewall.
            </Text>
          </View>

          <GlassSurface style={styles.card}>
            <Text variant="xs" weight="semibold" color="textSecondary">EMAIL</Text>
            <Input placeholder="tu@email.com" keyboardType="email-address" value={email} onChangeText={setEmail} />
            <Text variant="xs" weight="semibold" color="textSecondary">PASSWORD</Text>
            <Input placeholder="Password" secureTextEntry value={password} onChangeText={setPassword} />
            <A11yButton label="Iniciar sesion" onPress={onSubmit} disabled={submitting}>
              {submitting ? 'Entrando...' : 'Iniciar sesion'}
            </A11yButton>
          </GlassSurface>

          <A11yButton label="Crear cuenta nueva" onPress={() => router.push('/auth/register')} variant="glass">
            Crear cuenta nueva
          </A11yButton>
        </ScrollView>
      </KeyboardAvoidingView>
    </AppShell>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    gap: TOKENS.spacing.lg,
    paddingVertical: TOKENS.spacing.xl,
  },
  brand: {
    alignItems: 'center',
    gap: TOKENS.spacing.sm,
  },
  centerText: { textAlign: 'center' },
  card: {
    padding: TOKENS.spacing.lg,
    gap: TOKENS.spacing.md,
  },
});
