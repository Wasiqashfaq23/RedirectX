import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests/playwright',
  outputDir: 'test-results/playwright/artifacts',
  timeout: 90_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [
    ['list'],
    ['json', { outputFile: 'test-results/playwright/results.json' }],
  ],
  use: {
    baseURL: process.env.TEST_APP_ORIGIN ?? 'http://localhost:5173',
    headless: true,
    launchOptions: {
      executablePath: process.env.CHROME_PATH ?? '/opt/google/chrome/google-chrome',
      args: ['--no-sandbox', '--disable-dev-shm-usage'],
    },
    screenshot: 'off',
    trace: 'off',
    video: 'off',
  },
});
