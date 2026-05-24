import {
  ApolloClient,
  ApolloLink,
  HttpLink,
  InMemoryCache,
  Observable,
  from,
} from '@apollo/client';
import { setAuthToken } from '@zeny/api-client';

type AnyResponse = any;

/**
 * Normalises the API URL so that the GraphQL endpoint is always correct
 * regardless of whether NEXT_PUBLIC_API_URL already includes /graphql.
 *
 * Examples:
 *   http://localhost:4000          → http://localhost:4000/graphql
 *   http://localhost:4000/graphql  → http://localhost:4000/graphql  (no double /graphql)
 */
function normalizeGraphqlUrl(rawUrl?: string): string {
  if (!rawUrl?.trim()) {
    return 'http://localhost:4000/graphql';
  }
  const trimmed = rawUrl.trim().replace(/\/+$/, '');
  return trimmed.endsWith('/graphql') ? trimmed : `${trimmed}/graphql`;
}

const graphqlUrl = normalizeGraphqlUrl(process.env.NEXT_PUBLIC_API_URL);

/**
 * Custom fetch wrapper that prevents AbortError from becoming an unhandled
 * promise rejection. When Apollo's HttpLink calls controller.abort() during
 * observable cleanup (sub.unsubscribe()), the fetch Promise rejects with
 * AbortError. Without this catch, Next.js reports it as an unhandled rejection.
 * We return a never-resolving Promise for AbortErrors so Apollo can clean up
 * silently — all other errors still propagate normally.
 */
function fetchWithAbortGuard(
  input: RequestInfo | URL,
  init?: RequestInit,
): Promise<Response> {
  return fetch(input, init).catch((err: unknown) => {
    if (err instanceof Error && err.name === 'AbortError') {
      return new Promise<Response>(() => {}); // silent cleanup
    }
    throw err;
  });
}

const httpLink = new HttpLink({ uri: graphqlUrl, fetch: fetchWithAbortGuard });

// Auth link — reads token from module-level variable (set by AuthProvider)
let currentAccessToken: string | null = null;

export function setBackofficeAccessToken(token: string | null): void {
  currentAccessToken = token;
  setAuthToken(token); // also update the shared api-client token
}

const authLink = new ApolloLink((operation, forward) => {
  if (currentAccessToken) {
    operation.setContext(({ headers = {} }: { headers: Record<string, string> }) => ({
      headers: {
        ...headers,
        authorization: `Bearer ${currentAccessToken}`,
      },
    }));
  }
  return forward(operation);
});

/**
 * Refresh link — intercepts UNAUTHENTICATED errors, calls /api/auth/refresh
 * (reads the httpOnly refresh token cookie), updates the in-memory token,
 * and retries the original operation.
 *
 * Uses an `cancelled` flag to guard all observer callbacks after the
 * component unmounts, preventing AbortError: signal is aborted without reason.
 */
const refreshLink = new ApolloLink((operation, forward) => {
  return new Observable((observer) => {
    let cancelled = false;
    let retrySub: { unsubscribe: () => void } | null = null;

    const sub = forward(operation).subscribe({
      next: async (response: AnyResponse) => {
        const isUnauthenticated = response.errors?.some(
          (e: AnyResponse) =>
            e.extensions?.['code'] === 'UNAUTHENTICATED' ||
            e.message === 'Unauthorized',
        );

        if (!isUnauthenticated || operation.operationName === 'RefreshToken') {
          if (!cancelled) { observer.next(response); observer.complete(); }
          return;
        }

        try {
          const res = await fetch('/api/auth/refresh', { method: 'POST' });
          if (!res.ok) throw new Error('Refresh failed');

          const data = (await res.json()) as { accessToken: string };
          setBackofficeAccessToken(data.accessToken);

          operation.setContext(({ headers = {} }: { headers: Record<string, string> }) => ({
            headers: {
              ...headers,
              authorization: `Bearer ${data.accessToken}`,
            },
          }));

          if (cancelled) return;
          retrySub = forward(operation).subscribe({
            next: (r) => { if (!cancelled) observer.next(r); },
            error: (e) => { if (!cancelled) observer.error(e); },
            complete: () => { if (!cancelled) observer.complete(); },
          });
        } catch {
          if (!cancelled) { observer.next(response); observer.complete(); }
        }
      },
      error: (e) => { if (!cancelled) observer.error(e); },
      complete: () => { /* next already calls complete for non-auth responses */ },
    });

    return () => {
      cancelled = true;
      sub.unsubscribe();
      retrySub?.unsubscribe();
    };
  });
});

export const backofficeApolloClient = new ApolloClient({
  link: from([refreshLink, authLink, httpLink]),
  cache: new InMemoryCache({
    typePolicies: {
      // Merge paginated connections so load-more appends instead of replacing.
      // This avoids duplicate keys caused by updateQuery + cache-and-network.
      UsersConnection: {
        fields: {
          edges: {
            keyArgs: ['search'],
            merge(existing = [], incoming: unknown[]) {
              return [...existing, ...incoming];
            },
          },
        },
      },
      EventsConnection: {
        fields: {
          edges: {
            keyArgs: ['search', 'visibility'],
            merge(existing = [], incoming: unknown[]) {
              return [...existing, ...incoming];
            },
          },
        },
      },
    },
  }),
  defaultOptions: {
    watchQuery: {
      fetchPolicy: 'cache-and-network',
    },
  },
});
