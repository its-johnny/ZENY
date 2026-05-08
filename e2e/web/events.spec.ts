import { test, expect } from '@playwright/test';

test.describe('Web Event Discovery', () => {
  test('events page loads and shows published events', async ({ page }) => {
    await page.goto('/events');

    await expect(page.getByRole('heading', { name: 'Events' })).toBeVisible();
    await expect(page.getByRole('search')).toBeVisible();
  });

  test('user can search events by keyword', async ({ page }) => {
    await page.goto('/events');

    const searchInput = page.locator('#event-search');
    await searchInput.fill('music');
    // Debounce is 400ms — wait for the URL to update.
    await page.waitForURL(/search=music/, { timeout: 5_000 });

    await expect(page.getByRole('region', { name: 'Event results' })).toBeVisible();
  });

  test('user can filter events by category', async ({ page }) => {
    await page.goto('/events');

    await page.getByRole('button', { name: 'Music' }).click();
    // router.push is async — wait for the URL to reflect the new param.
    await page.waitForURL(/category=Music/, { timeout: 5_000 });

    await expect(page.getByRole('region', { name: 'Event results' })).toBeVisible();
    expect(page.url()).toContain('category=Music');
  });

  test('user can filter events by date range', async ({ page }) => {
    await page.goto('/events');

    const today = new Date().toISOString().split('T')[0];
    const future = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
      .toISOString()
      .split('T')[0];

    await page.locator('#date-from').fill(today);
    // Wait for the URL to update after the onChange fires.
    await page.waitForURL(/dateFrom=/, { timeout: 5_000 });

    await page.locator('#date-to').fill(future);

    await expect(page.getByRole('region', { name: 'Event results' })).toBeVisible();
    expect(page.url()).toContain('dateFrom=');
  });
});
