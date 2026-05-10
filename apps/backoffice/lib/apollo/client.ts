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

const httpLink = new HttpLink({
  uri: process.env.NEXT_PUBLIC_API_URL
    ? `${process.env.NEXT_PUBLIC_API_URL}/graphql`
    : 'http://localhost:4000/graphql',
});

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
 */
const refreshLink = new ApolloLink((operation, forward) => {
  return new Observable((observer) => {
    const sub = forward(operation).subscribe({
      next: async (response: AnyResponse) => {
        const isUnauthenticated = response.errors?.some(
          (e: AnyResponse) =>
            e.extensions?.['code'] === 'UNAUTHENTICATED' ||
            e.message === 'Unauthorized',
        );

        if (!isUnauthenticated || operation.operationName === 'RefreshToken') {
          observer.next(response);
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

          forward(operation).subscribe({
            next: observer.next.bind(observer),
            error: observer.error.bind(observer),
            complete: observer.complete.bind(observer),
          });
        } catch {
          observer.next(response);
        }
      },
      error: observer.error.bind(observer),
      complete: observer.complete.bind(observer),
    });

    return () => sub.unsubscribe();
  });
});

export const backofficeApolloClient = new ApolloClient({
  link: from([refreshLink, authLink, httpLink]),
  cache: new InMemoryCache(),
  defaultOptions: {
    watchQuery: {
      fetchPolicy: 'cache-and-network',
    },
  },
});
