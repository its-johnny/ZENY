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
  waitForAuthBootstrap?: () => Promise<'authenticated' | 'anonymous' | void>;
  /** True only when the HttpOnly `zeny_refresh_token` cookie exists (not backoffice). */
  hasWebRefreshCookie?: () => boolean;
  /**
   * Mobile clients keep the refresh token in secure storage rather than an
   * HttpOnly cookie. When true, the refresh link will attempt a silent refresh
   * via `refreshAccessToken` on UNAUTHENTICATED responses (and pre-emptively
   * when no access token is in memory), instead of relying on a web cookie.
   */
  refreshOnBearerUnauthenticated?: boolean;
  onUnauthorized?: () => void;
  cachePolicies?: TypePolicies;
  /** Merged into every GraphQL request (e.g. a mobile app User-Agent). */
  defaultHeaders?: Record<string, string>;
  /** Optional fetch override (e.g. mobile debug wrapper). */
  fetch?: typeof fetch;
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
function isAbortLikeError(error: unknown): boolean {
  if (!(error instanceof Error)) {
    return false;
  }

  const normalized = error.message.toLowerCase();
  return (
    error.name === 'AbortError' ||
    normalized.includes('user aborted') ||
    normalized.includes('aborted')
  );
}

export function fetchWithAbortGuard(
  input: RequestInfo | URL,
  init?: RequestInit,
): Promise<Response> {
  return fetch(input, init).catch((err: unknown) => {
    if (isAbortLikeError(err)) {
      return new Promise<Response>(() => {}); // silent cleanup
    }
    throw err;
  });
}

export function createZenyApolloClient(config: ZenyApolloClientConfig): ApolloClient {
  const normalizedUrl = normalizeGraphqlUrl(config.graphqlUrl);

  const httpLink = new HttpLink({
    uri: normalizedUrl,
    fetch: config.fetch ?? fetchWithAbortGuard,
  });

  const defaultHeaders = config.defaultHeaders ?? {};

  const headersLink = new ApolloLink((operation, forward) => {
    operation.setContext(({ headers = {} }: { headers: Record<string, string> }) => ({
      headers: {
        ...defaultHeaders,
        ...headers,
      },
    }));
    return forward(operation);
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
          error: (e) => {
            if (cancelled || isAbortLikeError(e)) {
              if (!cancelled) observer.complete();
              return;
            }
            observer.error(e);
          },
          complete: () => { if (!cancelled) observer.complete(); },
        });
      };

      const start = async () => {
        let session: 'authenticated' | 'anonymous' | void = undefined;
        if (config.waitForAuthBootstrap) {
          session = await config.waitForAuthBootstrap();
        }

        const currentToken = config.getAccessToken();
        const canUseWebRefresh =
          (config.hasWebRefreshCookie?.() ?? false) ||
          (config.refreshOnBearerUnauthenticated ?? false);

        if (
          canUseWebRefresh &&
          !currentToken &&
          operation.operationName !== 'RefreshToken'
        ) {
          try {
            const newToken = await config.refreshAccessToken();
            config.setAccessToken(newToken);
          } catch {
            // No valid web refresh session: continue anonymously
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

            if (!canUseWebRefresh || (session === 'anonymous' && !config.getAccessToken())) {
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
          error: (e) => {
            if (cancelled || isAbortLikeError(e)) {
              if (!cancelled) observer.complete();
              return;
            }
            observer.error(e);
          },
          complete: () => {
            // completed by inner link
          },
        });
      };

      void start().catch((error: unknown) => {
        if (cancelled || isAbortLikeError(error)) {
          if (!cancelled) observer.complete();
          return;
        }
        observer.error(error);
      });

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
    link: from([refreshLink, authLink, headersLink, httpLink]),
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
