import { writeFile, readdir, readFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
const assets = (await readdir('dist/assets')).map((n) => '/assets/' + n)
const hash = createHash('sha256')
  .update(await readFile('dist/index.html'))
  .update(assets.join())
  .digest('hex')
const files = [
  '/',
  '/manifest.webmanifest',
  '/luup.svg',
  '/apple-touch-icon.png',
  '/luup-192.png',
  '/luup-512.png',
  ...assets,
]
await writeFile(
  'dist/sw.js',
  'const cacheName="luup-shell-' +
    hash +
    '", files=' +
    JSON.stringify(files) +
    ';\n' +
    (await readFile('scripts/sw.js', 'utf8')),
)
