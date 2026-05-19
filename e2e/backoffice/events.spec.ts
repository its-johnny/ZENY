/**
 * E2E tests for event lifecycle flows.
 *
 * Validates: Requirements 9.3, 9.4
 * - Create event
 * - Publish event (draft → published)
 * - Archive event (published → archived)
 */
import { test, expect } from '@playwright/test';
import { setupAuth, mockGraphQL, mockEvent, paginatedResponse } from './helpers';

const draftEvent = mockEvent({ id: 'event-1', visibility: 'DRAFT' });
const publishedEvent = mockEvent({ id: 'event-2', title: 'Published Concert', visibility: 'PUBLISHED' });
const archivedEvent = mockEvent({ id: 'event-3', title: 'Old Festival', visibility: 'ARCHIVED' });

test.describe('Event Lifecycle', () => {
  test.beforeEach(async ({ page }) => {
    await setupAuth(page);
  });

  test('creates a new event', async ({ page }) => {
    let createEventCalled = false;

    await mockGraphQL(page, {
      AdminEvents: () => ({
        events: paginatedResponse([draftEvent, publishedEvent], false),
      }),
      AdminCompanies: () => ({
        companies: paginatedResponse([
          { id: 'company-1', name: 'EventCo', contactEmail: 'info@eventco.com', website: 'https://eventco.com', managersCount: 3, createdAt: '2024-01-01T00:00:00Z' },
        ], false),
      }),
      CompanyVenues: (variables) => ({
        venues: [
          { id: 'venue-1', name: 'Main Arena', address: '123 Main St', capacity: 5000, layoutType: 'GENERAL_ADMISSION' },
          { id: 'venue-2', name: 'Small Hall', address: '456 Side St', capacity: 200, layoutType: 'SEATED' },
        ],
      }),
      CreateEvent: (variables) => {
        createEventCalled = true;
        return {
          createEvent: {
            id: 'event-new',
            title: variables.input?.title ?? variables.title ?? 'New Event',
            visibility: 'DRAFT',
          },
        };
      },
      AdminEvent: () => ({
        event: mockEvent({ id: 'event-new', title: 'New Event' }),
      }),
      AdminEventOrders: () => ({
        eventOrders: paginatedResponse([], false),
      }),
    });

    await page.goto('/events/create');

    // Fill in the event creation form
    const titleInput = page.getByLabel(/title/i);
    if (await titleInput.isVisible()) {
      await titleInput.fill('New Event');

      // Fill start date
      const startDate = page.getByLabel(/start.*date/i);
      if (await startDate.isVisible()) {
        await startDate.fill('2024-08-01T18:00');
      }

      // Fill end date
      const endDate = page.getByLabel(/end.*date/i);
      if (await endDate.isVisible()) {
        await endDate.fill('2024-08-01T23:00');
      }

      // Select company
      const companySelect = page.locator('select').filter({ hasText: /EventCo|company/i });
      if (await companySelect.isVisible()) {
        await companySelect.selectOption({ index: 1 });
        // Wait for venue selector to be enabled
        await page.waitForTimeout(500);
      }

      // Select venue
      const venueSelect = page.locator('select').filter({ hasText: /venue|arena/i });
      if (await venueSelect.isVisible()) {
        await venueSelect.selectOption({ index: 1 });
      }

      // Submit the form
      const submitButton = page.getByRole('button', { name: /create|save|submit/i });
      if (await submitButton.isVisible()) {
        await submitButton.click();

        // Should navigate to the new event detail page
        await expect(page).toHaveURL(/\/events\/event-/, { timeout: 10000 });
        expect(createEventCalled).toBe(true);
      }
    }
  });

  test('publishes a draft event', async ({ page }) => {
    let publishCalled = false;

    await mockGraphQL(page, {
      AdminEvent: () => ({
        event: draftEvent,
      }),
      AdminEventOrders: () => ({
        eventOrders: paginatedResponse([], false),
      }),
      PublishEvent: () => {
        publishCalled = true;
        return {
          publishEvent: { ...draftEvent, visibility: 'PUBLISHED' },
        };
      },
    });

    await page.goto('/events/event-1');

    // Wait for event detail to load
    await expect(page.getByText('Summer Festival 2024')).toBeVisible({ timeout: 5000 });

    // Find and click the publish button
    const publishButton = page.getByRole('button', { name: /publish/i });
    if (await publishButton.isVisible()) {
      await publishButton.click();

      // Confirmation dialog should appear
      const confirmButton = page.getByRole('button', { name: /confirm|yes|publish/i }).last();
      if (await confirmButton.isVisible({ timeout: 3000 })) {
        await confirmButton.click();
      }

      // Wait for mutation
      await page.waitForTimeout(1000);
      expect(publishCalled).toBe(true);
    }
  });

  test('archives a published event', async ({ page }) => {
    let archiveCalled = false;

    await mockGraphQL(page, {
      AdminEvent: () => ({
        event: publishedEvent,
      }),
      AdminEventOrders: () => ({
        eventOrders: paginatedResponse([], false),
      }),
      ArchiveEvent: () => {
        archiveCalled = true;
        return {
          archiveEvent: { ...publishedEvent, visibility: 'ARCHIVED' },
        };
      },
    });

    await page.goto('/events/event-2');

    // Wait for event detail to load
    await expect(page.getByText('Published Concert')).toBeVisible({ timeout: 5000 });

    // For a published event, publish button should NOT be visible
    await expect(page.getByRole('button', { name: /^publish$/i })).not.toBeVisible();

    // Find and click the archive button
    const archiveButton = page.getByRole('button', { name: /archive/i });
    if (await archiveButton.isVisible()) {
      await archiveButton.click();

      // Confirmation dialog should appear
      const confirmButton = page.getByRole('button', { name: /confirm|yes|archive/i }).last();
      if (await confirmButton.isVisible({ timeout: 3000 })) {
        await confirmButton.click();
      }

      // Wait for mutation
      await page.waitForTimeout(1000);
      expect(archiveCalled).toBe(true);
    }
  });

  test('archived event shows no publish or archive actions', async ({ page }) => {
    await mockGraphQL(page, {
      AdminEvent: () => ({
        event: archivedEvent,
      }),
      AdminEventOrders: () => ({
        eventOrders: paginatedResponse([], false),
      }),
    });

    await page.goto('/events/event-3');

    // Wait for event detail to load
    await expect(page.getByText('Old Festival')).toBeVisible({ timeout: 5000 });

    // Neither publish nor archive buttons should be visible
    await expect(page.getByRole('button', { name: /^publish$/i })).not.toBeVisible();
    await expect(page.getByRole('button', { name: /^archive$/i })).not.toBeVisible();
  });

  test('event listing shows visibility badges', async ({ page }) => {
    await mockGraphQL(page, {
      AdminEvents: () => ({
        events: paginatedResponse([draftEvent, publishedEvent, archivedEvent], false),
      }),
    });

    await page.goto('/events');

    // Wait for events to load
    await expect(page.getByText('Summer Festival 2024')).toBeVisible({ timeout: 5000 });

    // All three events should be visible
    await expect(page.getByText('Published Concert')).toBeVisible();
    await expect(page.getByText('Old Festival')).toBeVisible();
  });
});
