import {
  ApolloClient,
  ApolloLink,
  HttpLink,
  InMemoryCache,
  Observable,
  from,
  TypePolicies,
} from '@apollo/client';
import { zenyCachePolicies } from './cache-policies';

export interface ZenyApolloClientConfig {
  graphqlUrl: string;
  getAccessToken: () => string | null;
  setAccessToken: (token: string | null) => void;
  refreshAccessToken: () => Promise<string>;
  /** When set, refreshLink waits before attempting silent refresh (avoids duplicate refresh calls). */
  waitForAuthBootstrap?: () => Promise<unknown>;
  onUnauthorized?: () => void;
  cachePolicies?: TypePolicies;
}

/**
 * Normalises the API URL so that the GraphQL endpoint is always correct
 * regardless of whether NEXT_PUBLIC_API_URL already includes /graphql.
 */
export function normalizeGraphqlUrl(rawUrl?: string): string {
  if (!rawUrl?.trim()) return 'http://localhost:4000/graphql';
  const trimmed = rawUrl.trim().replace(/\/+$/, '');
  return trimmed.endsWith('/graphql') ? trimmed : `${trimmed}/graphql`;
}

/**
 * Custom fetch wrapper that prevents AbortError from becoming an unhandled
 * promise rejection. When Apollo's HttpLink calls controller.abort() during
 * observable cleanup (sub.unsubscribe()), the fetch Promise rejects with
 * AbortError. Without this catch, Next.js reports it as an unhandled rejection.
 * We return a never-resolving Promise for AbortErrors so Apollo can clean up
 * silently — all other errors still propagate normally.
 */
export function fetchWithAbortGuard(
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

export function createZenyApolloClient(config: ZenyApolloClientConfig): ApolloClient {
  const normalizedUrl = normalizeGraphqlUrl(config.graphqlUrl);

  const httpLink = new HttpLink({
    uri: normalizedUrl,
    fetch: fetchWithAbortGuard,
  });

  const authLink = new ApolloLink((operation, forward) => {
    const token = config.getAccessToken();
    if (token) {
      operation.setContext(({ headers = {} }: { headers: Record<string, string> }) => ({
        headers: {
          ...headers,
          authorization: `Bearer ${token}`,
        },
      }));
    }
    return forward(operation);
  });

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
        if (config.waitForAuthBootstrap) {
          await config.waitForAuthBootstrap();
        }

        const currentToken = config.getAccessToken();
        if (!currentToken && operation.operationName !== 'RefreshToken') {
          try {
            const newToken = await config.refreshAccessToken();
            config.setAccessToken(newToken);
          } catch {
            // No refresh cookie or expired session: continue anonymously
          }
        }

        if (cancelled) return;

        const tokenAtStart = config.getAccessToken();

        sub = forward(operation).subscribe({
          next: async (response: any) => {
            const isUnauthenticated = response.errors?.some((e: any) => {
              const code = (e.extensions?.['code'] as string | undefined)?.toLowerCase();
              const msg = e.message?.toLowerCase();
              return (
                code === 'unauthenticated' ||
                msg === 'unauthenticated' ||
                msg === 'unauthorized'
              );
            });

            if (!isUnauthenticated || operation.operationName === 'RefreshToken') {
              observer.next(response);
              observer.complete();
              return;
            }

            try {
              const tokenNow = config.getAccessToken();
              if (tokenAtStart === null && tokenNow) {
                retryWithAccessToken(tokenNow);
                return;
              }

              const newToken = await config.refreshAccessToken();
              config.setAccessToken(newToken);
              retryWithAccessToken(newToken);
            } catch {
              if (config.onUnauthorized) {
                config.onUnauthorized();
              }
              observer.next(response);
              observer.complete();
            }
          },
          error: (e) => { if (!cancelled) observer.error(e); },
          complete: () => {
            // completed by inner link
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

  const mergedTypePolicies = {
    ...zenyCachePolicies,
    ...config.cachePolicies,
  };

  return new ApolloClient({
    link: from([refreshLink, authLink, httpLink]),
    cache: new InMemoryCache({
      typePolicies: mergedTypePolicies,
    }),
    defaultOptions: {
      watchQuery: {
        fetchPolicy: 'cache-and-network',
      },
    },
  });
}
