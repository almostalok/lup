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
    ['Windows installer', 'Luup-Setup-0.12.0.exe'],
    ['Android APK', 'Luup-Android-0.12.0.apk'],
    ['Mac · Apple silicon', 'Luup-macOS-arm64-0.12.0.dmg'],
    ['Mac · Intel', 'Luup-macOS-x64-0.12.0.dmg'],
    ['Linux · x64 DEB', 'Luup-Linux-x64-0.12.0.deb'],
  ]) {
    await expect(page.getByRole('link', { name })).toHaveAttribute(
      'href',
      'https://github.com/almostalok/lup/releases/download/v0.12.0/' + file,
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

test('phone scenes and tour swipe horizontally and the sync demo stays local', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const films: string[] = []
  page.on('request', (r) => {
    if (r.url().includes('.mp4')) films.push(r.url())
  })
  await page.goto('./')
  const swipe = async (selector: string, dx: number, dy: number) => {
    await page.locator(selector).evaluate(
      (el, [dx, dy]) => {
        const t = (x: number, y: number) =>
          new Touch({ identifier: 1, target: el, clientX: x, clientY: y })
        el.dispatchEvent(new TouchEvent('touchstart', { bubbles: true, touches: [t(280, 240)] }))
        el.dispatchEvent(
          new TouchEvent('touchend', { bubbles: true, changedTouches: [t(280 + dx, 240 + dy)] }),
        )
      },
      [dx, dy],
    )
  }
  await page.locator('h1').waitFor()
  await swipe('.lead', -80, -170)
  await expect(page.locator('h1')).toContainText('rhythm')
  await swipe('.lead', -120, 20)
  await expect(page.locator('h1')).toContainText('habit')
  await page.locator('.preview').scrollIntoViewIfNeeded()
  await swipe('.preview', -108, -10)
  await expect(page.getByRole('button', { name: 'Week', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await expect
    .poll(() => page.locator('.preview img').evaluate((img) => (img as HTMLImageElement).currentSrc))
    .toContain('mweek-view')
  await page.locator('.case').click()
  await expect(page.locator('.lightbox')).toBeVisible()
  expect(
    await page.locator('.lightbox').evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
  ).toBeTruthy()
  await page.getByLabel('Close preview').click()
  await page.locator('.sync-task').click()
  await expect(page.locator('.sync-task')).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('.phone img')).toHaveAttribute('src', /mdone-view/)
  expect(films).toHaveLength(0)
})

test('dashboard and board previews respond to dragging, editing, resizing and keyboard input', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('./#features')
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const plan = page.locator('.widget-0')
  await button('Move Plan widget').dragTo(page.locator('.widget-1 .demo-grip'))
  await expect(plan).toHaveAttribute('data-column', '1')
  await button('Move Plan widget').press('ArrowDown')
  await expect(plan).toHaveAttribute('data-row', '1')
  const before = await plan.boundingBox()
  await button('Resize Plan widget').click()
  expect((await plan.boundingBox())!.width).toBeGreaterThan(before!.width)
  await button('New card').click()
  await page.getByLabel('New counter card').fill('Sketches')
  await button('Create card').click()
  await button('Increase count').click()
  await expect(page.locator('.widget-3')).toContainText('Sketches1')
  await button('Reset dashboard demo').click()
  await expect(page.locator('.widget-3')).toContainText('Walks3')
  await page.getByRole('link', { name: 'Idea board', exact: true }).click()
  const link = page.locator('.demo-wires path').first()
  const initial = await link.getAttribute('d')
  const handle = button('Move sticky 1')
  await handle.hover()
  const rect = (await handle.boundingBox())!
  await page.mouse.down()
  await page.mouse.move(rect.x + rect.width / 2 + 80, rect.y + rect.height / 2 + 60, { steps: 12 })
  await page.mouse.up()
  await expect(link).not.toHaveAttribute('d', initial!)
  await button('Sticky note').click()
  await page.getByLabel('Sticky note 4').fill('Bring the camera')
  await button('Rearrange ideas').click()
  await expect(page.getByLabel('Sticky note 4')).toHaveValue('Bring the camera')
  await button('Reset board demo').click()
  await expect(page.locator('.demo-paper')).toHaveCount(3)
})
test('QR demo animates a local scan, updates both screens and respects reduced motion', async ({
  page,
}) => {
  const requests: string[] = []
  page.on('request', (r) => {
    if (r.url().includes('workers.dev') || r.method() === 'POST') requests.push(r.url())
  })
  await page.goto('./#sync')
  const stage = page.locator('.devices')
  const run = page.getByRole('button', { name: 'Simulate QR scan' })
  await run.click()
  await expect(stage).toHaveAttribute('data-phase', 'scan')
  await expect(stage).toHaveAttribute('data-phase', 'linked')
  await expect(stage.locator('.pair-camera')).toHaveCount(0)
  await stage.locator('.sync-task').click()
  await expect(stage.locator('.mini-screen img')).toHaveAttribute('src', /done-view/)
  await expect(stage.locator('.phone img')).toHaveAttribute('src', /mdone-view/)
  await page.getByRole('button', { name: 'Reset demo', exact: true }).click()
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(page.locator('.landing')).toHaveAttribute('data-paused', 'true')
  await run.click()
  await expect(stage).toHaveAttribute('data-phase', 'linked', { timeout: 800 })
  expect(requests).toEqual([])
})
