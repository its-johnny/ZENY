import { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { Tabs, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Text, TOKENS } from '@zeny/mobile-ui';
import { canUseManagerMode } from '@/lib/auth/roles';
import { useAuthStore } from '@/lib/auth/token-store';

export default function TabsLayout() {
  const user = useAuthStore((state) => state.user);
  const isHydrated = useAuthStore((state) => state.isHydrated);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const canManage = canUseManagerMode(user);

  useEffect(() => {
    if (!isHydrated) return;
    if (!isAuthenticated) {
      router.replace('/auth/login');
    }
  }, [isHydrated, isAuthenticated]);

  if (!isHydrated || !isAuthenticated) {
    return (
      <View style={styles.gate} accessible accessibilityLabel="Comprobando sesion">
        <ActivityIndicator color={TOKENS.colors.cyan} size="large" />
        <Text variant="sm" color="textSecondary">
          Comprobando sesion
        </Text>
      </View>
    );
  }

  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: TOKENS.colors.background },
        headerTintColor: TOKENS.colors.white,
        tabBarStyle: {
          backgroundColor: 'rgba(10,10,15,0.96)',
          borderTopColor: TOKENS.colors.border,
        },
        tabBarActiveTintColor: TOKENS.colors.cyan,
        tabBarInactiveTintColor: TOKENS.colors.textMuted,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Eventos',
          tabBarIcon: ({ color, size }) => <Ionicons name="calendar-outline" color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="tickets"
        options={{
          title: 'Tickets',
          tabBarIcon: ({ color, size }) => <Ionicons name="ticket-outline" color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="manager"
        options={{
          title: 'Manager',
          href: canManage ? undefined : null,
          tabBarIcon: ({ color, size }) => <Ionicons name="scan-outline" color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="account"
        options={{
          title: 'Cuenta',
          tabBarIcon: ({ color, size }) => <Ionicons name="person-circle-outline" color={color} size={size} />,
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  gate: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: TOKENS.spacing.md,
    backgroundColor: TOKENS.colors.background,
  },
});
