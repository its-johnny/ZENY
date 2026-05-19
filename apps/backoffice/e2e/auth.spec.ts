import { test, expect } from '@playwright/test';

/**
 * Auth flow E2E tests.
 *
 * These tests verify the authentication and role-based access control
 * of the backoffice admin panel by intercepting the /api/auth/refresh
 * endpoint and GraphQL requests.
 */

test.describe('Auth flow', () => {
  test('unauthenticated user visiting /dashboard gets redirected to /login', async ({
    page,
  }) => {
    // Mock refresh endpoint to return 401 (no valid session)
    await page.route('**/api/auth/refresh', async (route) => {
      await route.fulfill({
        status: 401,
        json: { error: 'No refresh token' },
      });
    });

    await page.goto('/dashboard');

    // The AuthProvider should redirect to /login when refresh fails
    await expect(page).toHaveURL(/\/login/);
  });

  test('user with USER role after login gets redirected to /unauthorized', async ({
    page,
    context,
  }) => {
    // Set the refresh token cookie so the server-side layout allows rendering
    await context.addCookies([
      {
        name: 'zeny_backoffice_refresh_token',
        value: 'mock-token',
        domain: 'localhost',
        path: '/',
      },
    ]);

    // Mock refresh endpoint to return a user with USER role (not allowed)
    await page.route('**/api/auth/refresh', async (route) => {
      await route.fulfill({
        status: 200,
        json: {
          accessToken: 'mock-access-token',
          user: {
            id: 'user-1',
            email: 'regular@example.com',
            username: 'regularuser',
            globalRole: 'USER',
          },
        },
      });
    });

    // Mock GraphQL to avoid network errors
    await page.route('**/graphql', async (route) => {
      await route.fulfill({ json: { data: {} } });
    });

    await page.goto('/dashboard');

    // AuthProvider should redirect USER role to /unauthorized
    await expect(page).toHaveURL(/\/unauthorized/);
  });

  test('SUPERADMIN user can access /dashboard successfully', async ({
    page,
    context,
  }) => {
    // Set the refresh token cookie
    await context.addCookies([
      {
        name: 'zeny_backoffice_refresh_token',
        value: 'mock-token',
        domain: 'localhost',
        path: '/',
      },
    ]);

    // Mock refresh endpoint to return a SUPERADMIN user
    await page.route('**/api/auth/refresh', async (route) => {
      await route.fulfill({
        status: 200,
        json: {
          accessToken: 'mock-access-token',
          user: {
            id: 'admin-1',
            email: 'admin@example.com',
            username: 'superadmin',
            globalRole: 'SUPERADMIN',
          },
        },
      });
    });

    // Mock the dashboard GraphQL queries
    await page.route('**/graphql', async (route) => {
      await route.fulfill({
        json: { data: {} },
      });
    });

    await page.goto('/dashboard');

    // Should stay on /dashboard (not redirected)
    await expect(page).toHaveURL(/\/dashboard/);
  });
});
