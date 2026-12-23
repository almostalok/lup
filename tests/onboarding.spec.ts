import { test, expect, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

const tap = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).click()
test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 11, 15, 13, 27))
  await page.goto('./?app')
  await expect(page.getByRole('heading', { name: 'Welcome to Luup.' })).toBeVisible()
})
test('personalizes a first day with live preview and preserves choices across steps', async ({
  page,
}) => {
  await page.getByLabel('First name (optional)').fill('Morgan')
  await expect(page.locator('.preview-greeting')).toContainText('Morgan')
  await tap(page, 'Teal')
  await tap(page, 'Solid')
  await tap(page, 'Continue')
  await tap(page, 'Increase Water goal')
  await tap(page, 'Decrease Movement goal')
  await tap(page, 'Increase Reading goal')
  await tap(page, 'Take a walk')
  await tap(page, 'Continue')
  await page.getByLabel('First priority').fill('Submit artwork')
  await page.getByLabel('First task').fill('Call the printer')
  await page.getByLabel('Time (optional)').fill('16:30')
  await tap(page, 'Back')
  await expect(page.getByRole('button', { name: 'Take a walk' })).toHaveAttribute('aria-pressed', 'true')
  await tap(page, 'Continue')
  await expect(page.getByLabel('First priority')).toHaveValue('Submit artwork')
  await tap(page, 'Open my planner')
  await expect(page.locator('.hero')).toContainText('Morgan')
  await page.reload()
  await expect(page.locator('.hero')).toContainText('Call the printer at 4:30pm')
  await expect(page.locator('.plan .task')).toHaveCount(1)
  await expect(page.getByRole('checkbox', { name: 'Take a walk' })).toBeVisible()
  await expect(page.getByRole('checkbox', { name: 'Submit artwork' })).toBeVisible()
  await expect(page.locator('.water')).toContainText('0/9')
  await expect(page.locator('.move')).toContainText('25 min')
  await expect(page.locator('.reading')).toContainText('0/25 pages')
  await expect(page.locator('.app')).toHaveAttribute('data-finish', 'solid')
  await expect(page.locator('.primary').first()).toHaveCSS('background-color', 'rgb(102, 215, 187)')
})
test('all setup steps fit mobile and pass desktop accessibility checks', async ({ page }) => {
  test.setTimeout(90000)
  for (const step of ['Welcome', 'Goals', 'Plan']) {
    for (const width of [320, 390, 760, 781, 960, 1360]) {
      await page.setViewportSize({ width, height: width > 760 ? 860 : 740 })
      await page.evaluate(() => document.fonts.ready)
      const overflow = await page.evaluate(() =>
        [...document.querySelectorAll('body,main,form,.setup-targets .row,.setup-actions,.setup-colors')]
          .filter((n) => n.scrollWidth > n.clientWidth + 1)
          .map((n) => n.className),
      )
      expect.soft(overflow, step + ' at ' + width).toEqual([])
      if (process.env.LUP_SCREENSHOTS === '1' && (width === 1360 || width === 390)) {
        await page.mouse.move(0, 0)
        const path =
          step === 'Welcome' && width === 1360
            ? 'docs/Welcome.png'
            : 'test-results/' + step + width + '.png'
        await page.screenshot({ path, fullPage: true })
      }
    }
    const { violations } = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze()
    expect
      .soft(
        violations.map((v) => [v.id, v.nodes[0]?.target, v.nodes[0]?.failureSummary]),
        step,
      )
      .toEqual([])
    if (step !== 'Plan') await tap(page, 'Continue')
  }
  await tap(page, 'Open my planner')
  await expect(page.locator('.plan .task')).toHaveCount(0)
})
test('sample detour leaves personal setup untouched and can be reopened', async ({ page }) => {
  await page.getByLabel('First name (optional)').fill('Test')
  await tap(page, 'Continue')
  await tap(page, 'Explore sample')
  await expect(page.locator('.hero')).toContainText('Alex')
  await page.reload()
  await expect(page.locator('.hero')).toContainText('Alex')
  await tap(page, 'Sample Set up')
  await expect(page.getByLabel('First name (optional)')).toHaveValue('')
  await tap(page, 'Start with a blank day')
  await expect(page.locator('.top .checkrow')).toHaveCount(0)
})
test('a second setup cannot replace a planner completed in another tab', async ({ page, context }) => {
  const second = await context.newPage()
  await second.goto('./?app')
  await second.getByLabel('First name (optional)').fill('Second')
  await page.getByLabel('First name (optional)').fill('First')
  await tap(page, 'Start with a blank day')
  await expect(page.locator('.hero')).toContainText('First')
  await tap(second, 'Start with a blank day')
  await expect(second.locator('.hero')).toContainText('First')
  await page.reload()
  await expect(page.locator('.hero')).toContainText('First')
})

test('links to the matching Windows installer and Android APK', async ({ page }) => {
  const base = 'https://github.com/almostalok/lup/releases/download/v0.11.1/'
  for (const [name, file] of [
    ['Windows installer', 'Luup-Setup-0.11.1.exe'],
    ['Android APK', 'Luup-Android-0.11.1.apk'],
  ]) {
    const link = page.getByRole('link', { name })
    await expect(link).toHaveAttribute('href', base + file)
    await expect(link).toBeVisible()
  }
})

test('motion settings and glass scenes follow the setup steps on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.reload()
  const still = page.locator('.glass-static')
  await expect(still).toHaveCSS('opacity', '1')
  await expect(still).toHaveCSS('background-image', /loop0.*webp/)
  await expect(page.locator('.art-bob')).toHaveCSS('animation-name', 'none')
  await tap(page, 'Blue')
  await expect(page.locator('.art-stage')).not.toHaveCSS('filter', 'hue-rotate(0deg)')
  await tap(page, 'Continue')
  await expect(still).toHaveCSS('background-image', /loop1.*webp/)
  await tap(page, 'Continue')
  await expect(still).toHaveCSS('background-image', /loop2.*webp/)
  await tap(page, 'Back')
  await expect(still).toHaveCSS('background-image', /loop1.*webp/)
  await tap(page, 'Enable motion')
  await expect(page.locator('.art-bob')).toHaveCSS('animation-name', 'bob')
  await tap(page, 'Pause motion')
  await expect(page.locator('.orbit')).toHaveCSS('animation-name', 'none')
  await tap(page, 'Back')
  await expect(page.getByRole('button', { name: 'Already using Luup? Sync a device' })).toBeInViewport()
  await tap(page, 'Start with a blank day')
  await expect(page.locator('.welcome')).toHaveCount(0)
  await expect(page.locator('.planner .scene')).toHaveAttribute('data-still', 'true')
})

test('existing users can replay setup without writing any draft values', async ({ page }) => {
  await page.getByLabel('First name (optional)').fill('River')
  await tap(page, 'Start with a blank day')
  await tap(page, 'Me')
  await tap(page, 'Preview setup')
  await expect(page.getByText('Start with a blank day')).toHaveCount(0)
  await page.getByLabel('First name (optional)').fill('Preview')
  await tap(page, 'Solid')
  await tap(page, 'Continue')
  await tap(page, 'Increase Water goal')
  await tap(page, 'Continue')
  await page.getByLabel('First priority').fill('Preview only')
  await tap(page, 'Return to Me')
  await expect(page.getByLabel('First name', { exact: true })).toHaveValue('River')
  await expect(page.getByLabel('Glasses of water')).toHaveValue('8')
  await expect(page.locator('.app')).toHaveAttribute('data-finish', 'glass')
  await tap(page, 'Preview setup')
  await tap(page, 'Exit preview')
  await page.reload()
  await expect(page.locator('.hero')).toContainText('River')
  await expect(page.locator('.top .checkrow')).toHaveCount(0)
})
