import { defineConfig } from '@playwright/test'

const production = process.env.LUP_PRODUCTION === '1'
const baseURL = production ? 'http://127.0.0.1:4180/lup/' : 'http://127.0.0.1:5175/'
export default defineConfig({
  testDir: 'tests',
  timeout: 30000,
  expect: { timeout: 4500 },
  workers: 2,
  use: {
    baseURL,
    channel: process.env.LUP_BROWSER || undefined,
    viewport: { width: 1340, height: 1000 },
    screenshot: 'only-on-failure',
  },
  webServer: {
    command: production
      ? 'npm run preview -- --base=/lup/ --host 127.0.0.1 --port 4180 --strictPort'
      : 'npm run dev -- --host 127.0.0.1 --port 5175 --strictPort',
    url: baseURL,
    reuseExistingServer: !production && !process.env.CI,
  },
})
