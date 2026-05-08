import { test, expect } from '@playwright/test';
import { loginUser, seedBackofficeAuth } from '../fixtures';

test.describe('Backoffice Audit Logs', () => {
  // Seed auth once via API — faster and more reliable than UI login per test.
  test.beforeEach(async ({ page }) => {
    const tokens = await loginUser({ email: 'admin@zeny.es', password: 'Admin1234!' });
    await seedBackofficeAuth(page, tokens);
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

  test('audit logs are not accessible to unauthenticated users', async ({ browser }) => {
    // Fresh context with no cookies/localStorage.
    const ctx = await browser.newContext();
    const page = await ctx.newPage();
    await page.goto('/audit-logs');
    await expect(page).toHaveURL(/\/login|unauthorized/, { timeout: 10_000 });
    await ctx.close();
  });
});
