import { createZenyApolloClient } from '@zeny/api-client';
import * as SecureStore from 'expo-secure-store';
import { runtimeConfig } from '@/lib/config/runtime';

const ACCESS_TOKEN_KEY = 'zeny_demo_access_token';
const REFRESH_TOKEN_KEY = 'zeny_demo_refresh_token';

let accessTokenMemory: string | null = null;

export function getAccessToken(): string | null {
  return accessTokenMemory;
}

export function setAccessToken(token: string | null): void {
  accessTokenMemory = token;
}

export async function getRefreshToken(): Promise<string | null> {
  return SecureStore.getItemAsync(REFRESH_TOKEN_KEY);
}

export async function persistTokens(accessToken: string, refreshToken: string): Promise<void> {
  setAccessToken(accessToken);
  await SecureStore.setItemAsync(ACCESS_TOKEN_KEY, accessToken);
  await SecureStore.setItemAsync(REFRESH_TOKEN_KEY, refreshToken);
}

export async function clearTokens(): Promise<void> {
  setAccessToken(null);
  await SecureStore.deleteItemAsync(ACCESS_TOKEN_KEY);
  await SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY);
}

export async function hydrateAccessToken(): Promise<string | null> {
  const stored = await SecureStore.getItemAsync(ACCESS_TOKEN_KEY);
  setAccessToken(stored);
  return stored;
}

async function refreshAccessToken(): Promise<string> {
  const refreshToken = await getRefreshToken();
  if (!refreshToken) throw new Error('No refresh token available');

  const response = await fetch(runtimeConfig.graphqlUrl, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      query: `mutation RefreshToken($refreshToken: String!) {
        refreshToken(refreshToken: $refreshToken) {
          accessToken
          refreshToken
        }
      }`,
      variables: { refreshToken },
    }),
  });
  const json = await response.json();
  const tokens = json?.data?.refreshToken;
  if (!tokens?.accessToken || !tokens?.refreshToken) {
    await clearTokens();
    throw new Error('Refresh token rejected');
  }
  await persistTokens(tokens.accessToken, tokens.refreshToken);
  return tokens.accessToken;
}

export const apolloClient = createZenyApolloClient({
  graphqlUrl: runtimeConfig.graphqlUrl,
  getAccessToken,
  setAccessToken,
  refreshAccessToken,
  // Mobile keeps the refresh token in SecureStore (not a web cookie), so the
  // shared refresh link must attempt a silent refresh on UNAUTHENTICATED.
  refreshOnBearerUnauthenticated: true,
  onUnauthorized: () => {
    void clearTokens();
  },
});
