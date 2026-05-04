import { describe, it, expect } from '@jest/globals';
import React from 'react';
import { render, screen, waitFor } from '@testing-library/react-native';
import { MockedProvider } from '@apollo/client/testing';
import { EVENTS_QUERY } from '@zeny/api-client';
import HomeScreen from '../../app/(tabs)/index';

// Full mock matching every field in EVENTS_QUERY to avoid Apollo cache errors
const mockEvent = {
  __typename: 'Event',
  id: '1',
  title: 'Festival de Verano',
  description: 'Un gran festival',
  category: 'Music',
  tags: ['festival', 'outdoor'],
  startDate: '2026-07-15T20:00:00Z',
  endDate: '2026-07-15T23:00:00Z',
  visibility: 'published',
  company: { __typename: 'Company', id: 'c1', name: 'ACME Events', logoUrl: null },
  venue: {
    __typename: 'Venue',
    id: 'v1',
    name: 'Palau Sant Jordi',
    address: 'Passeig Ol\u00edmpic 5-7, Barcelona',
  },
};

const mocks = [
  {
    request: { query: EVENTS_QUERY, variables: { first: 20 } },
    result: {
      data: {
        events: {
          __typename: 'EventConnection',
          edges: [{ __typename: 'EventEdge', node: mockEvent, cursor: 'cursor-0' }],
          pageInfo: { __typename: 'PageInfo', hasNextPage: false, endCursor: null },
        },
      },
    },
  },
];

describe('HomeScreen', () => {
  it('renders loading state initially', () => {
    render(
      <MockedProvider mocks={mocks}>
        <HomeScreen />
      </MockedProvider>
    );
    expect(screen.getByTestId('loading')).toBeTruthy();
  });

  it('renders event title after data loads', async () => {
    render(
      <MockedProvider mocks={mocks}>
        <HomeScreen />
      </MockedProvider>
    );
    await waitFor(
      () => expect(screen.getByText('Festival de Verano')).toBeTruthy(),
      { timeout: 10000 }
    );
  });
});
