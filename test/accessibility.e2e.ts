import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

// Main screens of the local demo, including a detail view and an open dialog.
const pages: { name: string; hash: string; ready: (page: Page) => Promise<void> }[] = [
  { name: 'overview', hash: '#overview', ready: page => expect(page.locator('.recharts-area-curve').first()).toBeVisible() },
  { name: 'service desk', hash: '#service-desk', ready: page => expect(page.getByRole('row').nth(1)).toBeVisible() },
  { name: 'ticket detail', hash: '#service-desk/IT-1042', ready: page => expect(page.getByRole('heading', { level: 1 })).toBeVisible() },
  { name: 'IT assets', hash: '#assets', ready: page => expect(page.getByRole('row').nth(1)).toBeVisible() },
  { name: 'asset detail', hash: '#assets/AST-022', ready: page => expect(page.getByRole('heading', { level: 1 })).toBeVisible() },
  { name: 'onboarding', hash: '#onboarding', ready: async page => { await page.locator('details.checks summary').first().click() } },
  { name: 'knowledge base', hash: '#knowledge-base', ready: page => expect(page.locator('.kb-results li').first()).toBeVisible() },
  { name: 'knowledge article', hash: '#knowledge-base/vpn', ready: page => expect(page.getByRole('heading', { level: 1 })).toBeVisible() },
  { name: 'settings', hash: '#settings', ready: page => expect(page.getByRole('heading', { level: 1 })).toBeVisible() },
  { name: 'new ticket dialog', hash: '#service-desk', ready: async page => {
    await page.locator('.page-heading .button.primary').click()
    await expect(page.getByRole('dialog')).toBeVisible()
  } },
]

for (const [locale, lang] of [['en-US', 'en'], ['de-DE', 'de']] as const) {
  test.describe(`accessibility (${lang})`, () => {
    test.use({ locale, timezoneId: 'Europe/Berlin', reducedMotion: 'reduce' })

    for (const { name, hash, ready } of pages) {
      test(`${name} has no WCAG 2.1 A/AA violations`, async ({ page }) => {
        await page.goto('/' + hash)
        await expect(page.locator('html')).toHaveAttribute('lang', lang)
        await ready(page)
        const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
        const summary = results.violations.map(violation => `${violation.id}: ${violation.nodes.map(node => node.target.join(' ')).join(', ')}`)
        expect(summary).toEqual([])
      })
    }
  })
}
