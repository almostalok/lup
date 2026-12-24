import { test, expect, type Page } from '@playwright/test'

const click = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).click()
test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 11, 15, 13, 27))
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('./?app')
  await click(page, 'Explore sample')
})

test('one decorative canvas follows navigation and pauses for editing and dialogs', async ({ page }) => {
  const canvas = page.locator('.scene canvas')
  const original = await canvas.elementHandle()
  for (const [tab, card] of [
    ['Week', 'week-heading'],
    ['2027', 'word'],
    ['Me', 'identity'],
    ['Today', 'hero'],
    ['Projects', 'project-banner'],
    ['Notes', 'note-head'],
  ]) {
    await click(page, tab)
    await expect(page.locator('.' + card + ' .scene canvas')).toHaveCount(1)
    expect(await canvas.evaluate((current, initial) => current === initial, original)).toBe(true)
    await expect(page.locator('.scene-slot')).toHaveCSS('pointer-events', 'none')
  }
  const scene = page.locator('.scene')
  await click(page, 'New note')
  await expect(scene).toHaveAttribute('data-still', 'true')
  await page.getByLabel('Note text').fill('Keep writing')
  await click(page, 'Search planner')
  await expect(scene).toHaveAttribute('data-still', 'true')
  await page.keyboard.press('Escape')
  await click(page, 'Today')
  await expect(scene).toHaveAttribute('data-still', 'false')
  await click(page, 'Notes')
  await expect(page.getByLabel('Note text')).toHaveValue('Keep writing')
})
test('phone motion preference survives restart and solid mode releases the canvas', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await click(page, 'Appearance')
  await click(page, 'Pause motion')
  await click(page, 'Done')
  await page.reload()
  await expect(page.locator('.scene')).toHaveAttribute('data-still', 'true')
  await expect(page.locator('.glass-static')).toHaveCSS('opacity', '1')
  await click(page, 'Appearance')
  await click(page, 'Solid')
  await expect(page.locator('canvas')).toHaveCount(0)
  await click(page, 'Liquid glass')
  await click(page, 'Enable motion')
  await click(page, 'Done')
  await expect(page.locator('.scene')).toHaveAttribute('data-still', 'false')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(page.locator('.scene')).toHaveAttribute('data-still', 'true')
})
test('compact layouts keep planner controls clear of the artwork', async ({ page }) => {
  for (const width of [320, 390, 781, 1024, 1400]) {
    await page.setViewportSize({ width, height: 780 })
    await click(page, 'Today')
    const ring = await page.locator('.hero .ring').boundingBox()
    const date = await page.locator('.hero .row small').last().boundingBox()
    expect.soft(ring!.y + ring!.height).toBeLessThanOrEqual(date!.y)
    await click(page, 'Notes')
    const add = page.getByRole('button', { name: 'New note' })
    expect.soft(await add.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
    await expect(add).toBeInViewport()
  }
})

test('automatic idle stops motion until interaction without changing preferences', async ({ page }) => {
  const art = page.locator('.scene .art-stage')
  await expect(art).toHaveAttribute('data-sleeping', 'true', { timeout: 12500 })
  await expect(art.locator('.orbit')).toHaveCSS('animation-play-state', 'paused')
  await page.mouse.move(120, 145)
  await expect(art).toHaveAttribute('data-sleeping', 'false')
  await expect(page.locator('.planner')).toHaveAttribute('data-paused', 'false')
})
test('no matches can be cleared without losing the note', async ({ page }) => {
  await click(page, 'Notes')
  await click(page, 'New note')
  await page.getByLabel('Note text').fill('An idea')
  await page.getByLabel('Search notes').fill('xyz')
  await click(page, 'Clear search')
  await expect(page.getByLabel('Note text')).toHaveValue('An idea')
})
