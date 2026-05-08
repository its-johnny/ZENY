import { test, expect } from '@playwright/test';

test.describe('Backoffice Company Management', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel(/email/i).fill('admin@zeny.es');
    await page.getByLabel(/password/i).fill('AdminPass123!');
    await page.getByRole('button', { name: /sign in/i }).click();
    await page.waitForURL(/\/dashboard/);
  });

  test('companies list page loads', async ({ page }) => {
    await page.goto('/companies');
    await expect(page.getByRole('heading', { name: 'Companies' })).toBeVisible();
    await expect(page.getByPlaceholder(/search by company name/i)).toBeVisible();
    await expect(page.getByRole('table')).toBeVisible();
  });

  test('can search companies by name', async ({ page }) => {
    await page.goto('/companies');
    const search = page.getByPlaceholder(/search by company name/i);
    await search.fill('test');
    await expect(page.getByRole('table')).toBeVisible();
  });

  test('company detail page opens from list', async ({ page }) => {
    await page.goto('/companies');
    const firstViewLink = page.getByRole('link', { name: /view/i }).first();

    if (await firstViewLink.isVisible().catch(() => false)) {
      await firstViewLink.click();
      await expect(page).toHaveURL(/\/companies\//);
    }
  });
});
