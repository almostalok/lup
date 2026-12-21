import { _electron as electron, chromium, expect } from '@playwright/test'
import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
// Runs with an isolated profile. Android mode uses the built frontend in Chromium.
const mobile = process.argv.includes('android')
const browser = mobile
  ? await chromium.launch({ channel: 'msedge', args: ['--enable-unsafe-swiftshader'] })
  : await electron.launch({
      executablePath: path.resolve('build/Luup-win32-x64/Luup.exe'),
      args: [
        '--user-data-dir=' + (await mkdtemp(path.join(tmpdir(), 'Luup-setup-'))),
        '--enable-unsafe-swiftshader',
      ],
    })
try {
  const page = mobile
    ? await browser.newPage({
        viewport: { width: 390, height: 844 },
        hasTouch: true,
        isMobile: true,
        deviceScaleFactor: 2,
      })
    : await browser.firstWindow()
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  if (mobile) {
    await page.addInitScript(() =>
      Object.assign(window, { androidBridge: {}, Capacitor: { PluginHeaders: [] } }),
    )
    await page.route('https://localhost/**', (route) => {
      const file = new URL(route.request().url()).pathname
      if (!/^\/(assets\/)?[a-z0-9_.-]+$/i.test(file) || file.includes('..')) return route.abort()
      return route.fulfill({ path: path.resolve('dist', file.slice(1)) })
    })
    await page.goto('https://localhost/index.html')
  }
  await expect(page.getByRole('link', { name: 'Android APK' })).toHaveCount(0)
  await expect(page.locator('canvas[data-ready=true]')).toBeVisible({ timeout: 12000 })
  const tap = (name) => page.getByRole('button', { name, exact: true }).click()

  await tap('Explore sample')
  await expect(page.locator('.hero canvas[data-ready=true]')).toBeVisible({ timeout: 12000 })
  await page.evaluate(() => {
    const draw = WebGL2RenderingContext.prototype.drawElements
    window.calls = 0
    WebGL2RenderingContext.prototype.drawElements = function (...args) {
      window.calls++
      return draw.apply(this, args)
    }
  })
  const calls = () => page.evaluate(() => window.calls)
  const target = mobile ? 'Phone' : 'PC'
  const year = await page.locator('nav button').nth(2).innerText()

  const cdp = await page.context().newCDPSession(page)
  async function heap() {
    await cdp.send('HeapProfiler.collectGarbage')
    return Math.round((await cdp.send('Runtime.getHeapUsage')).usedSize / 1024)
  }
  if (process.argv.includes('--stress')) {
    for (let batch = 1; batch <= 6; batch++) {
      for (let i = 0; i < 10; i++)
        for (const tab of ['Week', year.trim(), 'Notes', 'Me', 'Today']) await tap(tab)
      await page.waitForTimeout(900)
      await expect(page.locator('canvas')).toHaveCount(1)
      console.log(target, batch * 50, 'switches, heap KiB', await heap())
    }
    expect(errors).toEqual([])
  } else {
    const before = await heap()
    const stats = await page.evaluate(async () => {
      const proto = WebGL2RenderingContext.prototype,
        clear = proto.clear
      const frames = []
      proto.clear = function (...args) {
        frames.push(performance.now())
        return clear.apply(this, args)
      }
      for (let n = 0; n < 8; n++) {
        document.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, clientX: n * 30 }))
        await new Promise((r) => setTimeout(r, 400))
      }
      proto.clear = clear
      const gaps = frames
        .slice(1)
        .map((t, i) => t - frames[i])
        .sort((a, b) => a - b)
      return {
        frames: frames.length,
        median: gaps[Math.floor(gaps.length * 0.5)],
        p95: gaps[Math.floor(gaps.length * 0.95)],
        side: document.querySelector('canvas').width,
      }
    })
    for (let i = 0; i < 2; i++)
      for (const tab of ['Week', year.trim(), 'Notes', 'Me', 'Today']) await tap(tab)
    await page.waitForTimeout(12000)
    const idle = await calls()
    await page.waitForTimeout(1500)
    const idleDraws = (await calls()) - idle
    console.log(target, stats, 'idle draw calls', idleDraws, 'JS heap KiB', before, await heap())
    expect(errors).toEqual([])
    expect(stats.frames).toBeGreaterThan(0)
    expect(idleDraws).toBe(0)
    await tap('Week')
    await expect.poll(calls).toBeGreaterThan(idle)
  }
} finally {
  await browser.close()
}
