import { defineConfig } from '@playwright/test'
import e2e from './playwright.config'

// Reuses the demo build and preview server from the browser tests, but only runs the README capture.
export default defineConfig({
  ...e2e,
  testDir: './scripts',
  testMatch: 'screenshots.ts',
  reporter: 'list',
  use: {
    ...e2e.use,
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1,
    locale: 'en-US',
    timezoneId: 'Europe/Berlin',
    colorScheme: 'dark',
    reducedMotion: 'reduce',
    trace: 'off',
    screenshot: 'off',
  },
})
