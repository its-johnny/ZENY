import { ApolloProvider } from '@apollo/client/react';
import { apolloClient } from './client';

interface Props {
  children: React.ReactNode;
}

export function ApolloClientProvider({ children }: Props) {
  return <ApolloProvider client={apolloClient}>{children}</ApolloProvider>;
}
