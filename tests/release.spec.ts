import { test, expect } from '@playwright/test'

test('bundles graphics locally and keeps animated backgrounds off working controls', async ({
  page,
  baseURL,
}) => {
  const requests: string[] = []
  const failures: string[] = []
  page.on('pageerror', (error) => failures.push(error.message))
  page.on('request', (req) => {
    if (new URL(req.url()).origin !== new URL(baseURL!).origin) requests.push(req.url())
  })
  page.on('response', (response) => {
    if (response.status() >= 400) failures.push(response.url())
  })
  await page.clock.setFixedTime(new Date(2026, 11, 15, 13, 27))
  await page.setViewportSize({ width: 1360, height: 920 })
  await page.goto('./?app')
  await page.getByRole('button', { name: 'Explore sample', exact: true }).click()
  for (const view of ['Today', '2027']) {
    await page.getByRole('button', { name: view, exact: true }).click()
    await page.mouse.move(0, 0)
    await page.evaluate(() => document.fonts.ready)
    expect(await page.evaluate(() => document.fonts.check('15px Archivo'))).toBe(true)
    expect(
      await page
        .locator('main *:not(section, .scene-slot, .scene-slot *)')
        .evaluateAll(
          (nodes) =>
            nodes.filter(
              (n) =>
                getComputedStyle(n).backgroundImage.includes('gradient') ||
                getComputedStyle(n).animationName !== 'none',
            ).length,
        ),
    ).toBe(0)
    if (process.env.LUP_SCREENSHOTS === '1')
      await page.screenshot({ path: 'docs/' + view + '.png', fullPage: true })
  }
  expect(requests).toEqual([])
  expect(failures).toEqual([])
})
test('Liquid glass defaults on and can be switched without changing planner data', async ({ page }) => {
  await page.goto('./?app')
  await page.getByRole('button', { name: 'Explore sample', exact: true }).click()
  const panel = page.locator('.hero')
  await expect(panel).toBeVisible()
  const finish = () => panel.evaluate((el) => getComputedStyle(el).backdropFilter)
  expect(await finish()).toContain('blur')
  const entry = page.getByRole('checkbox', { name: 'Call the bank' })
  await entry.check()
  await page.getByRole('button', { name: 'Appearance' }).click()
  await page.getByRole('button', { name: 'Solid', exact: true }).click()
  await page.getByRole('button', { name: 'Done', exact: true }).click()
  await page.reload()
  await expect(panel).toBeVisible()
  expect(await finish()).toBe('none')
  await expect(entry).toBeChecked()
  await page.getByRole('button', { name: 'Appearance' }).click()
  await page.getByRole('button', { name: 'Liquid glass', exact: true }).click()
  await page.getByRole('button', { name: 'Blue', exact: true }).click()
  await page.getByRole('button', { name: 'Done', exact: true }).click()
  await page.reload()
  await expect(panel).toBeVisible()
  expect(await finish()).toContain('blur')
  await expect(entry).toBeChecked()
  await expect(page.locator('.hero .big-date span')).toHaveCSS('color', 'rgb(128, 186, 255)')
})
test('glass appearance controls fit a small screen without scrollbars', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await page.goto('./?app')
  await page.getByRole('button', { name: 'Explore sample', exact: true }).click()
  await page.getByRole('button', { name: 'Appearance' }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  expect(
    await dialog.evaluate((el) => [el.scrollWidth - el.clientWidth, el.scrollHeight - el.clientHeight]),
  ).toEqual([0, 0])
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
})

test('Luup clock stays visible at all widths and switches to PM at noon', async ({ page }) => {
  await page.clock.install({ time: new Date(2026, 11, 15, 11, 58) })
  await page.clock.pauseAt(new Date(2026, 11, 15, 11, 59, 59))
  await page.goto('./?app')
  await page.getByRole('button', { name: 'Explore sample', exact: true }).click()
  await expect(page).toHaveTitle(/Luup/)
  const clock = page.locator('header time')
  await expect(clock).toHaveText('11:59 AM')
  await page.clock.fastForward(1000)
  await expect(clock).toHaveText('12:00 PM')
  for (const width of [320, 366, 390, 431, 781, 820, 941, 1021, 1160, 1360]) {
    await page.setViewportSize({ width, height: 800 })
    await expect(clock).toBeInViewport({ ratio: 1 })
    expect(
      await page.locator('.bar').evaluate((el) => el.scrollWidth - el.clientWidth),
      String(width),
    ).toBeLessThanOrEqual(1)
  }
})
