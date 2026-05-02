import React from 'react';
import { render, screen } from '@testing-library/react-native';
import { MockedProvider } from '@apollo/client/testing';
import { EVENTS_QUERY } from '@zeny/api-client';
import HomeScreen from '../../app/(tabs)/index';

const mockEvents = [
  {
    id: '1',
    title: 'Festival de Verano',
    startDate: '2026-07-15T20:00:00Z',
    venue: { name: 'Palau Sant Jordi', address: 'Passeig Olímpic 5-7, Barcelona' },
  },
];

const mocks = [
  {
    request: {
      query: EVENTS_QUERY,
      variables: { first: 20 },
    },
    result: {
      data: {
        events: {
          edges: mockEvents.map((event, idx) => ({
            node: event,
            cursor: `cursor-${idx}`,
          })),
          pageInfo: {
            hasNextPage: false,
            endCursor: null,
          },
        },
      },
    },
  },
];

describe('HomeScreen', () => {
  it('renders loading state initially', () => {
    render(
      <MockedProvider mocks={mocks} addTypename={false}>
        <HomeScreen />
      </MockedProvider>
    );
    expect(screen.getByTestId('loading')).toBeTruthy();
  });

  it('renders event listings after load', async () => {
    render(
      <MockedProvider mocks={mocks} addTypename={false}>
        <HomeScreen />
      </MockedProvider>
    );
    expect(await screen.findByText('Festival de Verano')).toBeTruthy();
    expect(screen.getByText('Palau Sant Jordi')).toBeTruthy();
  });
});
