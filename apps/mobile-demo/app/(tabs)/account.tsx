import { ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Badge, GlassSurface, Text, TOKENS } from '@zeny/mobile-ui';
import { AppShell } from '@/components/app-shell';
import { ScreenHeader } from '@/components/screen-header';
import { FadeInView } from '@/components/fade-in-view';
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

  const initials = (user?.username || user?.email || '?')
    .split(/[\s@]/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p.charAt(0).toUpperCase())
    .join('');

  return (
    <AppShell>
      <ScrollView contentContainerStyle={styles.content}>
        <ScreenHeader
          eyebrow="Tu cuenta"
          title="Cuenta"
          description="Sesion, conexion local y modo de demo."
        />

        <FadeInView index={1}>
          <GlassSurface style={styles.card}>
            <View style={styles.profileRow}>
              <View style={styles.avatar}>
                <Text variant="lg" weight="bold" color="white">
                  {initials}
                </Text>
              </View>
              <View style={styles.profileText}>
                <Text variant="lg" weight="bold">
                  {user?.username || user?.email}
                </Text>
                <Text variant="sm" color="textSecondary" selectable>
                  {user?.email}
                </Text>
              </View>
            </View>
            <Badge
              label={isManager ? 'MANAGER MODE' : 'CONSUMER'}
              type={isManager ? 'neon' : 'info'}
            />
          </GlassSurface>
        </FadeInView>

        <FadeInView index={2}>
          <GlassSurface style={styles.card}>
            <View style={styles.sectionTitle}>
              <View style={[styles.dot, { backgroundColor: TOKENS.colors.cyan }]} />
              <Text variant="md" weight="bold">
                Conexion local
              </Text>
            </View>
            <Text variant="sm" color="textSecondary" selectable>
              GraphQL: {runtimeConfig.graphqlUrl}
            </Text>
            <Text variant="sm" color="textSecondary" selectable>
              REST: {runtimeConfig.apiBaseUrl}
            </Text>
            <Text variant="sm" color="textSecondary" selectable>
              WS: {runtimeConfig.wsUrl}
            </Text>
            <Text variant="sm" color="textSecondary">
              Mock checkout: {runtimeConfig.mockCheckoutEnabled ? 'activo' : 'desactivado'}
            </Text>
            <Text variant="xs" color="textSecondary">
              Android USB: `adb reverse tcp:4000 tcp:4000` y `adb reverse tcp:8081 tcp:8081`, luego usa localhost en `.env`.
            </Text>
            <Text variant="xs" color="textSecondary">
              WiFi: sustituye localhost por la IP LAN del PC (ej. 192.168.1.10) y permite el puerto 4000 en el firewall.
            </Text>
          </GlassSurface>
        </FadeInView>

        <FadeInView index={3}>
          <A11yButton label="Cerrar sesion" onPress={onLogout} variant="danger">
            Cerrar sesion
          </A11yButton>
        </FadeInView>
      </ScrollView>
    </AppShell>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: TOKENS.spacing.md,
    paddingBottom: TOKENS.spacing.xl,
  },
  card: {
    padding: TOKENS.spacing.lg,
    gap: TOKENS.spacing.sm,
  },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: TOKENS.spacing.md,
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: TOKENS.colors.violet,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
    shadowColor: TOKENS.colors.violet,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 12,
    elevation: 6,
  },
  profileText: {
    flex: 1,
    gap: 2,
  },
  sectionTitle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 2,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
});
