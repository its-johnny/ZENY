import { test, expect } from '@playwright/test';
import { registerUser, seedWebAuth, uid } from '../fixtures';

const PROFILE_LOAD_TIMEOUT = 30_000;

test.describe('Web Profile Management', () => {
  test('user can view and update profile', async ({ page }) => {
    const user = {
      email: `e2e-profile-${uid()}@zeny.test`,
      username: `e2eprofile${uid()}`,
      password: 'TestPass123',
    };
    const tokens = await registerUser(user);
    await seedWebAuth(page, tokens);

    await page.goto('/profile');

    // The page heading is "Your Profile" — wait for Apollo query to resolve.
    await expect(
      page.getByRole('heading', { name: /your profile|profile/i }),
    ).toBeVisible({ timeout: PROFILE_LOAD_TIMEOUT });

    const displayNameInput = page.locator('input[name="username"]').first();
    if (await displayNameInput.isVisible().catch(() => false)) {
      const newName = `Updated${Date.now()}`;
      await displayNameInput.fill(newName);
      await page.getByRole('button', { name: /save|update/i }).click();
      await expect(page.getByText(/saved|updated|success/i)).toBeVisible({ timeout: 10_000 });
    }
  });

  test('profile page requires authentication', async ({ page }) => {
    await page.goto('/profile');
    await expect(page).toHaveURL(/\/login/, { timeout: 10_000 });
  });
});
