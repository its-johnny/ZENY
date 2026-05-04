'use client';

import { ApolloProvider } from '@apollo/client';
import { backofficeApolloClient } from './client';

export function ApolloClientProvider({ children }: { children: React.ReactNode }) {
  return <ApolloProvider client={backofficeApolloClient}>{children}</ApolloProvider>;
}
