import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: 'tests',
  timeout: 30000,
  expect: { timeout: 4000 },
  use: {
    baseURL: 'http://127.0.0.1:5175',
    channel: process.env.LUP_BROWSER || undefined,
    viewport: { width: 1340, height: 1000 },
    screenshot: 'only-on-failure',
  },
  webServer: {
    command: 'npm run dev -- --host 127.0.0.1 --port 5175 --strictPort',
    url: 'http://127.0.0.1:5175',
    reuseExistingServer: !process.env.CI,
  },
})
