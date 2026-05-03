import { useEffect } from 'react';
import { Stack, router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { ApolloClientProvider } from '@/lib/apollo/provider';
import { useAuthStore } from '@/lib/auth/token-store';
import { ErrorBoundary } from '@/components/ErrorBoundary';

SplashScreen.preventAutoHideAsync();

function RootLayoutNav() {
  const { accessToken, isLoading, loadTokens } = useAuthStore();

  useEffect(() => {
    loadTokens().then(() => {
      SplashScreen.hideAsync();
    });
  }, []);

  useEffect(() => {
    if (!isLoading) {
      if (accessToken) {
        router.replace('/(tabs)');
      } else {
        router.replace('/auth/login');
      }
    }
  }, [isLoading, accessToken]);

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="auth" />
      <Stack.Screen name="event/[id]" options={{ headerShown: true, title: 'Evento' }} />
      <Stack.Screen name="artist/[id]" options={{ headerShown: true, title: 'Artista' }} />
      <Stack.Screen name="ticket/[id]" options={{ headerShown: true, title: 'Mi ticket' }} />
      <Stack.Screen name="marketplace" options={{ headerShown: true, title: 'Marketplace' }} />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <ErrorBoundary>
      <ApolloClientProvider>
        <StatusBar style="auto" />
        <RootLayoutNav />
      </ApolloClientProvider>
    </ErrorBoundary>
  );
}
