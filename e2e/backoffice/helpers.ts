/**
 * Shared helpers for backoffice E2E tests.
 * Provides GraphQL route interception and auth setup utilities.
 */
import { Page } from '@playwright/test';

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

export const GRAPHQL_URL = '**/graphql';
export const REFRESH_ENDPOINT = '**/api/auth/refresh';
export const REFRESH_TOKEN_COOKIE = 'zeny_backoffice_refresh_token';

// ---------------------------------------------------------------------------
// Mock data factories
// ---------------------------------------------------------------------------

export function mockUser(overrides: Partial<MockUser> = {}): MockUser {
  return {
    id: 'user-1',
    email: 'admin@zeny.es',
    username: 'admin',
    globalRole: 'SUPERADMIN',
    verified: true,
    phone: '+34600000000',
    avatarUrl: null,
    language: 'en',
    theme: 'dark',
    notificationPreferences: { email: true, push: true },
    companyRoles: [],
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
    ...overrides,
  };
}

export interface MockUser {
  id: string;
  email: string;
  username: string;
  globalRole: string;
  verified: boolean;
  phone: string | null;
  avatarUrl: string | null;
  language: string;
  theme: string;
  notificationPreferences: { email: boolean; push: boolean };
  companyRoles: { company: { id: string; name: string }; role: string }[];
  createdAt: string;
  updatedAt: string;
}

export function mockEvent(overrides: Partial<MockEvent> = {}): MockEvent {
  return {
    id: 'event-1',
    title: 'Summer Festival 2024',
    description: 'A great summer event',
    category: 'Music',
    tags: ['music', 'outdoor'],
    startDate: '2024-07-01T18:00:00Z',
    endDate: '2024-07-01T23:00:00Z',
    visibility: 'DRAFT',
    company: { id: 'company-1', name: 'EventCo' },
    venue: { id: 'venue-1', name: 'Main Arena' },
    ticketTypes: [{ id: 'tt-1', name: 'General', price: 2500, currency: 'EUR', quantity: 100, soldCount: 10, available: 90 }],
    createdAt: '2024-01-15T00:00:00Z',
    updatedAt: '2024-01-15T00:00:00Z',
    ...overrides,
  };
}

export interface MockEvent {
  id: string;
  title: string;
  description: string;
  category: string;
  tags: string[];
  startDate: string;
  endDate: string;
  visibility: string;
  company: { id: string; name: string };
  venue: { id: string; name: string };
  ticketTypes: { id: string; name: string; price: number; currency: string; quantity: number; soldCount: number; available: number }[];
  createdAt: string;
  updatedAt: string;
}

// ---------------------------------------------------------------------------
// Auth helpers
// ---------------------------------------------------------------------------

/**
 * Sets up an authenticated session by:
 * 1. Setting the refresh token cookie
 * 2. Intercepting the /api/auth/refresh endpoint to return a valid token
 * 3. Intercepting GraphQL to handle auth-related queries
 */
export async function setupAuth(
  page: Page,
  options: { role?: string; email?: string; username?: string } = {},
) {
  const role = options.role ?? 'SUPERADMIN';
  const email = options.email ?? 'admin@zeny.es';
  const username = options.username ?? 'admin';

  // Set the refresh token cookie so the server-side layout doesn't redirect
  await page.context().addCookies([
    {
      name: REFRESH_TOKEN_COOKIE,
      value: 'mock-refresh-token',
      domain: 'localhost',
      path: '/',
      httpOnly: true,
      secure: false,
      sameSite: 'Strict',
    },
  ]);

  // Intercept the refresh endpoint to return a valid access token + user
  await page.route(REFRESH_ENDPOINT, async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        accessToken: 'mock-access-token',
        user: { id: 'user-1', email, username, globalRole: role },
      }),
    });
  });
}

// ---------------------------------------------------------------------------
// GraphQL interception helpers
// ---------------------------------------------------------------------------

interface GraphQLBody {
  operationName?: string;
  query?: string;
  variables?: Record<string, unknown>;
}

/**
 * Intercepts GraphQL requests and responds based on operation name.
 * @param page - Playwright page
 * @param handlers - Map of operation name to response data
 */
export async function mockGraphQL(
  page: Page,
  handlers: Record<string, (variables: Record<string, unknown>) => unknown>,
) {
  await page.route(GRAPHQL_URL, async (route) => {
    const request = route.request();
    let body: GraphQLBody = {};

    try {
      body = JSON.parse(request.postData() ?? '{}') as GraphQLBody;
    } catch {
      // If we can't parse, just fulfill with empty data
    }

    const operationName = body.operationName ?? '';
    const handler = handlers[operationName];

    if (handler) {
      const data = handler(body.variables ?? {});
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ data }),
      });
    } else {
      // Default: return empty data for unhandled operations
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ data: null }),
      });
    }
  });
}

/**
 * Creates a paginated response in Relay cursor format.
 */
export function paginatedResponse<T extends { id: string }>(
  items: T[],
  hasNextPage = false,
): { edges: { node: T; cursor: string }[]; pageInfo: { hasNextPage: boolean; endCursor: string | null } } {
  return {
    edges: items.map((item, i) => ({ node: item, cursor: `cursor-${i}` })),
    pageInfo: {
      hasNextPage,
      endCursor: items.length > 0 ? `cursor-${items.length - 1}` : null,
    },
  };
}
