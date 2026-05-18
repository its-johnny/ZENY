import { describe, it, expect, jest, beforeEach } from '@jest/globals';
import React from 'react';
import { render, screen } from '@testing-library/react-native';

// Mock expo-router
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn() },
  useRouter: () => ({ push: jest.fn(), replace: jest.fn(), back: jest.fn() }),
  useLocalSearchParams: () => ({}),
  Link: ({ children }: { children: React.ReactNode }) => children,
}));

// Mock react-i18next
jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
    i18n: { language: 'es', changeLanguage: jest.fn() },
  }),
}));

// Mock Apollo useQuery to avoid React 19 act() AggregateError with async operations
const mockUseQuery = jest.fn<() => any>();
jest.mock('@apollo/client/react', () => ({
  useQuery: () => mockUseQuery(),
}));

// Mock Skeleton to avoid Animated.loop triggering React 19 act() AggregateError
jest.mock('../../components/Skeleton', () => ({
  EventCardSkeleton: () => null,
  Skeleton: () => null,
  ProfileSkeleton: () => null,
}));

import HomeScreen from '../../app/(tabs)/index';

describe('HomeScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders loading state with heading', () => {
    mockUseQuery.mockReturnValue({
      data: undefined,
      loading: true,
      refetch: jest.fn(),
      networkStatus: 1,
      fetchMore: jest.fn(),
    });

    render(<HomeScreen />);
    expect(screen.getByText('events.upcoming')).toBeTruthy();
  });

  it('renders event title after data loads', () => {
    mockUseQuery.mockReturnValue({
      data: {
        events: {
          edges: [
            {
              node: {
                id: '1',
                title: 'Festival de Verano',
                startDate: '2026-07-15T20:00:00Z',
                venue: { name: 'Palau Sant Jordi', address: 'Barcelona' },
              },
              cursor: 'cursor-0',
            },
          ],
          pageInfo: { hasNextPage: false, endCursor: null },
        },
      },
      loading: false,
      refetch: jest.fn(),
      networkStatus: 7,
      fetchMore: jest.fn(),
    });

    render(<HomeScreen />);
    expect(screen.getByText('Festival de Verano')).toBeTruthy();
    expect(screen.getByText('Palau Sant Jordi')).toBeTruthy();
  });

  it('renders empty state when no events', () => {
    mockUseQuery.mockReturnValue({
      data: { events: { edges: [], pageInfo: { hasNextPage: false, endCursor: null } } },
      loading: false,
      refetch: jest.fn(),
      networkStatus: 7,
      fetchMore: jest.fn(),
    });

    render(<HomeScreen />);
    expect(screen.getByText('events.noEvents')).toBeTruthy();
  });
});
