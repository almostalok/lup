import sharp from 'sharp'
import { readFile, writeFile, readdir } from 'node:fs/promises'
const svg = await readFile('public/luup.svg', 'utf8')
const raster = (n, art = svg) => sharp(Buffer.from(art), { density: 1200 }).resize(n, n).png().toBuffer()
const png = await raster(256)
const header = Buffer.from([0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 1, 0, 32, 0, 0, 0, 0, 0, 22, 0, 0, 0])
header.writeUInt32LE(png.length, 14)
await writeFile('desktop/luup.ico', Buffer.concat([header, png]))
const root = 'android/app/src/main/res/'
for (const folder of await readdir(root)) {
  const dir = root + folder + '/'
  if (folder.startsWith('mipmap-') && !folder.includes('anydpi')) {
    for (const file of await readdir(dir)) {
      if (!file.endsWith('.png')) continue
      const { width } = await sharp(dir + file).metadata()
      const art = file.includes('foreground') ? svg.replace('0 0 40 40', '-11 -11 62 62') : svg
      await writeFile(dir + file, await raster(width, art))
    }
  }
  if (folder.startsWith('drawable') && (await readdir(dir)).includes('splash.png')) {
    const { width, height } = await sharp(dir + 'splash.png').metadata()
    const logo = await raster(Math.round(0.23 * Math.min(width, height)))
    const splash = await sharp({ create: { width, height, channels: 3, background: '#111210' } })
      .composite([{ input: logo }])
      .png()
      .toBuffer()
    await writeFile(dir + 'splash.png', splash)
  }
}
