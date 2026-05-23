import * as AuthSession from 'expo-auth-session';
import * as WebBrowser from 'expo-web-browser';
import { Platform } from 'react-native';

WebBrowser.maybeCompleteAuthSession();

const GOOGLE_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID ?? '';
const APPLE_CLIENT_ID = process.env.EXPO_PUBLIC_APPLE_CLIENT_ID ?? '';

/**
 * Build redirect URI using the app's native scheme (deep link).
 * This avoids the deprecated auth.expo.io proxy.
 * The scheme 'zeny' is defined in app.json.
 */
const redirectUri = AuthSession.makeRedirectUri({
  scheme: 'zeny',
  path: 'auth/callback',
});

export const googleDiscovery: AuthSession.DiscoveryDocument = {
  authorizationEndpoint: 'https://accounts.google.com/o/oauth2/v2/auth',
  tokenEndpoint: 'https://oauth2.googleapis.com/token',
  revocationEndpoint: 'https://oauth2.googleapis.com/revoke',
};

export const appleDiscovery: AuthSession.DiscoveryDocument = {
  authorizationEndpoint: 'https://appleid.apple.com/auth/authorize',
  tokenEndpoint: 'https://appleid.apple.com/auth/token',
};

export function useGoogleAuth() {
  const [request, response, promptAsync] = AuthSession.useAuthRequest(
    {
      clientId: GOOGLE_CLIENT_ID,
      redirectUri,
      scopes: ['openid', 'profile', 'email'],
      responseType: AuthSession.ResponseType.Code,
    },
    googleDiscovery,
  );

  return { request, response, promptAsync };
}

export function useAppleAuth() {
  const [request, response, promptAsync] = AuthSession.useAuthRequest(
    {
      clientId: APPLE_CLIENT_ID,
      redirectUri,
      scopes: ['name', 'email'],
      responseType: AuthSession.ResponseType.Code,
      ...(Platform.OS === 'web' ? {} : { usePKCE: true }),
    },
    appleDiscovery,
  );

  return { request, response, promptAsync };
}

export { redirectUri };
