import { ApolloClient, ApolloLink, HttpLink, InMemoryCache, Observable, from } from '@apollo/client';
import * as SecureStore from 'expo-secure-store';

const ACCESS_TOKEN_KEY = 'zeny_access_token';
const REFRESH_TOKEN_KEY = 'zeny_refresh_token';

const httpLink = new HttpLink({
  uri: process.env.EXPO_PUBLIC_API_URL
    ? `${process.env.EXPO_PUBLIC_API_URL}/graphql`
    : 'http://localhost:4000/graphql',
});

const authLink = new ApolloLink((operation, forward) => {
  return new Observable((observer) => {
    SecureStore.getItemAsync(ACCESS_TOKEN_KEY).then((token) => {
      operation.setContext(({ headers = {} }) => ({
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

const refreshLink = new ApolloLink((operation, forward) => {
  return forward(operation).map((response) => {
    const context = operation.getContext();
    const { errors } = response;

    if (errors?.some((e) => e.extensions?.code === 'UNAUTHENTICATED')) {
      SecureStore.getItemAsync(REFRESH_TOKEN_KEY).then(async (refreshToken) => {
        if (!refreshToken) return;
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
