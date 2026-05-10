'use client';

import { ApolloProvider } from '@apollo/client/react';
import { webApolloClient } from './client';

export function ApolloClientProvider({ children }: { children: React.ReactNode }) {
  return <ApolloProvider client={webApolloClient}>{children}</ApolloProvider>;
}
