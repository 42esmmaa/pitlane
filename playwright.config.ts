import { defineConfig, devices } from '@playwright/test'

const port = 4182
const baseURL = `http://127.0.0.1:${port}`

export default defineConfig({
  testDir: './test',
  testMatch: '**/*.e2e.ts',
  use: {
    ...devices['Desktop Chrome'],
    baseURL,
    launchOptions: { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE },
  },
  webServer: {
    command: `pnpm build && pnpm preview --host 127.0.0.1 --port ${port} --strictPort`,
    url: baseURL,
    reuseExistingServer: false,
  },
})
