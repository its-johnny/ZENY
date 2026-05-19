import { test, expect } from '@playwright/test';

/**
 * User management E2E tests.
 *
 * Tests the user listing, search, navigation to detail, and role change
 * functionality using route interception for GraphQL mocking.
 */

// Helper: set up authenticated SUPERADMIN context
async function setupAuth(page: ReturnType<typeof test['info']> extends never ? never : Parameters<Parameters<typeof test>[1]>[0]['page'], context: Parameters<Parameters<typeof test>[1]>[0]['context']) {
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

const mockUsers = [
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
  {
    node: {
      id: 'user-2',
      email: 'bob@example.com',
      username: 'bob',
      globalRole: 'SUPPORT',
      verified: false,
      createdAt: '2024-02-20T12:00:00Z',
    },
    cursor: 'cursor-2',
  },
  {
    node: {
      id: 'user-3',
      email: 'charlie@example.com',
      username: 'charlie',
      globalRole: 'SUPERADMIN',
      verified: true,
      createdAt: '2024-03-10T08:00:00Z',
    },
    cursor: 'cursor-3',
  },
];

test.describe('User management', () => {
  test('navigate to /users, type in search box, verify query is called with search term', async ({
    page,
    context,
  }) => {
    await setupAuth(page, context);

    const graphqlRequests: { operationName: string; variables: Record<string, unknown> }[] = [];

    await page.route('**/graphql', async (route) => {
      const body = JSON.parse(route.request().postData() || '{}');
      graphqlRequests.push({
        operationName: body.operationName,
        variables: body.variables,
      });

      if (body.operationName === 'AdminUsers') {
        await route.fulfill({
          json: {
            data: {
              users: {
                edges: mockUsers,
                pageInfo: { hasNextPage: false, endCursor: null },
              },
            },
          },
        });
      } else {
        await route.fulfill({ json: { data: {} } });
      }
    });

    await page.goto('/users');

    // Wait for the table to render
    await expect(page.getByText('alice')).toBeVisible();

    // Type in the search box
    const searchInput = page.getByRole('searchbox').or(page.getByPlaceholder(/search/i)).first();
    await searchInput.fill('bob');

    // Wait for debounced search to trigger (300ms debounce + network)
    await page.waitForTimeout(500);

    // Verify that a query was made with the search term
    const searchQuery = graphqlRequests.find(
      (req) => req.operationName === 'AdminUsers' && req.variables?.search === 'bob',
    );
    expect(searchQuery).toBeDefined();
  });

  test('click view link on a user row to navigate to /users/[id]', async ({
    page,
    context,
  }) => {
    await setupAuth(page, context);

    await page.route('**/graphql', async (route) => {
      const body = JSON.parse(route.request().postData() || '{}');

      if (body.operationName === 'AdminUsers') {
        await route.fulfill({
          json: {
            data: {
              users: {
                edges: mockUsers,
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

    await page.goto('/users');

    // Wait for the table to render
    await expect(page.getByText('alice')).toBeVisible();

    // Click the "View" link for the first user
    const viewLinks = page.getByRole('link', { name: /view/i });
    await viewLinks.first().click();

    // Should navigate to the user detail page
    await expect(page).toHaveURL(/\/users\/user-1/);
  });

  test('on user detail page, change role via selector triggers mutation', async ({
    page,
    context,
  }) => {
    await setupAuth(page, context);

    const mutations: { operationName: string; variables: Record<string, unknown> }[] = [];

    await page.route('**/graphql', async (route) => {
      const body = JSON.parse(route.request().postData() || '{}');

      if (body.operationName === 'AdminUser') {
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
      } else if (body.operationName === 'UpdateGlobalRole') {
        mutations.push({
          operationName: body.operationName,
          variables: body.variables,
        });
        await route.fulfill({
          json: {
            data: {
              updateGlobalRole: {
                id: 'user-1',
                globalRole: body.variables.role,
              },
            },
          },
        });
      } else {
        await route.fulfill({ json: { data: {} } });
      }
    });

    await page.goto('/users/user-1');

    // Wait for the detail page to load
    await expect(page.getByText('alice')).toBeVisible();

    // Find the role selector and change it
    const roleSelect = page.getByRole('combobox', { name: /role/i }).or(
      page.locator('select[aria-label*="role" i]'),
    ).first();
    await roleSelect.selectOption('SUPPORT');

    // Wait for the mutation to be sent
    await page.waitForTimeout(300);

    // Verify the mutation was called with the correct variables
    const roleMutation = mutations.find(
      (m) =>
        m.operationName === 'UpdateGlobalRole' &&
        m.variables.userId === 'user-1' &&
        m.variables.role === 'SUPPORT',
    );
    expect(roleMutation).toBeDefined();
  });
});
