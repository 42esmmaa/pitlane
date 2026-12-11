import { defineConfig, devices } from '@playwright/test'

const port = 4182
const baseURL = `http://127.0.0.1:${port}`

export default defineConfig({
  testDir: './test',
  testMatch: '**/*.e2e.ts',
  reporter: process.env.CI ? [['line'], ['html', { open: 'never' }]] : 'list',
  use: {
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    ...devices['Desktop Chrome'],
    baseURL,
    launchOptions: { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE },
  },
  webServer: {
    command: `${process.env.PLAYWRIGHT_USE_EXISTING_BUILD === '1' ? '' : 'pnpm build && '}pnpm preview --host 127.0.0.1 --port ${port} --strictPort`,
    url: baseURL,
    reuseExistingServer: false,
  },
})
