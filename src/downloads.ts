export const repo = 'https://github.com/almostalok/lup'
export const version = '0.11.0'
const base = repo + '/releases/download/v' + version + '/'
export const windowsInstaller = base + 'Luup-Setup-' + version + '.exe'
export const androidApk = base + 'Luup-Android-' + version + '.apk'
export const releaseNotes = repo + '/releases/tag/v' + version

export const macArm = base + 'Luup-macOS-arm64-' + version + '.dmg'
export const macIntel = base + 'Luup-macOS-x64-' + version + '.dmg'
export const linux = base + 'Luup-Linux-x64-' + version + '.deb'
