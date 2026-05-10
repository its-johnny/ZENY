import React from 'react';
import { ApolloClient, InMemoryCache } from '@apollo/client';
import { ApolloProvider } from '@apollo/client/react';
import { MockLink } from '@apollo/client/testing';

interface MockedProviderProps {
  mocks?: any[];
  addTypename?: boolean;
  children: React.ReactNode;
}

export function MockedProvider({ mocks = [], children }: MockedProviderProps) {
  const link = new MockLink(mocks);
  const client = new ApolloClient({
    link,
    cache: new InMemoryCache(),
  });
  return <ApolloProvider client={client}>{children}</ApolloProvider>;
}
