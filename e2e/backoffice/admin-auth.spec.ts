import { test, expect } from '@playwright/test';
import { loginUser, seedBackofficeAuth } from '../fixtures';

test.describe('Backoffice Admin Authentication', () => {
  test('login page renders correctly', async ({ page }) => {
    await page.goto('/login');
    await expect(page.getByRole('heading', { name: /backoffice|sign in/i })).toBeVisible();
    await expect(page.getByLabel(/email/i)).toBeVisible();
    await expect(page.getByLabel(/password/i)).toBeVisible();
    await expect(page.getByRole('button', { name: /sign in/i })).toBeVisible();
  });

  test('admin can log in with valid credentials', async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel(/email/i).fill('admin@zeny.es');
    await page.getByLabel(/password/i).fill('Admin1234!');
    await page.getByRole('button', { name: /sign in/i }).click();

    await expect(page).toHaveURL(/\/dashboard/, { timeout: 10_000 });
    await expect(page.getByRole('heading', { name: /dashboard|health/i })).toBeVisible();
  });

  test('shows error for invalid credentials', async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel(/email/i).fill('nobody@zeny.es');
    await page.getByLabel(/password/i).fill('WrongPass123!');
    await page.getByRole('button', { name: /sign in/i }).click();

    // Filter to the form's own alert, not the Next.js route announcer.
    await expect(
      page.getByRole('alert').filter({ hasText: /denied|unauthorized|invalid|wrong|failed/i }),
    ).toBeVisible({ timeout: 10_000 });
  });

  test('unauthenticated user is redirected from admin pages', async ({ page }) => {
    await page.goto('/dashboard');
    await expect(page).toHaveURL(/\/login|unauthorized/, { timeout: 10_000 });
  });

  test('authenticated admin can access dashboard via seeded auth', async ({ page }) => {
    const tokens = await loginUser({ email: 'admin@zeny.es', password: 'Admin1234!' });
    await seedBackofficeAuth(page, tokens);

    await page.goto('/dashboard');
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 10_000 });
  });
});
