import sharp from 'sharp'
import { readFile, writeFile, readdir } from 'node:fs/promises'
const svg = await readFile('public/luup.svg')
for (const size of [180, 192, 512, 1024]) {
  const icon = await sharp(svg, { density: 2400 })
    .resize(size, size)
    .flatten({ background: '#ff703d' })
    .png()
    .toBuffer()
  await writeFile(
    size === 1024
      ? 'ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png'
      : size === 180
        ? 'public/apple-touch-icon.png'
        : 'public/luup-' + size + '.png',
    icon,
  )
}
const dir = 'ios/App/App/Assets.xcassets/Splash.imageset/'
const logo = await sharp(svg, { density: 1400 }).resize(320).png().toBuffer()
for (const file of await readdir(dir))
  if (file.endsWith('.png'))
    await sharp({ create: { width: 2732, height: 2732, channels: 3, background: '#100d0c' } })
      .composite([{ input: logo }])
      .png()
      .toFile(dir + file)
