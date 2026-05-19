/**
 * E2E tests for authentication and authorization flows.
 *
 * Validates: Requirements 18.1, 18.2
 * - Unauthenticated users are redirected to /login
 * - Users with USER or MANAGER role are redirected to /unauthorized
 * - Successful login with valid credentials
 */
import { test, expect } from '@playwright/test';
import { setupAuth, mockGraphQL, REFRESH_ENDPOINT, GRAPHQL_URL } from './helpers';

test.describe('Auth Flow', () => {
  test('redirects unauthenticated user to /login', async ({ page }) => {
    // No cookies set — server-side layout should redirect
    await page.goto('/dashboard');

    // Should be redirected to login page
    await expect(page).toHaveURL(/\/login/);
  });

  test('redirects user with USER role to /unauthorized', async ({ page }) => {
    // Set up auth with USER role
    await setupAuth(page, { role: 'USER', email: 'user@zeny.es', username: 'regularuser' });

    // Mock the GraphQL to not interfere
    await mockGraphQL(page, {});

    await page.goto('/dashboard');

    // The AuthProvider should detect the USER role and redirect
    await expect(page).toHaveURL(/\/unauthorized/);
  });

  test('redirects user with MANAGER role to /unauthorized', async ({ page }) => {
    // Set up auth with MANAGER role
    await setupAuth(page, { role: 'MANAGER', email: 'manager@zeny.es', username: 'manager' });

    await mockGraphQL(page, {});

    await page.goto('/dashboard');

    // The AuthProvider should detect the MANAGER role and redirect
    await expect(page).toHaveURL(/\/unauthorized/);
  });

  test('unauthorized page displays access denied message', async ({ page }) => {
    await page.goto('/unauthorized');

    await expect(page.getByRole('heading', { name: /access denied/i })).toBeVisible();
    await expect(page.getByText(/SUPERADMIN/)).toBeVisible();
    await expect(page.getByText(/SUPPORT/)).toBeVisible();
    await expect(page.getByRole('link', { name: /back to login/i })).toBeVisible();
  });

  test('successful login redirects to dashboard', async ({ page }) => {
    // Intercept the GraphQL login mutation
    await page.route(GRAPHQL_URL, async (route) => {
      const body = JSON.parse(route.request().postData() ?? '{}');

      if (body.operationName === 'Login') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            data: {
              login: {
                accessToken: 'mock-access-token',
                refreshToken: 'mock-refresh-token',
                user: {
                  id: 'user-1',
                  email: 'admin@zeny.es',
                  username: 'admin',
                  globalRole: 'SUPERADMIN',
                },
              },
            },
          }),
        });
      } else {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ data: null }),
        });
      }
    });

    await page.goto('/login');

    // Fill in login form
    await page.getByLabel(/email/i).fill('admin@zeny.es');
    await page.getByLabel(/password/i).fill('SecurePass123');
    await page.getByRole('button', { name: /sign in|log in|iniciar/i }).click();

    // Should redirect to dashboard after successful login
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 10000 });
  });

  test('login with invalid credentials shows error', async ({ page }) => {
    // Intercept the GraphQL login mutation to return an error
    await page.route(GRAPHQL_URL, async (route) => {
      const body = JSON.parse(route.request().postData() ?? '{}');

      if (body.operationName === 'Login') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            data: null,
            errors: [{ message: 'Invalid email or password', extensions: { code: 'UNAUTHORIZED' } }],
          }),
        });
      } else {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ data: null }),
        });
      }
    });

    await page.goto('/login');

    await page.getByLabel(/email/i).fill('wrong@zeny.es');
    await page.getByLabel(/password/i).fill('WrongPass123');
    await page.getByRole('button', { name: /sign in|log in|iniciar/i }).click();

    // Should show an error message
    await expect(page.getByText(/invalid|error|incorrect/i)).toBeVisible({ timeout: 5000 });
  });

  test('refresh token failure redirects to login', async ({ page }) => {
    // Set cookie but make refresh fail
    await page.context().addCookies([
      {
        name: 'zeny_backoffice_refresh_token',
        value: 'expired-token',
        domain: 'localhost',
        path: '/',
        httpOnly: true,
        secure: false,
        sameSite: 'Strict',
      },
    ]);

    // Make refresh endpoint return failure
    await page.route(REFRESH_ENDPOINT, async (route) => {
      await route.fulfill({
        status: 401,
        contentType: 'application/json',
        body: JSON.stringify({ error: 'Token expired' }),
      });
    });

    await mockGraphQL(page, {});

    await page.goto('/dashboard');

    // Should eventually redirect to login after refresh failure
    await expect(page).toHaveURL(/\/login/, { timeout: 15000 });
  });
});
