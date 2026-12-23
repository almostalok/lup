import { packager } from '@electron/packager'
import { flipFuses, FuseVersion, FuseV1Options as F } from '@electron/fuses'
import { cp, mkdir, readFile, writeFile } from 'node:fs/promises'
import { execFileSync as run } from 'node:child_process'
const platform = process.platform,
  mac = platform === 'darwin',
  arch = process.argv[2]
const { version } = JSON.parse(await readFile('desktop/package.json'))
const electronVersion = JSON.parse(await readFile('node_modules/electron/package.json')).version
await mkdir('build', { recursive: true })
await cp('desktop', 'build/source', { recursive: true })
await cp('dist', 'build/source/dist', { recursive: true })
if (mac) {
  await mkdir('build/Luup.iconset', { recursive: true })
  for (const n of [16, 32, 128, 256, 512])
    for (const scale of [1, 2]) {
      const size = n * scale
      run('sips', [
        '-z',
        String(size),
        String(size),
        'ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png',
        '--out',
        'build/Luup.iconset/icon_' + n + 'x' + n + (scale === 2 ? '@2x' : '') + '.png',
      ])
    }
  run('iconutil', ['-c', 'icns', 'build/Luup.iconset'])
}
const [dir] = await packager({
  dir: 'build/source',
  platform,
  arch,
  electronVersion,
  name: 'Luup',
  out: 'build',
  appBundleId: 'app.luup.planner',
  asar: true,
  prune: false,
  overwrite: true,
  ...(mac ? { icon: 'build/Luup.icns' } : {}),
})
const exe = mac ? dir + '/Luup.app' : dir + '/Luup'
await flipFuses(exe, {
  version: FuseVersion.V1,
  [F.RunAsNode]: false,
  [F.EnableNodeOptionsEnvironmentVariable]: false,
  [F.EnableNodeCliInspectArguments]: false,
  [F.OnlyLoadAppFromAsar]: true,
  [F.GrantFileProtocolExtraPrivileges]: false,
})
if (mac) {
  run('codesign', ['--force', '--deep', '--sign', '-', exe])
  run('codesign', ['--verify', '--deep', '--strict', exe])
  run('ln', ['-s', '/Applications', dir + '/Applications'])
  run('hdiutil', [
    'create',
    '-format',
    'UDZO',
    '-srcfolder',
    dir,
    '-volname',
    'Luup',
    'build/Luup-macOS-' + arch + '-' + version + '.dmg',
  ])
} else {
  const root = 'build/deb/'
  for (const d of ['DEBIAN', 'opt', 'usr/share/applications', 'usr/share/icons/hicolor/512x512/apps'])
    await mkdir(root + d, { recursive: true })
  await cp(dir, root + 'opt/luup', { recursive: true })
  await cp('public/luup-512.png', root + 'usr/share/icons/hicolor/512x512/apps/luup.png')
  await writeFile(
    root + 'DEBIAN/control',
    [
      'Package: luup',
      'Version: ' + version,
      'Architecture: amd64',
      'Maintainer: Luup <almostalok@users.noreply.github.com>',
      'Description: Luup daily planner',
      'Depends: libgtk-3-0, libnss3, libgbm1, libasound2 | libasound2t64',
      '',
    ].join('\n'),
  )
  await writeFile(
    root + 'usr/share/applications/luup.desktop',
    [
      '[Desktop Entry]',
      'Type=Application',
      'Name=Luup',
      'Exec=/opt/luup/Luup',
      'Icon=luup',
      'Categories=Office;Calendar;',
      '',
    ].join('\n'),
  )
  run('chmod', ['4755', root + 'opt/luup/chrome-sandbox'])
  run('dpkg-deb', [
    '--root-owner-group',
    '-Zgzip',
    '--build',
    root,
    'build/Luup-Linux-x64-' + version + '.deb',
  ])
}
