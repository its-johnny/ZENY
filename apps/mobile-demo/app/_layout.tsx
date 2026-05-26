import '@/lib/api/mobile-fetch';
import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { I18nextProvider, useTranslation } from 'react-i18next';
import { ApolloClientProvider } from '@/lib/apollo/provider';
import { useAuthStore } from '@/lib/auth/token-store';
import i18n from '@/lib/i18n';

function RootNavigator() {
  const hydrate = useAuthStore((state) => state.hydrate);
  const { t } = useTranslation();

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
        <Stack.Screen name="event/[id]" options={{ title: t('nav.event') }} />
        <Stack.Screen name="purchase/[eventId]" options={{ title: t('nav.purchase') }} />
        <Stack.Screen name="ticket/[id]" options={{ title: t('nav.ticket') }} />
        <Stack.Screen name="scanner/activate" options={{ title: t('nav.scannerActivate') }} />
        <Stack.Screen name="scanner/scan" options={{ title: t('nav.scannerScan') }} />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <I18nextProvider i18n={i18n}>
        <ApolloClientProvider>
          <RootNavigator />
        </ApolloClientProvider>
      </I18nextProvider>
    </SafeAreaProvider>
  );
}
