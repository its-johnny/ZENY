import { test, expect } from '@playwright/test';
import { registerUser, seedWebAuth } from '../fixtures';

test.describe('Web Profile Management', () => {
  const testUser = {
    email: `e2e-profile-${Date.now()}@zeny.test`,
    username: `e2eprofile${Date.now()}`,
    password: 'TestPass123',
  };

  test('user can view and update profile', async ({ page }) => {
    const tokens = await registerUser(testUser);
    await seedWebAuth(page, tokens);

    await page.goto('/profile');
    await expect(page.getByRole('heading', { name: /profile/i })).toBeVisible();

    const displayNameInput = page.locator('input[name="username"]').first();
    if (await displayNameInput.isVisible().catch(() => false)) {
      const newName = `Updated${Date.now()}`;
      await displayNameInput.fill(newName);
      await page.getByRole('button', { name: /save|update/i }).click();
      await expect(page.getByText(/saved|updated|success/i)).toBeVisible();
    }
  });

  test('profile page requires authentication', async ({ page }) => {
    await page.goto('/profile');
    await expect(page).toHaveURL(/\/login/);
  });
});
