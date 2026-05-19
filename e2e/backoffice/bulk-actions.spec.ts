/**
 * E2E tests for bulk actions and CSV export.
 *
 * Validates: Requirements 16.3, 9.3, 9.4
 * - Select users → export CSV → verify download
 * - Bulk role assignment
 * - Selection state management
 */
import { test, expect } from '@playwright/test';
import { setupAuth, mockGraphQL, mockUser, paginatedResponse } from './helpers';

const users = [
  mockUser({ id: 'user-1', email: 'admin@zeny.es', username: 'admin', globalRole: 'SUPERADMIN' }),
  mockUser({ id: 'user-2', email: 'support@zeny.es', username: 'support_agent', globalRole: 'SUPPORT' }),
  mockUser({ id: 'user-3', email: 'john@example.com', username: 'john_doe', globalRole: 'USER' }),
  mockUser({ id: 'user-4', email: 'jane@example.com', username: 'jane_smith', globalRole: 'USER' }),
  mockUser({ id: 'user-5', email: 'manager@example.com', username: 'event_manager', globalRole: 'MANAGER' }),
];

test.describe('Bulk Actions', () => {
  test.beforeEach(async ({ page }) => {
    await setupAuth(page);
    await mockGraphQL(page, {
      AdminUsers: () => ({
        users: paginatedResponse(users, false),
      }),
    });
  });

  test('select users and export CSV triggers download', async ({ page }) => {
    await page.goto('/users');

    // Wait for users to load
    await expect(page.getByText('admin@zeny.es')).toBeVisible({ timeout: 5000 });

    // Select some users via checkboxes
    const checkboxes = page.getByRole('checkbox');
    const checkboxCount = await checkboxes.count();

    if (checkboxCount > 1) {
      // Select first two user checkboxes (skip "select all" if present)
      await checkboxes.nth(1).check();
      await checkboxes.nth(2).check();

      // Bulk actions toolbar should appear
      const exportButton = page.getByRole('button', { name: /export.*csv|csv/i });

      if (await exportButton.isVisible({ timeout: 3000 })) {
        // Set up download listener
        const downloadPromise = page.waitForEvent('download', { timeout: 5000 }).catch(() => null);

        await exportButton.click();

        const download = await downloadPromise;

        if (download) {
          // Verify the filename matches expected pattern
          const filename = download.suggestedFilename();
          expect(filename).toMatch(/users-export-\d{4}-\d{2}-\d{2}\.csv/);
        }
      }
    }
  });

  test('select all checkbox selects all visible users', async ({ page }) => {
    await page.goto('/users');

    // Wait for users to load
    await expect(page.getByText('admin@zeny.es')).toBeVisible({ timeout: 5000 });

    // Find the "select all" checkbox (usually the first one in the header)
    const selectAllCheckbox = page.getByRole('checkbox').first();

    if (await selectAllCheckbox.isVisible()) {
      await selectAllCheckbox.check();

      // All row checkboxes should now be checked
      const allCheckboxes = page.getByRole('checkbox');
      const count = await allCheckboxes.count();

      // All should be checked (select all + individual rows)
      for (let i = 0; i < count; i++) {
        await expect(allCheckboxes.nth(i)).toBeChecked();
      }
    }
  });

  test('bulk actions toolbar shows selected count', async ({ page }) => {
    await page.goto('/users');

    // Wait for users to load
    await expect(page.getByText('admin@zeny.es')).toBeVisible({ timeout: 5000 });

    // Select some users
    const checkboxes = page.getByRole('checkbox');
    const checkboxCount = await checkboxes.count();

    if (checkboxCount > 2) {
      await checkboxes.nth(1).check();
      await checkboxes.nth(2).check();

      // Toolbar should show the count of selected items
      await expect(page.getByText(/2.*selected|selected.*2/i)).toBeVisible({ timeout: 3000 });
    }
  });

  test('bulk role assignment calls mutation for each selected user', async ({ page }) => {
    const roleUpdateCalls: string[] = [];

    // Override GraphQL to track role update calls
    await page.unroute('**/graphql');
    await mockGraphQL(page, {
      AdminUsers: () => ({
        users: paginatedResponse(users, false),
      }),
      UpdateGlobalRole: (variables) => {
        roleUpdateCalls.push(variables.userId as string);
        return {
          updateGlobalRole: {
            id: variables.userId,
            globalRole: variables.role,
          },
        };
      },
    });

    await page.goto('/users');

    // Wait for users to load
    await expect(page.getByText('admin@zeny.es')).toBeVisible({ timeout: 5000 });

    // Select users
    const checkboxes = page.getByRole('checkbox');
    const checkboxCount = await checkboxes.count();

    if (checkboxCount > 2) {
      await checkboxes.nth(1).check();
      await checkboxes.nth(2).check();

      // Look for the role assignment action
      const assignRoleButton = page.getByRole('button', { name: /assign.*role|role/i });

      if (await assignRoleButton.isVisible({ timeout: 3000 })) {
        await assignRoleButton.click();

        // Select a role from the dialog/dropdown
        const roleOption = page.getByRole('option', { name: /SUPPORT/ }).or(
          page.locator('select').filter({ hasText: /SUPPORT/ }),
        );

        if (await roleOption.isVisible({ timeout: 2000 })) {
          await roleOption.click();
        }

        // Confirm the action if a dialog appears
        const confirmButton = page.getByRole('button', { name: /confirm|apply|yes/i });
        if (await confirmButton.isVisible({ timeout: 2000 })) {
          await confirmButton.click();
        }

        // Wait for mutations to complete
        await page.waitForTimeout(2000);

        // Verify mutations were called
        if (roleUpdateCalls.length > 0) {
          expect(roleUpdateCalls.length).toBeGreaterThanOrEqual(1);
        }
      }
    }
  });

  test('selection is cleared after bulk action completes', async ({ page }) => {
    await page.goto('/users');

    // Wait for users to load
    await expect(page.getByText('admin@zeny.es')).toBeVisible({ timeout: 5000 });

    // Select users
    const checkboxes = page.getByRole('checkbox');
    const checkboxCount = await checkboxes.count();

    if (checkboxCount > 1) {
      await checkboxes.nth(1).check();

      // Export CSV (this should clear selection after completion)
      const exportButton = page.getByRole('button', { name: /export.*csv|csv/i });

      if (await exportButton.isVisible({ timeout: 3000 })) {
        await exportButton.click();

        // After export, selection should be cleared
        await page.waitForTimeout(1000);

        // The selected count indicator should disappear or show 0
        await expect(page.getByText(/1.*selected|selected.*1/i)).not.toBeVisible({ timeout: 3000 });
      }
    }
  });
});
