import { defineConfig, devices } from '@playwright/test';

const PORT = Number(process.env.E2E_FRONTEND_PORT ?? 3100);
// Use `localhost` (not 127.0.0.1): Next's demo-entry redirect rewrites the
// host to localhost, and cookies set for 127.0.0.1 would not follow it.
const baseURL = process.env.E2E_BASE_URL ?? `http://localhost:${PORT}`;
const backendGraphqlUrl =
  process.env.E2E_BACKEND_URL ??
  process.env.BACKEND_GRAPHQL_URL ??
  'http://127.0.0.1:8001/graphql/';

export default defineConfig({
  testDir: './e2e',
  globalSetup: './e2e/global-setup.ts',
  globalTeardown: './e2e/global-teardown.ts',
  timeout: 120_000,
  expect: { timeout: 30_000 },
  fullyParallel: false,
  // Demo sign-in writes the same demo users and cookie jar; run personas serially.
  workers: 1,
  forbidOnly: !!process.env.CI,
  // The demo login hits a hosted database; retry once on transient hiccups.
  retries: 1,
  reporter: process.env.CI
    ? [['github'], ['html', { open: 'never' }]]
    : [['list']],
  use: {
    baseURL,
    trace: 'retain-on-failure',
    video: 'retain-on-failure',
    screenshot: 'only-on-failure',
    actionTimeout: 15_000,
    navigationTimeout: 45_000,
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
      testIgnore: /vendor-.*\.spec\.ts/,
    },
    {
      name: 'mobile-chromium',
      use: { ...devices['Pixel 5'] },
      testMatch: /vendor-.*\.spec\.ts/,
    },
  ],
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : {
        command: `npm run build && npm run start -- -p ${PORT}`,
        url: baseURL,
        reuseExistingServer: !process.env.CI,
        timeout: 120_000,
        env: {
          BACKEND_GRAPHQL_URL: backendGraphqlUrl,
          NEXT_PUBLIC_GRAPHQL_URL: backendGraphqlUrl,
          APP_MODE: 'live',
        },
      },
});
