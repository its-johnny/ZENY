/**
 * Apollo Client for the manager app.
 * Auth link reads the access token from SecureStore on every request.
 * Refresh link intercepts UNAUTHENTICATED errors, calls REFRESH_TOKEN_MUTATION,
 * updates SecureStore, and retries the original operation.
 * API URL is read from EXPO_PUBLIC_API_URL env var (never hardcoded).
 */
import {
  ApolloClient,
  ApolloLink,
  HttpLink,
  InMemoryCache,
  Observable,
  from,
} from '@apollo/client';

import * as SecureStore from 'expo-secure-store';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyResponse = any;

const ACCESS_TOKEN_KEY = 'zeny_manager_access_token';
const REFRESH_TOKEN_KEY = 'zeny_manager_refresh_token';

const httpLink = new HttpLink({
  uri: process.env.EXPO_PUBLIC_API_URL
    ? `${process.env.EXPO_PUBLIC_API_URL}/graphql`
    : 'http://localhost:4000/graphql',
});

/** Attach Bearer token to every request. */
const authLink = new ApolloLink((operation, forward) => {
  return new Observable((observer) => {
    SecureStore.getItemAsync(ACCESS_TOKEN_KEY).then((token) => {
      operation.setContext(({ headers = {} }: { headers: Record<string, string> }) => ({
        headers: {
          ...headers,
          ...(token ? { authorization: `Bearer ${token}` } : {}),
        },
      }));

      forward(operation).subscribe({
        next: observer.next.bind(observer),
        error: observer.error.bind(observer),
        complete: observer.complete.bind(observer),
      });
    });
  });
});

/**
 * Refresh link — intercepts UNAUTHENTICATED errors, attempts token refresh
 * via a direct fetch (avoids circular Apollo dependency), updates SecureStore,
 * then retries the original operation with the new access token.
 * On refresh failure, clears both tokens so root layout redirects to login.
 */
const refreshLink = new ApolloLink((operation, forward) => {
  return new Observable((observer) => {
    const sub = forward(operation).subscribe({
      next: async (response: AnyResponse) => {
        const isUnauthenticated = response.errors?.some(
          (e: AnyResponse) => e.extensions?.code === 'UNAUTHENTICATED',
        );

        // Pass through if no auth error, or if this IS the refresh call (avoid loop)
        if (!isUnauthenticated || operation.operationName === 'RefreshToken') {
          observer.next(response);
          return;
        }

        try {
          const storedRefreshToken = await SecureStore.getItemAsync(REFRESH_TOKEN_KEY);
          if (!storedRefreshToken) {
            await SecureStore.deleteItemAsync(ACCESS_TOKEN_KEY);
            observer.next(response);
            return;
          }

          const apiUrl = process.env.EXPO_PUBLIC_API_URL
            ? `${process.env.EXPO_PUBLIC_API_URL}/graphql`
            : 'http://localhost:4000/graphql';

          const res = await fetch(apiUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              query: `mutation RefreshToken($refreshToken: String!) {
                refreshToken(refreshToken: $refreshToken) {
                  accessToken
                  refreshToken
                }
              }`,
              variables: { refreshToken: storedRefreshToken },
            }),
          });

          const json = await res.json();
          const newTokens = json?.data?.refreshToken;

          if (!newTokens?.accessToken) {
            // Refresh token expired — clear storage, root layout will redirect to login
            await SecureStore.deleteItemAsync(ACCESS_TOKEN_KEY);
            await SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY);
            observer.next(response);
            return;
          }

          await SecureStore.setItemAsync(ACCESS_TOKEN_KEY, newTokens.accessToken);
          await SecureStore.setItemAsync(REFRESH_TOKEN_KEY, newTokens.refreshToken);

          // Retry original operation with the new access token
          operation.setContext(({ headers = {} }: { headers: Record<string, string> }) => ({
            headers: {
              ...headers,
              authorization: `Bearer ${newTokens.accessToken}`,
            },
          }));

          forward(operation).subscribe({
            next: observer.next.bind(observer),
            error: observer.error.bind(observer),
            complete: observer.complete.bind(observer),
          });
        } catch {
          // Network error during refresh — pass original response through
          observer.next(response);
        }
      },
      error: observer.error.bind(observer),
      complete: observer.complete.bind(observer),
    });

    return () => sub.unsubscribe();
  });
});

export const apolloClient = new ApolloClient({
  link: from([refreshLink, authLink, httpLink]),
  cache: new InMemoryCache(),
  defaultOptions: {
    watchQuery: { fetchPolicy: 'cache-and-network' },
  },
});
