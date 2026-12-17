import { defineConfig, devices } from '@playwright/test'

const baseURL = process.env.FEMO_TEST_URL ?? 'http://127.0.0.1:3017'

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: 'html',
  webServer: process.env.FEMO_TEST_URL
    ? undefined
    : {
        command: process.env.FEMO_TEST_PRODUCTION
          ? 'node .output/server/index.mjs'
          : 'node node_modules/nuxt/bin/nuxt.mjs dev --host 127.0.0.1 --port 3017',
        url: baseURL,
        reuseExistingServer: !process.env.CI,
        env: { FEMO_PREVIEW_MODE: '1', NITRO_HOST: '127.0.0.1', NITRO_PORT: '3017' }
      },
  use: {
    baseURL,
    trace: 'on-first-retry'
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] }
    }
  ]
})
