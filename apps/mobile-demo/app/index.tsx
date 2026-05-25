import { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Text, TOKENS } from '@zeny/mobile-ui';
import { AppShell } from '@/components/app-shell';
import { useAuthStore } from '@/lib/auth/token-store';

export default function IndexScreen() {
  const { isHydrated, isAuthenticated } = useAuthStore();

  useEffect(() => {
    if (!isHydrated) return;
    router.replace(isAuthenticated ? '/(tabs)' : '/auth/login');
  }, [isHydrated, isAuthenticated]);

  return (
    <AppShell>
      <View style={styles.center} accessible accessibilityLabel="Cargando ZENY Demo">
        <ActivityIndicator color={TOKENS.colors.cyan} size="large" />
        <Text variant="sm" color="textSecondary" style={styles.text}>
          Preparando ZENY Demo
        </Text>
      </View>
    </AppShell>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: TOKENS.spacing.md,
  },
  text: {
    textAlign: 'center',
  },
});
