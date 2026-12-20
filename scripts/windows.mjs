import { packager } from '@electron/packager'
import { cp, readFile, mkdtemp } from 'node:fs/promises'
const electron = JSON.parse(await readFile('node_modules/electron/package.json', 'utf8'))
import { mkdir } from 'node:fs/promises'
await mkdir('build', { recursive: true })
const stage = await mkdtemp('build/source-')
await cp('desktop', stage, { recursive: true, force: true })
await cp('dist', stage + '/dist', { recursive: true, force: true })
await packager({
  dir: stage,
  name: 'Luup',
  platform: 'win32',
  arch: 'x64',
  electronVersion: electron.version,
  icon: 'desktop/luup.ico',
  out: 'build',
  overwrite: true,
  asar: true,
  prune: false,
  win32metadata: { ProductName: 'Luup', FileDescription: 'Luup planner' },
})
