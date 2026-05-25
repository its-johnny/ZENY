import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ApolloClientProvider } from '@/lib/apollo/provider';
import { useAuthStore } from '@/lib/auth/token-store';

function RootNavigator() {
  const hydrate = useAuthStore((state) => state.hydrate);

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  return (
    <>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: '#0A0A0F' },
          headerTintColor: '#FFFFFF',
          headerShadowVisible: false,
          contentStyle: { backgroundColor: '#0A0A0F' },
        }}
      >
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="auth" options={{ headerShown: false }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="event/[id]" options={{ title: 'Evento' }} />
        <Stack.Screen name="purchase/[eventId]" options={{ title: 'Compra demo' }} />
        <Stack.Screen name="ticket/[id]" options={{ title: 'Ticket' }} />
        <Stack.Screen name="scanner/activate" options={{ title: 'Activar scanner' }} />
        <Stack.Screen name="scanner/scan" options={{ title: 'Scanner' }} />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  return (
    <ApolloClientProvider>
      <RootNavigator />
    </ApolloClientProvider>
  );
}
