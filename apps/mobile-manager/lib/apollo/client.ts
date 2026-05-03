/**
 * Apollo Client for the manager app.
 * Auth link reads the access token from SecureStore on every request.
 * Token refresh is a known deuda técnica — same as mobile-user.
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
 * Refresh link — detects UNAUTHENTICATED errors.
 * TODO (deuda técnica): wire actual REFRESH_TOKEN_MUTATION call here.
 * Tracked in CONTEXT.md under mobile-manager known issues.
 */
const refreshLink = new ApolloLink((operation, forward) => {
  return forward(operation).map((response) => {
    const { errors } = response;

    if (errors?.some((e) => e.extensions?.code === 'UNAUTHENTICATED')) {
      SecureStore.getItemAsync(REFRESH_TOKEN_KEY).then(async (refreshToken) => {
        if (!refreshToken) return;
        // TODO: call REFRESH_TOKEN_MUTATION and update stored tokens
      });
    }

    return response;
  });
});

export const apolloClient = new ApolloClient({
  link: from([refreshLink, authLink, httpLink]),
  cache: new InMemoryCache(),
  defaultOptions: {
    watchQuery: { fetchPolicy: 'cache-and-network' },
  },
});
