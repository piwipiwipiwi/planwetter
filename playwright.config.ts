import { defineConfig, devices } from '@playwright/test'
import { SESSION_FILE } from './tests/session'

// Critical-path E2E suite (added by /e2e-tests, 2026-12-09).
// - "public": journeys without a session, in desktop Chrome and mobile Safari.
// - "signed-in-*": journeys with the session the user saved once with `npm run test:e2e:login`
//   (Turnstile and the password stay with the user). They share one test account, so they
//   run one after another (dependencies), never in parallel, and only in Chrome.
export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: 'html',
  use: {
    baseURL: 'http://localhost:3000',
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'public',
      testMatch: /PROJ-1-.*\.spec\.ts/,
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'public-mobile',
      testMatch: /PROJ-1-.*\.spec\.ts/,
      use: { ...devices['iPhone 13'] },
    },
    {
      name: 'signed-in-overview',
      testMatch: /PROJ-2-.*\.spec\.ts/,
      use: { ...devices['Desktop Chrome'], storageState: SESSION_FILE },
    },
    {
      name: 'signed-in-thresholds',
      testMatch: /PROJ-3-.*\.spec\.ts/,
      dependencies: ['signed-in-overview'],
      use: { ...devices['Desktop Chrome'], storageState: SESSION_FILE },
    },
  ],
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:3000',
    reuseExistingServer: !process.env.CI,
  },
})
