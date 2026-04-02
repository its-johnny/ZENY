import {
  ApolloClient,
  InMemoryCache,
  createHttpLink,
  from,
  ApolloLink,
  Observable,
  FetchResult,
} from '@apollo/client';
import { onError } from '@apollo/client/link/error';
import { setAuthToken } from '@zeny/api-client';

const httpLink = createHttpLink({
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

// Error link — handles 401/UNAUTHENTICATED by refreshing the token and retrying
const errorLink = onError(({ graphQLErrors, operation, forward }) => {
  if (graphQLErrors) {
    for (const err of graphQLErrors) {
      if (
        err.extensions?.['code'] === 'UNAUTHENTICATED' ||
        err.message === 'Unauthorized'
      ) {
        return new Observable<FetchResult>((observer) => {
          fetch('/api/auth/refresh', { method: 'POST' })
            .then((res) => {
              if (!res.ok) throw new Error('Refresh failed');
              return res.json();
            })
            .then((data: { accessToken: string }) => {
              setWebAccessToken(data.accessToken);
              // Retry the operation with the new token
              operation.setContext(({ headers = {} }: { headers: Record<string, string> }) => ({
                headers: {
                  ...headers,
                  authorization: `Bearer ${data.accessToken}`,
                },
              }));
              const subscriber = {
                next: observer.next.bind(observer),
                error: observer.error.bind(observer),
                complete: observer.complete.bind(observer),
              };
              forward(operation).subscribe(subscriber);
            })
            .catch((err: unknown) => {
              observer.error(err);
            });
        });
      }
    }
  }
});

export const webApolloClient = new ApolloClient({
  link: from([errorLink, authLink, httpLink]),
  cache: new InMemoryCache(),
  defaultOptions: {
    watchQuery: {
      fetchPolicy: 'cache-and-network',
    },
  },
});
