import { defineConfig, devices } from '@playwright/test';

const PORT_WEB = process.env.PORT_WEB ? parseInt(process.env.PORT_WEB, 10) : 3000;
const PORT_BACKOFFICE = process.env.PORT_BACKOFFICE
  ? parseInt(process.env.PORT_BACKOFFICE, 10)
  : 3001;
const API_URL = process.env.API_URL || 'http://localhost:4000';

/**
 * See https://playwright.dev/docs/test-configuration.
 */
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  timeout: 60_000,
  reporter: 'html',
  use: {
    trace: 'on-first-retry',
    baseURL: API_URL,
  },

  projects: [
    {
      name: 'web',
      testMatch: /e2e\/web\/.*\.spec\.ts/,
      use: {
        ...devices['Desktop Chrome'],
        baseURL: `http://localhost:${PORT_WEB}`,
      },
    },
    {
      name: 'backoffice',
      testMatch: /e2e\/backoffice\/.*\.spec\.ts/,
      use: {
        ...devices['Desktop Chrome'],
        baseURL: `http://localhost:${PORT_BACKOFFICE}`,
      },
    },
  ],

  /* Run local dev servers before starting the tests */
  webServer: [
    {
      command: 'bash run_in_api.sh mix phx.server',
      url: `${API_URL}/health`,
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
    {
      command: 'pnpm exec nx run web:dev',
      url: `http://localhost:${PORT_WEB}`,
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
    {
      command: 'pnpm exec nx run backoffice:dev',
      url: `http://localhost:${PORT_BACKOFFICE}`,
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
  ],
});
