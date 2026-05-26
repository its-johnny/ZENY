import { ScrollView, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { Badge, GlassSurface, Text, TOKENS } from '@zeny/mobile-ui';
import { AppShell } from '@/components/app-shell';
import { A11yButton } from '@/components/a11y-button';
import { runtimeConfig } from '@/lib/config/runtime';
import { canUseManagerMode } from '@/lib/auth/roles';
import { useAuthStore } from '@/lib/auth/token-store';

export default function AccountScreen() {
  const { user, logout } = useAuthStore();
  const isManager = canUseManagerMode(user);

  const onLogout = async () => {
    await logout();
    router.replace('/auth/login');
  };

  return (
    <AppShell>
      <ScrollView contentContainerStyle={styles.content}>
        <Text variant="xxl" weight="bold" accessibilityRole="header">Cuenta</Text>
        <GlassSurface style={styles.card}>
          <Text variant="lg" weight="bold">{user?.username || user?.email}</Text>
          <Text variant="sm" color="textSecondary" selectable>{user?.email}</Text>
          <Badge label={isManager ? 'MANAGER MODE' : 'CONSUMER'} type={isManager ? 'neon' : 'info'} />
        </GlassSurface>
        <GlassSurface style={styles.card}>
          <Text variant="md" weight="bold">Conexion local</Text>
          <Text variant="sm" color="textSecondary" selectable>GraphQL: {runtimeConfig.graphqlUrl}</Text>
          <Text variant="sm" color="textSecondary" selectable>REST: {runtimeConfig.apiBaseUrl}</Text>
          <Text variant="sm" color="textSecondary" selectable>WS: {runtimeConfig.wsUrl}</Text>
          <Text variant="sm" color="textSecondary">Mock checkout: {runtimeConfig.mockCheckoutEnabled ? 'activo' : 'desactivado'}</Text>
          <Text variant="xs" color="textSecondary">
            Android USB: `adb reverse tcp:4000 tcp:4000` y `adb reverse tcp:8081 tcp:8081`, luego usa localhost en `.env`.
          </Text>
          <Text variant="xs" color="textSecondary">
            WiFi: sustituye localhost por la IP LAN del PC (ej. 192.168.1.10) y permite el puerto 4000 en el firewall.
          </Text>
        </GlassSurface>
        <A11yButton label="Cerrar sesion" onPress={onLogout} variant="danger">Cerrar sesion</A11yButton>
      </ScrollView>
    </AppShell>
  );
}

const styles = StyleSheet.create({
  content: { gap: TOKENS.spacing.md, paddingBottom: TOKENS.spacing.xl },
  card: { padding: TOKENS.spacing.lg, gap: TOKENS.spacing.sm },
});
