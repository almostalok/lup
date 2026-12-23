import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

test('landing has an accessible tour, download links and an independent planner entry', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('./')
  await expect(page.getByRole('heading', { level: 1 })).toContainText('rhythm')
  await expect(page.getByRole('button', { name: 'Enable motion' })).toBeVisible()
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze()
  expect(violations.map((v) => [v.id, v.nodes[0].target, v.nodes[0].failureSummary])).toEqual([])
  await page.getByText('See it in action').click()
  for (const label of ['Week', 'Year', 'Today']) {
    await page.getByRole('button', { name: label, exact: true }).click()
    const preview = page.getByRole('button', { name: 'Enlarge ' + label + ' preview' })
    await expect(preview.locator('img')).toHaveJSProperty('complete', true)
    await preview.click()
    await expect(page.getByRole('dialog')).toBeVisible()
    await page.keyboard.press('Escape')
  }
  await page.getByText('How do I sync my devices?').click()
  await expect(page.locator('details[open] p')).toContainText('QR code')
  for (const [name, file] of [
    ['Windows installer', 'Luup-Setup-0.11.0.exe'],
    ['Android APK', 'Luup-Android-0.11.0.apk'],
    ['Mac · Apple silicon', 'Luup-macOS-arm64-0.11.0.dmg'],
    ['Mac · Intel', 'Luup-macOS-x64-0.11.0.dmg'],
    ['Linux · x64 DEB', 'Luup-Linux-x64-0.11.0.deb'],
  ]) {
    await expect(page.getByRole('link', { name })).toHaveAttribute(
      'href',
      'https://github.com/almostalok/lup/releases/download/v0.11.0/' + file,
    )
  }
  await page.getByRole('link', { name: 'Open planner' }).click()
  await expect(page.getByRole('button', { name: 'Explore sample', exact: true })).toBeVisible()
})
test('small screens and browsers without WebGL can change scenes and navigate', async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null
  })
  await page.setViewportSize({ width: 320, height: 640 })
  await page.goto('./')
  await page.getByRole('button', { name: 'Pause motion' }).click()
  for (const title of ['a habit', 'big picture', 'rhythm']) {
    await page.getByRole('button', { name: 'Next scene' }).click()
    await expect(page.locator('h1')).toContainText(title)
    await expect(page.locator('.glass-static')).toHaveCSS('background-image', /loop[0-2].*webp/)
    await expect(page.locator('.glass-static')).toHaveCSS('opacity', '1')
    for (const width of [320, 390, 820, 870, 1280]) {
      await page.setViewportSize({ width, height: 800 })
      expect(
        await page
          .locator('h1,.hero-actions,.files,.switcher,.transport')
          .evaluateAll((elements) => elements.every((el) => el.scrollWidth <= el.clientWidth + 1)),
        String(width),
      ).toBe(true)
    }
  }
  await page.setViewportSize({ width: 390, height: 844 })
  await page.getByRole('button', { name: 'Open menu' }).click()
  await page.getByRole('link', { name: 'Sync', exact: true }).click()
  await expect(page.locator('#sync h2')).toBeInViewport()
  await expect(page.locator('nav')).toBeHidden()
})
