import { test, expect } from '@playwright/test';

test.describe('Backoffice Admin Authentication', () => {
  test('login page renders correctly', async ({ page }) => {
    await page.goto('/login');
    await expect(page.getByRole('heading', { name: /backoffice/i })).toBeVisible();
    await expect(page.getByLabel(/email/i)).toBeVisible();
    await expect(page.getByLabel(/password/i)).toBeVisible();
    await expect(page.getByRole('button', { name: /sign in/i })).toBeVisible();
  });

  test('admin can log in with valid credentials', async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel(/email/i).fill('admin@zeny.es');
    await page.getByLabel(/password/i).fill('AdminPass123!');
    await page.getByRole('button', { name: /sign in/i }).click();

    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.getByRole('heading', { name: /dashboard|health/i })).toBeVisible();
  });

  test('shows error for non-admin user', async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel(/email/i).fill('user@zeny.es');
    await page.getByLabel(/password/i).fill('UserPass123!');
    await page.getByRole('button', { name: /sign in/i }).click();

    await expect(page.getByRole('alert')).toContainText(/denied|unauthorized|invalid/i);
  });

  test('unauthenticated user is redirected from admin pages', async ({ page }) => {
    await page.goto('/dashboard');
    await expect(page).toHaveURL(/\/login|unauthorized/);
  });
});
