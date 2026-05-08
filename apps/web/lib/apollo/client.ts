import {
  ApolloClient,
  ApolloLink,
  HttpLink,
  InMemoryCache,
  Observable,
  from,
} from '@apollo/client';
import { setAuthToken } from '@zeny/api-client';

const httpLink = new HttpLink({
  uri: process.env.NEXT_PUBLIC_API_URL
    ? `${process.env.NEXT_PUBLIC_API_URL}/graphql`
    : 'http://localhost:4000/graphql',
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
    const sub = forward(operation).subscribe({
      next: async (response) => {
        const isUnauthenticated = response.errors?.some(
          (e) =>
            e.extensions?.['code'] === 'UNAUTHENTICATED' ||
            e.message === 'Unauthorized',
        );

        // Pass through if no auth error, or if this IS the refresh call (avoid loop)
        if (!isUnauthenticated || operation.operationName === 'RefreshToken') {
          observer.next(response);
          observer.complete();
          return;
        }

        try {
          const res = await fetch('/api/auth/refresh', { method: 'POST' });
          if (!res.ok) throw new Error('Refresh failed');

          const data = (await res.json()) as { accessToken: string };
          setWebAccessToken(data.accessToken);

          // Retry the original operation with the new token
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

    return () => sub.unsubscribe();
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
