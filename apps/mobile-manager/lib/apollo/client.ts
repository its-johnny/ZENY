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

type AnyResponse = any;

const ACCESS_TOKEN_KEY = 'zeny_manager_access_token';
const REFRESH_TOKEN_KEY = 'zeny_manager_refresh_token';

function normalizeGraphqlUrl(rawUrl?: string): string {
  if (!rawUrl?.trim()) {
    return 'http://localhost:4000/graphql';
  }

  const trimmed = rawUrl.trim().replace(/\/+$/, '');
  return trimmed.endsWith('/graphql') ? trimmed : `${trimmed}/graphql`;
}

const graphqlUrl = normalizeGraphqlUrl(process.env.EXPO_PUBLIC_API_URL);

/**
 * Custom fetch wrapper that prevents AbortError from becoming an unhandled
 * promise rejection when Apollo's HttpLink calls controller.abort() during
 * observable cleanup. Returns a never-resolving Promise for AbortErrors so
 * Apollo can clean up silently; all other errors still propagate normally.
 */
function fetchWithAbortGuard(
  input: RequestInfo | URL,
  init?: RequestInit,
): Promise<Response> {
  return fetch(input, init).catch((err: unknown) => {
    if (err instanceof Error && err.name === 'AbortError') {
      return new Promise<Response>(() => {});
    }
    throw err;
  });
}

const httpLink = new HttpLink({
  uri: graphqlUrl,
  fetch: fetchWithAbortGuard,
});

/** Attach Bearer token to every request. */
const authLink = new ApolloLink((operation, forward) => {
  return new Observable((observer) => {
    SecureStore.getItemAsync(ACCESS_TOKEN_KEY)
      .then((token) => {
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
      })
      .catch((e) => observer.error(e));
  });
});

/**
 * Refresh link — intercepts UNAUTHENTICATED errors, attempts token refresh
 * via a direct fetch (avoids circular Apollo dependency), updates SecureStore,
 * then retries the original operation with the new access token.
 *
 * Uses an `active` flag to prevent calling a torn-down observer after the
 * component unmounts, which was causing AbortError: signal is aborted without reason.
 */
const refreshLink = new ApolloLink((operation, forward) => {
  return new Observable((observer) => {
    let active = true;
    let retrySub: { unsubscribe: () => void } | null = null;

    const sub = forward(operation).subscribe({
      next: async (response: AnyResponse) => {
        const isUnauthenticated = response.errors?.some(
          (e: AnyResponse) => e.extensions?.code === 'UNAUTHENTICATED',
        );

        // Pass through if no auth error, or if this IS the refresh call (avoid loop)
        if (!isUnauthenticated || operation.operationName === 'RefreshToken') {
          if (active) { observer.next(response); observer.complete(); }
          return;
        }

        try {
          const storedRefreshToken = await SecureStore.getItemAsync(REFRESH_TOKEN_KEY);
          if (!storedRefreshToken) {
            await SecureStore.deleteItemAsync(ACCESS_TOKEN_KEY);
            if (active) { observer.next(response); observer.complete(); }
            return;
          }

          const res = await fetch(graphqlUrl, {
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
            if (active) { observer.next(response); observer.complete(); }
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

          if (!active) return;
          retrySub = forward(operation).subscribe({
            next: (r) => { if (active) observer.next(r); },
            error: (e) => { if (active) observer.error(e); },
            complete: () => { if (active) observer.complete(); },
          });
        } catch {
          // Network error during refresh — pass original response through
          if (active) { observer.next(response); observer.complete(); }
        }
      },
      error: (e) => { if (active) observer.error(e); },
      complete: () => { /* next already calls complete for non-auth responses */ },
    });

    return () => {
      active = false;
      sub.unsubscribe();
      retrySub?.unsubscribe();
    };
  });
});

export const apolloClient = new ApolloClient({
  link: from([refreshLink, authLink, httpLink]),
  cache: new InMemoryCache(),
  defaultOptions: {
    watchQuery: { fetchPolicy: 'cache-and-network' },
  },
});
