import React, { type ReactNode } from 'react';
import Constants from 'expo-constants';

/**
 * StripeProvider wrapper that gracefully degrades in Expo Go.
 *
 * @stripe/stripe-react-native ships native iOS/Android modules that are NOT
 * bundled into Expo Go. Loading the package in Expo Go throws "TurboModuleRegistry
 * could not find module 'StripeSdk'", crashing the entire app on startup.
 *
 * In Expo Go we render the children without Stripe initialized — payment screens
 * won't work, but the rest of the app stays functional for testing.
 * In a development/production dev-client build, the real StripeProvider is used.
 */

const isExpoGo = Constants.appOwnership === 'expo';

const STRIPE_PUBLISHABLE_KEY =
  process.env.EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY ??
  (Constants.expoConfig?.extra?.stripePublishableKey as string | undefined) ??
  'pk_test_placeholder';

export function StripeAppProvider({ children }: { children: ReactNode }): React.JSX.Element {
  if (isExpoGo) {
    if (__DEV__) {
      console.warn(
        '[Stripe] Running in Expo Go — payment features disabled. Use a dev build (expo run:android / eas build) to enable Stripe.',
      );
    }
    return <>{children}</>;
  }

  // Lazy require so Expo Go never resolves the native module
  const {
    StripeProvider,
    // eslint-disable-next-line @typescript-eslint/no-require-imports
  } = require('@stripe/stripe-react-native') as typeof import('@stripe/stripe-react-native');

  return (
    <StripeProvider
      publishableKey={STRIPE_PUBLISHABLE_KEY}
      urlScheme="zeny"
      merchantIdentifier="merchant.es.zeny"
    >
      {children as React.ReactElement}
    </StripeProvider>
  );
}
