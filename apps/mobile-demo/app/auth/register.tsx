import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { GlassSurface, Input, Text, TOKENS } from '@zeny/mobile-ui';
import { AppShell } from '@/components/app-shell';
import { A11yButton } from '@/components/a11y-button';
import { useAuthStore } from '@/lib/auth/token-store';
import { useSafeScrollPadding } from '@/lib/hooks/use-safe-scroll-padding';

export default function RegisterScreen() {
  const register = useAuthStore((state) => state.register);
  const safeScrollPadding = useSafeScrollPadding();
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const onSubmit = async () => {
    if (!email.trim() || !username.trim() || password.length < 8) {
      Alert.alert('Datos incompletos', 'Introduce usuario, email y password de al menos 8 caracteres.');
      return;
    }
    setSubmitting(true);
    try {
      await register({ email: email.trim(), username: username.trim(), password });
      router.replace('/(tabs)');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Error desconocido';
      Alert.alert('No se pudo registrar', message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppShell>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.flex}>
        <ScrollView
          contentContainerStyle={[styles.scroll, safeScrollPadding]}
          keyboardShouldPersistTaps="handled"
        >
          <Text variant="xxl" weight="bold" accessibilityRole="header">Crear cuenta</Text>
          <GlassSurface style={styles.card}>
            <Text variant="xs" weight="semibold" color="textSecondary">USUARIO</Text>
            <Input placeholder="johnny" value={username} onChangeText={setUsername} />
            <Text variant="xs" weight="semibold" color="textSecondary">EMAIL</Text>
            <Input placeholder="tu@email.com" keyboardType="email-address" value={email} onChangeText={setEmail} />
            <Text variant="xs" weight="semibold" color="textSecondary">PASSWORD</Text>
            <Input placeholder="Minimo 8 caracteres" secureTextEntry value={password} onChangeText={setPassword} />
            <A11yButton label="Registrarme" onPress={onSubmit} disabled={submitting}>
              {submitting ? 'Creando...' : 'Registrarme'}
            </A11yButton>
          </GlassSurface>
          <A11yButton label="Volver al login" onPress={() => router.back()} variant="glass">
            Volver al login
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
  card: {
    padding: TOKENS.spacing.lg,
    gap: TOKENS.spacing.md,
  },
});
