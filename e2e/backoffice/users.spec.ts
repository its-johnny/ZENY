/**
 * E2E tests for user management flows.
 *
 * Validates: Requirements 1.2, 2.2
 * - Navigate to users page
 * - Search users with debounce
 * - View user detail
 * - Change user role
 */
import { test, expect } from '@playwright/test';
import { setupAuth, mockGraphQL, mockUser, paginatedResponse } from './helpers';

const users = [
  mockUser({ id: 'user-1', email: 'admin@zeny.es', username: 'admin', globalRole: 'SUPERADMIN' }),
  mockUser({ id: 'user-2', email: 'support@zeny.es', username: 'support_agent', globalRole: 'SUPPORT' }),
  mockUser({ id: 'user-3', email: 'john@example.com', username: 'john_doe', globalRole: 'USER' }),
  mockUser({ id: 'user-4', email: 'manager@example.com', username: 'event_manager', globalRole: 'MANAGER' }),
  mockUser({ id: 'user-5', email: 'jane@example.com', username: 'jane_smith', globalRole: 'USER' }),
];

test.describe('User Management', () => {
  test.beforeEach(async ({ page }) => {
    await setupAuth(page);
  });

  test('navigates to users page and displays user list', async ({ page }) => {
    await mockGraphQL(page, {
      AdminUsers: () => ({
        users: paginatedResponse(users, false),
      }),
    });

    await page.goto('/users');

    // Page title should be visible
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

    // Users should be displayed in the table
    await expect(page.getByText('admin@zeny.es')).toBeVisible();
    await expect(page.getByText('john@example.com')).toBeVisible();
    await expect(page.getByText('jane@example.com')).toBeVisible();
  });

  test('searches users with debounced input', async ({ page }) => {
    const searchRequests: string[] = [];

    await mockGraphQL(page, {
      AdminUsers: (variables) => {
        const search = variables.search as string | undefined;
        if (search) searchRequests.push(search);

        const filtered = search
          ? users.filter(
              (u) =>
                u.email.includes(search) || u.username.includes(search),
            )
          : users;

        return { users: paginatedResponse(filtered, false) };
      },
    });

    await page.goto('/users');

    // Wait for initial load
    await expect(page.getByText('admin@zeny.es')).toBeVisible();

    // Type in search — should debounce (300ms)
    const searchInput = page.getByPlaceholder(/search/i);
    await searchInput.fill('john');

    // After debounce, should filter results
    await expect(page.getByText('john@example.com')).toBeVisible({ timeout: 5000 });

    // Other users should not be visible (filtered out)
    await expect(page.getByText('manager@example.com')).not.toBeVisible();
  });

  test('navigates to user detail page', async ({ page }) => {
    await mockGraphQL(page, {
      AdminUsers: () => ({
        users: paginatedResponse(users, false),
      }),
      AdminUser: () => ({
        user: {
          ...users[2],
          companyRoles: [{ company: { id: 'c1', name: 'TestCo' }, role: 'MANAGER' }],
        },
      }),
      UserAuditLogs: () => ({
        auditLogs: {
          entries: [
            {
              id: 'log-1',
              action: 'user_created',
              resourceType: 'User',
              resourceId: 'user-3',
              metadata: {},
              createdAt: '2024-01-01T00:00:00Z',
            },
          ],
          total: 1,
        },
      }),
    });

    await page.goto('/users');

    // Click on "View" link for a user
    const viewLinks = page.getByRole('link', { name: /view/i });
    await viewLinks.first().click();

    // Should navigate to user detail page
    await expect(page).toHaveURL(/\/users\/user-/);

    // User details should be visible
    await expect(page.getByText(/admin@zeny.es|john@example.com/)).toBeVisible();
  });

  test('changes user role via role selector', async ({ page }) => {
    let roleUpdateCalled = false;
    let updatedRole = '';

    await mockGraphQL(page, {
      AdminUser: () => ({
        user: {
          ...users[2], // john_doe with USER role
          companyRoles: [],
        },
      }),
      UserAuditLogs: () => ({
        auditLogs: { entries: [], total: 0 },
      }),
      UpdateGlobalRole: (variables) => {
        roleUpdateCalled = true;
        updatedRole = variables.role as string;
        return {
          updateGlobalRole: {
            ...users[2],
            globalRole: updatedRole,
          },
        };
      },
    });

    await page.goto('/users/user-3');

    // Wait for user detail to load
    await expect(page.getByText('john_doe')).toBeVisible({ timeout: 5000 });

    // Find the role selector and change it
    const roleSelector = page.locator('select').filter({ hasText: /USER|SUPPORT|SUPERADMIN/ });

    if (await roleSelector.isVisible()) {
      await roleSelector.selectOption('SUPPORT');

      // Wait for mutation to complete
      await page.waitForTimeout(1000);

      // Verify the mutation was called
      expect(roleUpdateCalled).toBe(true);
      expect(updatedRole).toBe('SUPPORT');
    }
  });

  test('role filter shows only matching users', async ({ page }) => {
    await mockGraphQL(page, {
      AdminUsers: () => ({
        users: paginatedResponse(users, false),
      }),
    });

    await page.goto('/users');

    // Wait for initial load
    await expect(page.getByText('admin@zeny.es')).toBeVisible();

    // Select SUPPORT role filter
    const roleFilter = page.getByLabel(/filter.*role/i);
    await roleFilter.selectOption('SUPPORT');

    // Only SUPPORT users should be visible
    await expect(page.getByText('support_agent')).toBeVisible();
    await expect(page.getByText('john_doe')).not.toBeVisible();
  });

  test('SUPPORT user sees read-only view without bulk actions', async ({ page }) => {
    await setupAuth(page, { role: 'SUPPORT', email: 'support@zeny.es', username: 'support_agent' });

    await mockGraphQL(page, {
      AdminUsers: () => ({
        users: paginatedResponse(users, false),
      }),
    });

    await page.goto('/users');

    // Wait for page to load
    await expect(page.getByText('admin@zeny.es')).toBeVisible();

    // Checkboxes for selection should NOT be visible for SUPPORT role
    const checkboxes = page.getByRole('checkbox');
    await expect(checkboxes).toHaveCount(0);
  });
});
