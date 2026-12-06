
import { defineConfig, devices } from '@playwright/test';
import { resolve } from 'node:path';
import { loadEnv } from 'vite';

const e2eEnv = loadEnv('e2e', process.cwd(), '');
const serviceEnv = loadEnv('e2e', resolve(process.cwd(), 'e2e'), '');
const baseURL = process.env.BASE_URL ?? e2eEnv.PLAYWRIGHT_BASE_URL ?? 'http://localhost:3300';

process.env.E2E_LOGIN_EMAIL ||= serviceEnv.E2E_BOOTSTRAP_ADMIN_EMAIL ?? '';
process.env.E2E_LOGIN_PASSWORD ||= serviceEnv.E2E_BOOTSTRAP_ADMIN_PASSWORD ?? '';

export default defineConfig({
  testDir: './e2e/tests',

  fullyParallel: false,

  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 1 : undefined,

  reporter: [
    ['list'],
    ['html', { open: 'never' }],
  ],

  use: {
    baseURL,

    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',

    ...devices['Desktop Chrome'],
  },

  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],

  outputDir: './test-results',
  webServer: {
    command: 'npm run dev -- --config vite.e2e.config.ts --mode e2e',
    url: baseURL,
    reuseExistingServer: false,
    timeout: 120_000,
    env: {
      E2E_BACKEND_URL: e2eEnv.E2E_BACKEND_URL ?? 'http://localhost:18080',
      E2E_FRONTEND_PORT: e2eEnv.E2E_FRONTEND_PORT ?? '3300',
    },
  },
});
