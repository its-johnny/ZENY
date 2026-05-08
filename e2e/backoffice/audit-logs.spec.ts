import { test, expect } from '@playwright/test';

test.describe('Backoffice Audit Logs', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel(/email/i).fill('admin@zeny.es');
    await page.getByLabel(/password/i).fill('AdminPass123!');
    await page.getByRole('button', { name: /sign in/i }).click();
    await page.waitForURL(/\/dashboard/);
  });

  test('audit logs page loads with filters', async ({ page }) => {
    await page.goto('/audit-logs');
    await expect(page.getByRole('heading', { name: 'Audit Logs' })).toBeVisible();
    await expect(page.getByRole('table')).toBeVisible();
    await expect(page.locator('#filter-user-id')).toBeVisible();
    await expect(page.locator('#filter-resource-type')).toBeVisible();
    await expect(page.locator('#filter-action')).toBeVisible();
  });

  test('can filter audit logs by action', async ({ page }) => {
    await page.goto('/audit-logs');
    await page.locator('#filter-action').selectOption('LOGIN');
    await expect(page.getByRole('table')).toBeVisible();
  });

  test('can filter audit logs by resource type', async ({ page }) => {
    await page.goto('/audit-logs');
    await page.locator('#filter-resource-type').selectOption('USER');
    await expect(page.getByRole('table')).toBeVisible();
  });

  test('reset filters clears selections', async ({ page }) => {
    await page.goto('/audit-logs');
    await page.locator('#filter-action').selectOption('LOGIN');
    await page.getByRole('button', { name: /reset filters/i }).click();
    await expect(page.locator('#filter-action')).toHaveValue('');
  });

  test('audit logs are not accessible to non-admins', async ({ browser }) => {
    const nonAdminContext = await browser.newContext();
    const page = await nonAdminContext.newPage();
    await page.goto('/audit-logs');
    await expect(page).toHaveURL(/\/login|unauthorized/);
    await nonAdminContext.close();
  });
});
