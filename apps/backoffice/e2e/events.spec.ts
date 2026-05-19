import { test, expect } from '@playwright/test';

/**
 * Event lifecycle E2E tests.
 *
 * Tests the event creation form, publish action, and archive action
 * using route interception for GraphQL mocking.
 */

// Helper: set up authenticated SUPERADMIN context
async function setupAuth(
  page: Parameters<Parameters<typeof test>[1]>[0]['page'],
  context: Parameters<Parameters<typeof test>[1]>[0]['context'],
) {
  await context.addCookies([
    {
      name: 'zeny_backoffice_refresh_token',
      value: 'mock-token',
      domain: 'localhost',
      path: '/',
    },
  ]);

  await page.route('**/api/auth/refresh', async (route) => {
    await route.fulfill({
      status: 200,
      json: {
        accessToken: 'mock-access-token',
        user: {
          id: 'admin-1',
          email: 'admin@example.com',
          username: 'superadmin',
          globalRole: 'SUPERADMIN',
        },
      },
    });
  });
}

test.describe('Event lifecycle', () => {
  test('fill and submit the create event form at /events/create', async ({
    page,
    context,
  }) => {
    await setupAuth(page, context);

    const mutations: { operationName: string; variables: Record<string, unknown> }[] = [];

    await page.route('**/graphql', async (route) => {
      const body = JSON.parse(route.request().postData() || '{}');

      if (body.operationName === 'AdminCompanies') {
        await route.fulfill({
          json: {
            data: {
              companies: {
                edges: [
                  {
                    node: { id: 'company-1', name: 'Test Company' },
                    cursor: 'c1',
                  },
                ],
                pageInfo: { hasNextPage: false, endCursor: null },
              },
            },
          },
        });
      } else if (body.operationName === 'Venues') {
        await route.fulfill({
          json: {
            data: {
              venues: {
                edges: [
                  {
                    node: {
                      id: 'venue-1',
                      name: 'Main Arena',
                      address: '123 Main St',
                      capacity: 5000,
                      layoutType: 'GENERAL_ADMISSION',
                    },
                    cursor: 'v1',
                  },
                ],
                pageInfo: { hasNextPage: false, endCursor: null },
              },
            },
          },
        });
      } else if (body.operationName === 'CreateEvent') {
        mutations.push({
          operationName: body.operationName,
          variables: body.variables,
        });
        await route.fulfill({
          json: {
            data: {
              createEvent: {
                id: 'event-new-1',
                title: body.variables.input.title,
                visibility: 'DRAFT',
                startDate: body.variables.input.startDate,
                endDate: body.variables.input.endDate,
              },
            },
          },
        });
      } else {
        await route.fulfill({ json: { data: {} } });
      }
    });

    await page.goto('/events/create');

    // Fill in the title
    const titleInput = page.getByRole('textbox', { name: /title/i }).or(
      page.locator('input[name="title"]'),
    ).first();
    await titleInput.fill('Summer Music Festival');

    // Fill in start date
    const startDateInput = page.locator('input[type="datetime-local"]').first();
    await startDateInput.fill('2025-07-15T18:00');

    // Fill in end date
    const endDateInput = page.locator('input[type="datetime-local"]').nth(1);
    await endDateInput.fill('2025-07-15T23:00');

    // Select company
    const companySelect = page.locator('select[aria-label*="ompan" i]').or(
      page.locator('select[name="companyId"]'),
    ).first();
    await companySelect.selectOption('company-1');

    // Wait for venues to load after company selection
    await page.waitForTimeout(300);

    // Select venue
    const venueSelect = page.locator('select[aria-label*="enue" i]').or(
      page.locator('select[name="venueId"]'),
    ).first();
    await venueSelect.selectOption('venue-1');

    // Submit the form
    const submitButton = page.getByRole('button', { name: /create|submit/i }).first();
    await submitButton.click();

    // Verify the mutation was called
    await page.waitForTimeout(500);
    expect(mutations.length).toBeGreaterThan(0);
    expect(mutations[0].operationName).toBe('CreateEvent');
    expect(mutations[0].variables.input.title).toBe('Summer Music Festival');
  });

  test('on event detail page with DRAFT visibility, click Publish button and confirm', async ({
    page,
    context,
  }) => {
    await setupAuth(page, context);

    const mutations: { operationName: string; variables: Record<string, unknown> }[] = [];

    await page.route('**/graphql', async (route) => {
      const body = JSON.parse(route.request().postData() || '{}');

      if (body.operationName === 'Event') {
        await route.fulfill({
          json: {
            data: {
              event: {
                id: 'event-1',
                title: 'Draft Concert',
                description: 'A draft event',
                category: 'Music',
                tags: ['concert'],
                startDate: '2025-08-01T20:00:00Z',
                endDate: '2025-08-01T23:00:00Z',
                visibility: 'DRAFT',
                metadata: null,
                company: { id: 'company-1', name: 'Test Company', logoUrl: null },
                venue: {
                  id: 'venue-1',
                  name: 'Main Arena',
                  address: '123 Main St',
                  capacity: 5000,
                  layoutType: 'GENERAL_ADMISSION',
                  latitude: null,
                  longitude: null,
                },
                createdAt: '2025-01-01T10:00:00Z',
                updatedAt: '2025-01-01T10:00:00Z',
              },
            },
          },
        });
      } else if (body.operationName === 'EventTicketTypes') {
        await route.fulfill({
          json: { data: { eventTicketTypes: [] } },
        });
      } else if (body.operationName === 'PublishEvent') {
        mutations.push({
          operationName: body.operationName,
          variables: body.variables,
        });
        await route.fulfill({
          json: {
            data: {
              publishEvent: { id: 'event-1', visibility: 'PUBLISHED' },
            },
          },
        });
      } else {
        await route.fulfill({ json: { data: {} } });
      }
    });

    await page.goto('/events/event-1');

    // Wait for the page to load
    await expect(page.getByText('Draft Concert')).toBeVisible();

    // Click the Publish button
    const publishButton = page.getByRole('button', { name: /publish/i }).first();
    await publishButton.click();

    // Confirm in the dialog
    const confirmButton = page.getByRole('button', { name: /confirm/i }).or(
      page.locator('[role="dialog"] button').filter({ hasText: /publish|confirm/i }),
    ).first();
    await confirmButton.click();

    // Verify the mutation was called
    await page.waitForTimeout(300);
    expect(mutations.length).toBeGreaterThan(0);
    expect(mutations[0].operationName).toBe('PublishEvent');
    expect(mutations[0].variables.id).toBe('event-1');
  });

  test('on event detail page with PUBLISHED visibility, click Archive button and confirm', async ({
    page,
    context,
  }) => {
    await setupAuth(page, context);

    const mutations: { operationName: string; variables: Record<string, unknown> }[] = [];

    await page.route('**/graphql', async (route) => {
      const body = JSON.parse(route.request().postData() || '{}');

      if (body.operationName === 'Event') {
        await route.fulfill({
          json: {
            data: {
              event: {
                id: 'event-2',
                title: 'Published Festival',
                description: 'A published event',
                category: 'Festival',
                tags: ['festival', 'summer'],
                startDate: '2025-09-01T16:00:00Z',
                endDate: '2025-09-02T02:00:00Z',
                visibility: 'PUBLISHED',
                metadata: null,
                company: { id: 'company-1', name: 'Test Company', logoUrl: null },
                venue: {
                  id: 'venue-1',
                  name: 'Main Arena',
                  address: '123 Main St',
                  capacity: 5000,
                  layoutType: 'GENERAL_ADMISSION',
                  latitude: null,
                  longitude: null,
                },
                createdAt: '2025-01-01T10:00:00Z',
                updatedAt: '2025-06-01T10:00:00Z',
              },
            },
          },
        });
      } else if (body.operationName === 'EventTicketTypes') {
        await route.fulfill({
          json: { data: { eventTicketTypes: [] } },
        });
      } else if (body.operationName === 'ArchiveEvent') {
        mutations.push({
          operationName: body.operationName,
          variables: body.variables,
        });
        await route.fulfill({
          json: {
            data: {
              archiveEvent: { id: 'event-2', visibility: 'ARCHIVED' },
            },
          },
        });
      } else {
        await route.fulfill({ json: { data: {} } });
      }
    });

    await page.goto('/events/event-2');

    // Wait for the page to load
    await expect(page.getByText('Published Festival')).toBeVisible();

    // Click the Archive button
    const archiveButton = page.getByRole('button', { name: /archive/i }).first();
    await archiveButton.click();

    // Confirm in the dialog
    const confirmButton = page.getByRole('button', { name: /confirm/i }).or(
      page.locator('[role="dialog"] button').filter({ hasText: /archive|confirm/i }),
    ).first();
    await confirmButton.click();

    // Verify the mutation was called
    await page.waitForTimeout(300);
    expect(mutations.length).toBeGreaterThan(0);
    expect(mutations[0].operationName).toBe('ArchiveEvent');
    expect(mutations[0].variables.id).toBe('event-2');
  });
});
