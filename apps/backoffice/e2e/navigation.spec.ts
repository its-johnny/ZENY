import { test, expect } from '@playwright/test';

/**
 * Navigation E2E tests.
 *
 * Tests sidebar navigation links, language switcher, and breadcrumb
 * navigation using route interception for GraphQL mocking.
 */

// Helper: set up authenticated SUPERADMIN context
async function setupAuth(
  page: Parameters<Parameters<typeof test>[1]>[0]['page'],
  context: Parameters<Parameters<typeof test>[1]>[0]['context'],
) {
  await context.addCookies([
    {
      name: 'zeny_backoffice_refresh_token',
      value: 'mock-token',
      domain: 'localhost',
      path: '/',
    },
  ]);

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
}

// Mock all GraphQL requests with empty data to prevent errors
async function mockGraphQL(page: Parameters<Parameters<typeof test>[1]>[0]['page']) {
  await page.route('**/graphql', async (route) => {
    const body = JSON.parse(route.request().postData() || '{}');

    if (body.operationName === 'AdminUsers') {
      await route.fulfill({
        json: {
          data: {
            users: {
              edges: [
                {
                  node: {
                    id: 'user-1',
                    email: 'alice@example.com',
                    username: 'alice',
                    globalRole: 'USER',
                    verified: true,
                    createdAt: '2024-01-15T10:00:00Z',
                  },
                  cursor: 'cursor-1',
                },
              ],
              pageInfo: { hasNextPage: false, endCursor: null },
            },
          },
        },
      });
    } else if (body.operationName === 'AdminUser') {
      await route.fulfill({
        json: {
          data: {
            user: {
              id: 'user-1',
              email: 'alice@example.com',
              username: 'alice',
              phone: null,
              phoneVerified: false,
              avatarUrl: null,
              globalRole: 'USER',
              language: 'es',
              theme: 'dark',
              verified: true,
              notificationPreferences: null,
              companyRoles: [],
              createdAt: '2024-01-15T10:00:00Z',
              updatedAt: '2024-01-15T10:00:00Z',
            },
          },
        },
      });
    } else if (body.operationName === 'UserAuditLogs') {
      await route.fulfill({
        json: {
          data: {
            auditLogs: { entries: [], total: 0 },
          },
        },
      });
    } else {
      await route.fulfill({ json: { data: {} } });
    }
  });
}

test.describe('Navigation', () => {
  test('clicking each sidebar link navigates to the correct URL', async ({
    page,
    context,
  }) => {
    await setupAuth(page, context);
    await mockGraphQL(page);

    await page.goto('/dashboard');

    // The sidebar should be visible with navigation links
    const nav = page.locator('nav[aria-label]').first();
    await expect(nav).toBeVisible();

    // Expected navigation items based on the sidebar component
    const expectedRoutes = [
      { path: '/dashboard' },
      { path: '/users' },
      { path: '/companies' },
      { path: '/events' },
      { path: '/audit-logs' },
    ];

    for (const route of expectedRoutes) {
      // Find the link by its href attribute
      const link = page.locator(`nav a[href="${route.path}"]`).first();
      await link.click();
      await expect(page).toHaveURL(new RegExp(route.path.replace('/', String.raw`\/`)));
    }
  });

  test('language switcher changes displayed text', async ({ page, context }) => {
    await setupAuth(page, context);
    await mockGraphQL(page);

    // Set initial locale to Spanish
    await context.addCookies([
      {
        name: 'NEXT_LOCALE',
        value: 'es',
        domain: 'localhost',
        path: '/',
      },
    ]);

    await page.goto('/dashboard');

    // Find the language switcher button
    const langButton = page.getByRole('button', { name: /language|idioma/i }).or(
      page.locator('button[aria-haspopup="listbox"]'),
    ).first();
    await expect(langButton).toBeVisible();

    // The button should show "Español" initially
    await expect(langButton).toContainText('Español');

    // Click to open the dropdown
    await langButton.click();

    // Select English
    const englishOption = page.getByRole('option', { name: /english/i }).or(
      page.locator('[role="listbox"] button').filter({ hasText: 'English' }),
    ).first();
    await englishOption.click();

    // After switching, the button should show "English"
    // Note: the page refreshes via router.refresh(), so we wait for it
    await page.waitForTimeout(500);
    await expect(langButton).toContainText('English');
  });

  test('breadcrumbs on a detail page link back to the listing page', async ({
    page,
    context,
  }) => {
    await setupAuth(page, context);
    await mockGraphQL(page);

    await page.goto('/users/user-1');

    // Wait for the detail page to load
    await expect(page.getByText('alice')).toBeVisible();

    // Find the breadcrumb navigation
    const breadcrumbNav = page.locator('nav[aria-label="Breadcrumb"]');
    await expect(breadcrumbNav).toBeVisible();

    // The breadcrumb should contain a link back to /users
    const usersLink = breadcrumbNav.getByRole('link', { name: /users/i });
    await expect(usersLink).toBeVisible();

    // Click the breadcrumb link
    await usersLink.click();

    // Should navigate back to the users listing
    await expect(page).toHaveURL(/\/users$/);
  });
});
