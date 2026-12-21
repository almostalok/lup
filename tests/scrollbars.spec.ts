import { expect, test } from '@playwright/test'

test('hides scrollbar chrome but preserves keyboard, wheel and nested scrolling', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 390, height: 640 })
  for (const route of ['./', './?app']) {
    await page.goto(route)
    await expect(page.locator('h1').first()).toBeVisible()
    await expect(page.locator('html')).toHaveCSS('scrollbar-width', 'none')
    await page.keyboard.press('PageDown')
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(0)
  }
  await page.getByRole('button', { name: 'Explore sample' }).click()
  await expect(page.locator('.agenda')).toHaveCSS('scrollbar-width', 'none')
  await page.mouse.move(120, 310)
  await page.mouse.wheel(0, 480)
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(0)
  await page.getByRole('button', { name: 'Notes', exact: true }).click()
  await page.getByRole('button', { name: 'New note' }).click()
  const note = page.getByLabel('Note text')
  await note.fill('Line\n'.repeat(60))
  await expect(note).toHaveCSS('scrollbar-width', 'none')
  await note.press('Control+Home')
  await note.press('Control+End')
  await expect.poll(() => note.evaluate((el) => el.scrollTop)).toBeGreaterThan(0)
  await page.getByRole('button', { name: 'Appearance' }).click()
  await expect(page.getByRole('dialog')).toHaveCSS('scrollbar-width', 'none')
})
