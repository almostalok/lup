import { _electron as electron, expect } from '@playwright/test'
import path from 'node:path'
import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
const userData = await mkdtemp(path.join(tmpdir(), 'Luup-test-'))
for (const fresh of [true, false]) {
  const app = await electron.launch({
    executablePath: path.resolve('build/Luup-win32-x64/Luup.exe'),
    args: ['--user-data-dir=' + userData, '--disable-gpu'],
    timeout: 18000,
  })
  try {
    const win = await app.firstWindow({ timeout: 12000 })
    win.on('pageerror', (error) => console.error(error))
    await expect(win).toHaveTitle('Luup')
    expect(await win.evaluate(() => navigator.windowControlsOverlay.visible)).toBe(true)
    if (fresh) {
      await win.getByLabel('First name (optional)').fill('Luup native test')
      await win.getByRole('button', { name: 'Start with a blank day' }).click()
    }
    await expect(win.locator('.hero')).toContainText('Luup native test')
    if (fresh) {
      for (const width of [1400, 1205, 960, 640, 475, 365]) {
        await app.evaluate(
          ({ BrowserWindow }, w) => BrowserWindow.getAllWindows()[0].setSize(w, 820),
          width,
        )
        await expect.poll(() => win.evaluate((w) => Math.abs(innerWidth - w), width)).toBeLessThan(3)
        await expect
          .poll(() =>
            win.evaluate(() => {
              const caption = navigator.windowControlsOverlay.getTitlebarAreaRect()
              const buttons = Array.from(document.querySelectorAll('.bar button'))
              return (
                buttons.every((button) => {
                  const box = button.getBoundingClientRect()
                  return box.top >= caption.height || box.right <= caption.right
                }) && document.documentElement.scrollWidth <= innerWidth
              )
            }),
          )
          .toBe(true)
      }
    }
    await win.getByRole('button', { name: 'Me', exact: true }).click()
    await expect(win.getByRole('heading', { name: 'Device sync' })).toBeVisible()
    expect(
      await win.evaluate(() => window.isSecureContext && !!crypto.randomUUID && !('require' in window)),
    ).toBe(true)
    console.log(fresh ? 'Native startup passed' : 'Personal planner survived Windows restart')
  } finally {
    await app.close()
  }
}
