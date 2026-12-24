import { chromium } from '@playwright/test'
import { preview } from 'vite'
const server = await preview({ preview: { port: 4846, strictPort: true, host: '127.0.0.1' } })
let b
try {
  b = await chromium.launch({ channel: process.env.LUP_BROWSER || undefined })
  for (const width of [1366, 390]) {
    const p = await b.newPage({
      reducedMotion: 'no-preference',
      viewport: { width, height: width > 600 ? 800 : 844 },
      isMobile: width < 600,
      hasTouch: width < 600,
      deviceScaleFactor: width < 600 ? 2 : 1,
    })
    if (process.env.LUP_THROTTLE === '1') {
      const cdp = await p.context().newCDPSession(p)
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 })
      await cdp.send('Emulation.setHardwareConcurrencyOverride', { hardwareConcurrency: 2 })
    }
    await p.addInitScript(() => {
      window.stats = { long: [], shift: 0, draws: 0 }
      new PerformanceObserver((list) =>
        list.getEntries().forEach((e) => window.stats.long.push(e.duration)),
      ).observe({ type: 'longtask', buffered: true })
      new PerformanceObserver((list) =>
        list.getEntries().forEach((e) => {
          if (!e.hadRecentInput) window.stats.shift += e.value
        }),
      ).observe({ type: 'layout-shift', buffered: true })
      const proto = WebGL2RenderingContext.prototype,
        orig = proto.drawElements
      proto.drawElements = function (...args) {
        window.stats.draws++
        return orig.apply(this, args)
      }
    })
    await p.goto('http://127.0.0.1:4846/')
    await p.locator('h1').waitFor()
    await p.waitForTimeout(2000)
    // Draw calls measure rendering activity. Neither these nor the JS heap
    // estimate measure real battery drain or total GPU/process memory.
    const snapshot = () =>
      p.evaluate(() => ({
        light: document.querySelector('.landing').classList.contains('light-scroll'),
        webgl: document.querySelector('canvas')?.dataset.ready,
        draws: window.stats.draws,
        running: document.getAnimations().filter((a) => a.playState === 'running').length,
        bytes: performance.getEntriesByType('resource').reduce((s, r) => s + r.transferSize, 0),
        heapKiB: Math.round(performance.memory.usedJSHeapSize / 1024),
        long: window.stats.long.length,
        cls: window.stats.shift,
      }))
    console.log(width, 'start', await snapshot())
    await p.waitForTimeout(8500)
    console.log(width, 'idle', await snapshot())
    const m = await p.evaluate(async () => {
      const height = document.documentElement.scrollHeight - innerHeight,
        frames = []
      let start, last
      await new Promise((resolve) =>
        requestAnimationFrame(function draw(t) {
          if (!start) start = t
          if (last) frames.push(t - last)
          last = t
          scrollTo({ top: Math.min(1, (t - start) / 5700) * height, behavior: 'instant' })
          if (t - start > 5700) resolve()
          else requestAnimationFrame(draw)
        }),
      )
      return {
        p50: frames.sort((a, b) => a - b)[Math.floor(frames.length * 0.5)],
        p95: frames[Math.floor(frames.length * 0.95)],
        over50: frames.filter((t) => t > 50).length,
      }
    })
    console.log(width, m)
    await p.waitForTimeout(5500)
    console.log(width, 'end', await snapshot())
    await p.close()
  }
} finally {
  await b?.close()
  server.httpServer.close()
}
