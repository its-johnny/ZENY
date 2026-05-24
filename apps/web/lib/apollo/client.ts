import {
  ApolloClient,
  ApolloLink,
  HttpLink,
  InMemoryCache,
  Observable,
  from,
} from '@apollo/client';
import { setAuthToken } from '@zeny/api-client';
import { fetchRefresh } from '@/lib/auth/refresh-lock';

type AnyResponse = any;

/**
 * Normalises the API URL so that the GraphQL endpoint is always correct
 * regardless of whether NEXT_PUBLIC_API_URL already includes /graphql.
 */
function normalizeGraphqlUrl(rawUrl?: string): string {
  if (!rawUrl?.trim()) return 'http://localhost:4000/graphql';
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

const httpLink = new HttpLink({
  uri: graphqlUrl,
  fetch: fetchWithAbortGuard,
});

// Auth link — reads token from module-level variable (set by AuthProvider)
let currentAccessToken: string | null = null;

export function setWebAccessToken(token: string | null): void {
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
 * Refresh link — intercepts UNAUTHENTICATED errors in the response, calls
 * /api/auth/refresh (which reads the httpOnly refresh token cookie), updates
 * the in-memory token, and retries the original operation.
 *
 * IMPORTANT: for non-UNAUTHENTICATED responses we must call both
 * observer.next() AND observer.complete() so Apollo's pipeline correctly
 * routes GraphQL errors to mutation/query onError callbacks.
 */
const refreshLink = new ApolloLink((operation, forward) => {
  return new Observable((observer) => {
    let sub: { unsubscribe: () => void } | null = null;
    let retrySub: { unsubscribe: () => void } | null = null;
    let cancelled = false;

    const retryWithAccessToken = (accessToken: string) => {
      operation.setContext(({ headers = {} }: { headers: Record<string, string> }) => ({
        headers: {
          ...headers,
          authorization: `Bearer ${accessToken}`,
        },
      }));

      if (cancelled) return;
      retrySub = forward(operation).subscribe({
        next: (r) => { if (!cancelled) observer.next(r); },
        error: (e) => { if (!cancelled) observer.error(e); },
        complete: () => { if (!cancelled) observer.complete(); },
      });
    };

    const start = async () => {
      if (!currentAccessToken && operation.operationName !== 'RefreshToken') {
        try {
          const data = await fetchRefresh();
          setWebAccessToken(data.accessToken);
        } catch {
          // No refresh cookie or expired session: continue anonymously and let
          // protected resolvers return their normal auth errors.
        }
      }

      if (cancelled) return;

      const tokenAtStart = currentAccessToken;

      sub = forward(operation).subscribe({
        next: async (response: AnyResponse) => {
          const isUnauthenticated = response.errors?.some((e: AnyResponse) => {
            const code = (e.extensions?.['code'] as string | undefined)?.toLowerCase();
            const msg = e.message?.toLowerCase();
            return (
              code === 'unauthenticated' ||
              msg === 'unauthenticated' ||
              msg === 'unauthorized'
            );
          });

          // Pass through if no auth error, or if this IS the refresh call (avoid loop)
          if (!isUnauthenticated || operation.operationName === 'RefreshToken') {
            observer.next(response);
            observer.complete();
            return;
          }

          try {
            if (tokenAtStart === null && currentAccessToken) {
              retryWithAccessToken(currentAccessToken);
              return;
            }

            const data = await fetchRefresh();
            setWebAccessToken(data.accessToken);
            retryWithAccessToken(data.accessToken);
          } catch {
            // Refresh failed — pass the original unauthenticated response through
            // so the UI can react (AuthProvider will clear the session)
            observer.next(response);
            observer.complete();
          }
        },
        error: observer.error.bind(observer),
        complete: () => {
          // complete is called by the inner link after next — don't double-complete
        },
      });
    };

    void start();

    return () => {
      cancelled = true;
      sub?.unsubscribe();
      retrySub?.unsubscribe();
    };
  });
});

export const webApolloClient = new ApolloClient({
  link: from([refreshLink, authLink, httpLink]),
  cache: new InMemoryCache(),
  defaultOptions: {
    watchQuery: {
      fetchPolicy: 'cache-and-network',
    },
  },
});
