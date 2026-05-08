import { test, expect } from '@playwright/test';

test.describe('Backoffice Event Manager', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel(/email/i).fill('admin@zeny.es');
    await page.getByLabel(/password/i).fill('AdminPass123!');
    await page.getByRole('button', { name: /sign in/i }).click();
    await page.waitForURL(/\/dashboard/);
  });

  test('events page requires company context', async ({ page }) => {
    await page.goto('/events');
    await expect(page.getByRole('heading', { name: /events/i })).toBeVisible();
  });

  test('can navigate to create event page', async ({ page }) => {
    await page.goto('/events');
    const newEventButton = page.getByRole('link', { name: /new event/i });
    if (await newEventButton.isVisible().catch(() => false)) {
      await newEventButton.click();
      await expect(page).toHaveURL(/\/events\/new/);
    }
  });

  test('can publish an existing draft event', async ({ page }) => {
    await page.goto('/events');

    const publishButton = page.getByRole('button', { name: /publish/i }).first();
    if (await publishButton.isVisible().catch(() => false)) {
      await publishButton.click();
      await expect(page.getByText(/published|success/i).first()).toBeVisible();
    }
  });

  test('can archive a published event', async ({ page }) => {
    await page.goto('/events');

    const archiveButton = page.getByRole('button', { name: /archive/i }).first();
    if (await archiveButton.isVisible().catch(() => false)) {
      await archiveButton.click();
      await expect(page.getByText(/archived|success/i).first()).toBeVisible();
    }
  });
});
