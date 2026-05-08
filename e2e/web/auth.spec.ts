import { test, expect } from '@playwright/test';
import { registerUser } from '../fixtures';

test.describe('Web Authentication', () => {
  const testUser = {
    email: `e2e-web-${Date.now()}@zeny.test`,
    username: `e2euser${Date.now()}`,
    password: 'TestPass123',
  };

  test('user can register a new account', async ({ page }) => {
    await page.goto('/register');

    await page.getByPlaceholder('you@example.com').fill(testUser.email);
    await page.getByPlaceholder('yourname').fill(testUser.username);
    await page.getByPlaceholder('••••••••').first().fill(testUser.password);

    await page.getByRole('button', { name: /create account/i }).click();

    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.getByText(/welcome|dashboard/i)).toBeVisible();
  });

  test('user can log in with valid credentials', async ({ page }) => {
    await registerUser(testUser);

    await page.goto('/login');
    await page.getByPlaceholder('you@example.com').fill(testUser.email);
    await page.getByPlaceholder('••••••••').fill(testUser.password);
    await page.getByRole('button', { name: /sign in/i }).click();

    await expect(page).toHaveURL(/\/dashboard/);
  });

  test('user sees error on invalid login', async ({ page }) => {
    await page.goto('/login');
    await page.getByPlaceholder('you@example.com').fill('nobody@zeny.test');
    await page.getByPlaceholder('••••••••').fill('wrongpassword');
    await page.getByRole('button', { name: /sign in/i }).click();

    await expect(page.getByRole('alert')).toContainText(/invalid|failed|wrong/i);
    await expect(page).toHaveURL(/\/login/);
  });

  test('user session is cleared when auth is removed', async ({ page }) => {
    const tokens = await registerUser(testUser);
    await page.goto('/');
    await page.evaluate(
      (data: { accessToken: string; user: Record<string, unknown> }) => {
        localStorage.setItem('zeny_auth', JSON.stringify(data));
      },
      { accessToken: tokens.accessToken, user: tokens.user },
    );
    await page.request.post('/api/auth/set-refresh', {
      data: { refreshToken: tokens.refreshToken },
    });

    // Simulate logout by clearing client-side auth
    await page.evaluate(() => localStorage.removeItem('zeny_auth'));
    await page.request.post('/api/auth/logout', { data: {} });

    await page.goto('/dashboard');
    // Unauthenticated users should be redirected away from protected routes
    await expect(page).toHaveURL(/\/login|\/$/);
  });
});
