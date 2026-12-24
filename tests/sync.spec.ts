import jsQR from 'jsqr'
import { PNG } from 'pngjs'
import { webkit, devices, test, expect, type Page } from '@playwright/test'
import { _electron as electron } from '@playwright/test'
import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fixture } from '../scripts/test-db.mjs'
import AxeBuilder from '@axe-core/playwright'
const click = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).click()
test('Windows, iPhone and Android share a versioned planner, reconcile offline changes and flag conflicts', async ({
  browser,
  baseURL,
}) => {
  test.setTimeout(110000)
  const safari = process.env.LUUP_WEBKIT ? await webkit.launch({ channel: undefined }) : null
  const desktop =
    process.env.LUUP_NATIVE === '1'
      ? await electron.launch({
          executablePath: path.resolve('build/Luup-win32-x64/Luup.exe'),
          args: [
            '--user-data-dir=' + (await mkdtemp(path.join(tmpdir(), 'Luup-pair-'))),
            '--disable-gpu',
          ],
        })
      : null
  const { mf, key } = await fixture()
  const host = 'https://luup-test.local.workers.dev'
  const read = async () =>
    (
      await (
        await mf.dispatchFetch(host + '/read', {
          method: 'POST',
          headers: { authorization: 'Bearer ' + key },
          body: JSON.stringify({ revision: 0 }),
        })
      ).json()
    ).planner
  try {
    const open = async (width: number, scan?: string) => {
      const native = width === 1300 && desktop
      const page = native
        ? await native.firstWindow()
        : await (await browser.newContext({ viewport: { width, height: 900 } })).newPage()
      if (scan)
        await page.addInitScript((value) => {
          Object.assign(window, {
            androidBridge: {},
            Capacitor: {
              PluginHeaders: [{ name: 'PairScanner', methods: [{ name: 'scan', rtype: 'promise' }] }],
              nativePromise: async (plugin: string, method: string) => {
                if (plugin !== 'PairScanner' || method !== 'scan') throw Error()
                return { value }
              },
            },
          })
        }, scan)
      await page.route(host + '/**', async (route) => {
        const r = route.request()
        const response = await mf.dispatchFetch(r.url(), {
          method: r.method(),
          headers: r.headers(),
          body: r.postData() || undefined,
        })
        await route.fulfill({
          status: response.status,
          headers: Object.fromEntries(response.headers),
          body: await response.text(),
        })
      })
      if (width === 360 && process.env.LUUP_APK_ASSETS) {
        const dir = path.resolve(process.env.LUUP_APK_ASSETS)
        await page.route('https://localhost/**', (route) => {
          const file = new URL(route.request().url()).pathname
          if (!/^\/(assets\/)?[a-z0-9_.-]+$/i.test(file) || file.includes('..')) return route.abort()
          return route.fulfill({ path: path.join(dir, file.slice(1)) })
        })
        await page.goto('https://localhost/index.html')
      } else if (!native) await page.goto(baseURL! + '?app')
      await click(page, 'Already using Luup? Sync a device')
      if (scan) await click(page, 'Scan QR code')
      else {
        await page.getByLabel('Pairing code').fill(host.slice(8) + ':' + key)
        await click(page, 'Pair device')
      }
      await expect(page.locator('.sync-panel h3')).toHaveText('Synced', { timeout: 8000 })
      if (!native)
        expect(await page.evaluate(() => document.body.scrollWidth)).toBeLessThanOrEqual(width)
      return page
    }
    const pc = await open(1300)
    const name = (p: Page) => p.getByLabel('First name', { exact: true })
    const book = (p: Page) => p.getByLabel('Current book')
    await name(pc).fill('Morgan')
    await expect.poll(async () => (await read())?.name).toBe('Morgan')
    await click(pc, 'Show QR code')
    const qr = PNG.sync.read(await pc.locator('.qr-panel svg').screenshot({ timeout: 7000 }))
    const scanned = jsQR(new Uint8ClampedArray(qr.data), qr.width, qr.height)?.data
    expect(scanned?.startsWith('luup:pair:v1:')).toBe(true)
    expect(scanned?.includes(key)).toBe(false)
    const phone = await open(360, scanned)
    await expect(pc.getByRole('dialog')).toContainText('QR used or replaced', { timeout: 6000 })
    await click(pc, 'Close')
    await expect(name(phone)).toHaveValue('Morgan')
    expect((await new AxeBuilder({ page: phone }).include('.sync-panel').analyze()).violations).toEqual(
      [],
    )
    for (const mode of ['photo', 'manual']) {
      await click(pc, 'Show QR code')
      const ios = mode === 'photo' && safari
      const target = ios
        ? await ios.newPage({ ...devices['iPhone 13'] })
        : await browser.newPage({ viewport: { width: 390, height: 844 } })
      await target.route(host + '/**', async (route) => {
        const r = route.request()
        const response = await mf.dispatchFetch(r.url(), {
          method: r.method(),
          headers: r.headers(),
          body: r.postData() || undefined,
        })
        await route.fulfill({
          status: response.status,
          headers: Object.fromEntries(response.headers),
          body: await response.text(),
        })
      })
      if (ios)
        await target.addInitScript(() => Object.defineProperty(navigator, 'standalone', { value: true }))
      await target.goto(baseURL! + '?app')
      await click(target, 'Already using Luup? Sync a device')
      if (mode === 'photo') {
        await target
          .locator(ios ? '.sync-panel input[capture]' : '.sync-panel input[type=file]:not([capture])')
          .setInputFiles({
            name: 'qr.png',
            mimeType: 'image/png',
            buffer: await pc.locator('.qr-panel svg').screenshot(),
          })
      } else {
        await pc.locator('.qr-panel summary').click()
        await target.getByLabel('Pairing code').fill(await pc.getByLabel('One-time code').inputValue())
        await click(target, 'Pair device')
      }
      await expect(name(target)).toHaveValue('Morgan')
      await expect(target.locator('.sync-panel h3')).toHaveText('Synced')
      await click(pc, 'Close')
      if (mode === 'photo') {
        await click(pc, 'Projects')
        await click(pc, 'New project')
        await pc.getByLabel('Project name').fill('Test launch')
        await click(pc, 'Create project')
        await expect.poll(async () => (await read()).projects[0]?.title).toBe('Test launch')
        await click(pc, 'Notes')
        await click(pc, 'Idea board')
        await click(pc, 'Sticky note')
        await pc.getByLabel('Sticky note text').fill('Desktop idea')
        await expect.poll(async () => (await read()).workspace.board[0]?.body).toBe('Desktop idea')
        await click(pc, 'Me')
        for (const client of [phone, target]) {
          await click(client, 'Sync now')
          await expect(client.locator('.sync-panel h3')).toHaveText('Synced')
          await click(client, 'Projects')
          await expect(client.locator('.project-detail h2')).toHaveText('Test launch', { timeout: 9000 })
          await click(client, 'Notes')
          await click(client, 'Idea board')
          await expect(client.getByLabel('Sticky note text')).toHaveValue('Desktop idea', {
            timeout: 9000,
          })
        }
        await click(phone, 'Today')
        await click(phone, 'Edit dashboard')
        await click(phone, 'New card')
        await phone.getByLabel('Card title').fill('Android card')
        await click(phone, 'Save card')
        await click(phone, 'Finish editing')
        await click(phone, 'Me')
        await expect.poll(async () => (await read()).workspace.cards[0]?.title).toBe('Android card')
        await click(target, 'Me')
        await click(target, 'Sync now')
        await click(target, 'Today')
        await target.getByLabel('Android card', { exact: true }).fill('Edited on iPhone')
        await expect.poll(async () => (await read()).workspace.cards[0]?.body).toBe('Edited on iPhone')
        for (const client of [pc, phone]) {
          await click(client, 'Sync now')
          await click(client, 'Today')
          await expect(client.getByLabel('Android card', { exact: true })).toHaveValue(
            'Edited on iPhone',
          )
          await click(client, 'Me')
        }
      }
      await target.close()
    }
    await phone.context().setOffline(true)
    await book(phone).fill('Dune')
    await name(pc).fill('Jo')
    await expect.poll(async () => (await read())?.name).toBe('Jo')
    await phone.context().setOffline(false)
    await expect.poll(async () => (await read())?.book).toBe('Dune')
    await expect(name(phone)).toHaveValue('Jo')
    await click(pc, 'Sync now')
    await expect(book(pc)).toHaveValue('Dune')
    await phone.context().setOffline(true)
    await book(phone).fill('Cloud Atlas')
    await book(pc).fill('The Hobbit')
    await expect.poll(async () => (await read())?.book).toBe('The Hobbit')
    await phone.context().setOffline(false)
    await click(phone, 'Use cloud')
    await click(phone, 'Confirm replacement')
    await expect(book(phone)).toHaveValue('The Hobbit')
    await click(phone, 'Disconnect')
    await expect(phone.getByText('Pair device')).toBeVisible()
    await book(phone).fill('Private')
    await phone.reload()
    await click(phone, 'Me')
    await expect(book(phone)).toHaveValue('Private')
    expect((await read())?.book).toBe('The Hobbit')
    if (!desktop) await pc.context().close()
    await phone.context().close()
  } finally {
    await safari?.close()
    await desktop?.close()
    await mf.dispose()
  }
})
