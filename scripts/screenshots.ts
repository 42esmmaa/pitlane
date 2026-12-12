import { expect, test, type Page } from '@playwright/test'

// Seed dates are relative to the first page load. A fixed clock keeps every capture identical.
const fixedNow = new Date('2026-03-10T10:30:00+01:00')

async function open(page: Page, hash: string) {
  await page.clock.setFixedTime(fixedNow)
  await page.goto('/' + hash)
}

async function waitForChart(page: Page) {
  await expect(page.locator('.recharts-area-curve').first()).toBeVisible()
  // Recharts draws the area with its own animation, which reduced motion does not disable.
  await page.waitForTimeout(1_800)
}

// The browser locale selects the UI language and the language of the fictional seed data.
for (const [locale, lang] of [['de-DE', 'de'], ['en-US', 'en']] as const) {
  test.describe(lang, () => {
    test.use({ locale })

    async function capture(page: Page, name: string) {
      await expect(page.locator('html')).toHaveAttribute('lang', lang)
      await page.evaluate(() => document.fonts.ready)
      await page.screenshot({ path: `docs/screenshots/${lang}/${name}.png`, animations: 'disabled', caret: 'hide' })
    }

    test('desktop overview', async ({ page }) => {
      await open(page, '#overview')
      await waitForChart(page)
      await capture(page, 'overview')
    })

    test('desktop service desk ticket', async ({ page }) => {
      await open(page, '#service-desk/IT-1042')
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
      await capture(page, 'service-desk-ticket')
    })

    test('desktop IT assets', async ({ page }) => {
      await open(page, '#assets')
      await expect(page.getByRole('link', { name: /AST-021/ })).toBeVisible()
      await capture(page, 'it-assets')
    })

    test('desktop onboarding', async ({ page }) => {
      await open(page, '#onboarding')
      await expect(page.getByRole('region', { name: 'Maya Reed' })).toBeVisible()
      await capture(page, 'onboarding')
    })

    test('mobile overview', async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 })
      await open(page, '#overview')
      await waitForChart(page)
      await capture(page, 'mobile-overview')
    })
  })
}
