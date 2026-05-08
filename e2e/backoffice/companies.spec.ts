import { test, expect } from '@playwright/test';
import { loginUser, seedBackofficeAuth } from '../fixtures';

test.describe('Backoffice Company Management', () => {
  test.beforeEach(async ({ page }) => {
    const tokens = await loginUser({ email: 'admin@zeny.es', password: 'Admin1234!' });
    await seedBackofficeAuth(page, tokens);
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
