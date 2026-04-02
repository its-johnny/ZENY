import { ApolloClient, InMemoryCache, createHttpLink, from, ApolloLink } from '@apollo/client';

const httpLink = createHttpLink({
  uri: process.env['NEXT_PUBLIC_API_URL'] ?? 'http://localhost:4000/graphql',
});

/**
 * Auth link — injects the access token from wherever the consuming app stores it.
 * Consuming apps should call `setAuthToken` to configure this.
 */
let authToken: string | null = null;

export function setAuthToken(token: string | null): void {
  authToken = token;
}

const authLink = new ApolloLink((operation, forward) => {
  if (authToken) {
    operation.setContext(({ headers = {} }: { headers: Record<string, string> }) => ({
      headers: {
        ...headers,
        authorization: `Bearer ${authToken}`,
      },
    }));
  }
  return forward(operation);
});

export const apolloClient = new ApolloClient({
  link: from([authLink, httpLink]),
  cache: new InMemoryCache(),
  defaultOptions: {
    watchQuery: {
      fetchPolicy: 'cache-and-network',
    },
  },
});
