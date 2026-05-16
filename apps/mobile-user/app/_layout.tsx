import { useEffect } from 'react';
import Constants from 'expo-constants';
import { Stack, router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { I18nextProvider, useTranslation } from 'react-i18next';
import { StripeProvider } from '@stripe/stripe-react-native';
import i18n from '@/lib/i18n';
import { ApolloClientProvider } from '@/lib/apollo/provider';
import { useAuthStore } from '@/lib/auth/token-store';
import { ErrorBoundary } from '@/components/ErrorBoundary';

SplashScreen.preventAutoHideAsync();

const STRIPE_PUBLISHABLE_KEY =
  process.env.EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY ??
  (Constants.expoConfig?.extra?.stripePublishableKey as string | undefined) ??
  'pk_test_placeholder';

function RootLayoutNav() {
  const { t } = useTranslation();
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
      <Stack.Screen name="event/[id]" options={{ headerShown: true, title: t('screenTitles.event') }} />
      <Stack.Screen
        name="event/[id]/purchase"
        options={{ headerShown: true, title: t('screenTitles.purchase') }}
      />
      <Stack.Screen
        name="purchase/[orderId]/confirmation"
        options={{ headerShown: false, gestureEnabled: false }}
      />
      <Stack.Screen name="artist/[id]" options={{ headerShown: true, title: t('screenTitles.artist') }} />
      <Stack.Screen name="ticket/[id]" options={{ headerShown: true, title: t('screenTitles.ticket') }} />
      <Stack.Screen name="marketplace" options={{ headerShown: true, title: t('screenTitles.marketplace') }} />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <ErrorBoundary>
      <I18nextProvider i18n={i18n}>
        <ApolloClientProvider>
          <StripeProvider
            publishableKey={STRIPE_PUBLISHABLE_KEY}
            urlScheme="zeny"
            merchantIdentifier="merchant.es.zeny"
          >
            <StatusBar style="auto" />
            <RootLayoutNav />
          </StripeProvider>
        </ApolloClientProvider>
      </I18nextProvider>
    </ErrorBoundary>
  );
}
