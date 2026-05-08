import { test, expect } from '@playwright/test';
import { registerUser, seedWebAuth } from '../fixtures';

/** Unique suffix per worker process so parallel runs never collide. */
const uid = () => `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

test.describe('Web Authentication', () => {
  test('user can register a new account', async ({ page }) => {
    const user = {
      email: `e2e-reg-${uid()}@zeny.test`,
      username: `e2ereg${uid()}`,
      password: 'TestPass123',
    };

    await page.goto('/register');

    await page.getByPlaceholder('you@example.com').fill(user.email);
    await page.getByPlaceholder('yourname').fill(user.username);
    await page.getByPlaceholder('••••••••').first().fill(user.password);

    await page.getByRole('button', { name: /create account/i }).click();

    await expect(page).toHaveURL(/\/dashboard/, { timeout: 10_000 });
    await expect(page.getByText(/welcome|dashboard/i)).toBeVisible();
  });

  test('user can log in with valid credentials', async ({ page }) => {
    // Create a fresh user via the API, then log in through the UI.
    const user = {
      email: `e2e-login-${uid()}@zeny.test`,
      username: `e2elogin${uid()}`,
      password: 'TestPass123',
    };
    await registerUser(user);

    await page.goto('/login');
    await page.getByPlaceholder('you@example.com').fill(user.email);
    await page.getByPlaceholder('••••••••').fill(user.password);
    await page.getByRole('button', { name: /sign in/i }).click();

    await expect(page).toHaveURL(/\/dashboard/, { timeout: 10_000 });
  });

  test('user sees error on invalid login', async ({ page }) => {
    await page.goto('/login');
    await page.getByPlaceholder('you@example.com').fill('nobody@zeny.test');
    await page.getByPlaceholder('••••••••').fill('wrongpassword');
    await page.getByRole('button', { name: /sign in/i }).click();

    // Scope to <main> to avoid matching the Next.js route announcer which
    // also has role="alert" but lives outside <main> and is always empty.
    await expect(
      page.locator('main [role="alert"]'),
    ).toContainText(/invalid|failed|wrong/i, { timeout: 10_000 });
    await expect(page).toHaveURL(/\/login/);
  });

  test('user session is cleared when auth is removed', async ({ page }) => {
    const user = {
      email: `e2e-session-${uid()}@zeny.test`,
      username: `e2esession${uid()}`,
      password: 'TestPass123',
    };
    const tokens = await registerUser(user);

    // Plant auth state via the helper (sets localStorage + httpOnly cookie).
    await seedWebAuth(page, tokens);

    // Simulate logout by clearing client-side auth.
    await page.evaluate(() => localStorage.removeItem('zeny_auth'));
    await page.request.post('/api/auth/logout', { data: {} });

    await page.goto('/dashboard');
    // Unauthenticated users must be redirected away from protected routes.
    await expect(page).toHaveURL(/\/login/, { timeout: 10_000 });
  });
});
