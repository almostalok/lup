const fs = require('node:fs')
const path = require('node:path')
const crypto = require('node:crypto')
const { spawn } = require('node:child_process')
const { pipeline } = require('node:stream/promises')
const key = '-----BEGIN PUBLIC KEY-----\nMCowBQYDK2VwAyEA5tRrq3jtD6NBwUFkOlkgPyJWnprH1s9X5ZTWEPcfivc=\n-----END PUBLIC KEY-----'
const repo = 'almostalok/lup'
const maxSize = 250 * 1024 * 1024

function newer(tag, current) {
  if (!/^v\d{1,6}\.\d{1,6}\.\d{1,6}$/.test(tag)) return false
  const installed = current.split('.').map(Number)
  const diff = tag.slice(1).split('.').map((n,i) => Number(n) - installed[i])
  return diff.find(n => n !== 0) > 0
}

function authentic(name, digest, signature, publicKey = key) {
  return /^[a-f0-9]{64}$/.test(digest) &&
    crypto.verify(null, Buffer.from(name + '\n' + digest), publicKey, signature)
}

async function* download(url, limit, ms = 20000) {
  const response = await fetch(url, { headers: { 'User-Agent': 'Luup-Updater' }, signal: AbortSignal.timeout(ms) })
  if (!response.ok || !response.url.startsWith('https://')) throw Error('Update unavailable')
  for await (const chunk of response.body) {
    limit -= chunk.length
    if (limit < 0) throw Error('Update exceeds size limit')
    yield chunk
  }
}

async function small(url, limit) {
  const chunks = []
  for await (const chunk of download(url,limit)) chunks.push(chunk)
  return Buffer.concat(chunks)
}

function valid(file, digest) {
  if (!fs.existsSync(file) || fs.statSync(file).size > maxSize) return false
  const hash = crypto.createHash('sha256')
  const fd = fs.openSync(file, 'r')
  try {
    const buf = Buffer.allocUnsafe(1024 * 1024)
    let n
    while ((n = fs.readSync(fd,buf))) hash.update(buf.subarray(0,n))
    return hash.digest('hex') === digest
  } finally { fs.closeSync(fd) }
}

async function stage(dir, current) {
  const release = JSON.parse(await small('https://api.github.com/repos/' + repo + '/releases/latest', 512000))
  const tag = release.tag_name
  if (release.draft || release.prerelease || !newer(tag, current)) return
  const name = 'Luup-Setup-' + tag.slice(1) + '.exe'
  const url = 'https://github.com/' + repo + '/releases/download/' + tag + '/' + name
  const digest = release.assets.find(a => a.name === name)?.digest?.slice(7)
  if (!digest || !authentic(name, digest, await small(url + '.sig', 64))) throw Error('Untrusted release')
  fs.mkdirSync(dir, { recursive: true })
  const file = path.join(dir, name)
  if (!valid(file, digest)) {
    const temp = file + '.part'
    try {
      await pipeline(download(url, maxSize, 600000), fs.createWriteStream(temp))
      if (!valid(temp,digest)) throw Error('Damaged installer')
      fs.renameSync(temp,file)
    } finally { fs.rmSync(temp,{force:true}) }
  }
  return {file,digest}
}

function start(app) {
  const dir = path.join(app.getPath('userData'), 'updates')
  const current = app.getVersion()
  let pending
  let busy = false
  async function check() {
    if (busy) return
    busy = true
    try {
      if (fs.existsSync(dir)) {
        for (const name of fs.readdirSync(dir)) {
          const match = /^Luup-Setup-(\d+\.\d+\.\d+)\.exe(?:\.part)?$/.exec(name)
          if (match && !newer('v'+match[1],current)) fs.rmSync(path.join(dir,name),{force:true})
        }
      }
      pending = await stage(dir,current)
    } catch (error) { console.warn('Update deferred',error.message) }
    finally { busy = false }
  }
  setTimeout(check, 5000).unref()
  setInterval(check, 6 * 3600000).unref()
  app.once('quit', () => {
    try {
      if (!pending || !valid(pending.file,pending.digest)) return
      const child = spawn(pending.file, ['/VERYSILENT','/SUPPRESSMSGBOXES','/NORESTART',
        '/NOCLOSEAPPLICATIONS','/LuupUpdate=1','/DIR=' + path.dirname(process.execPath)],
        { detached:true, windowsHide:true, stdio:'ignore' })
      child.on('error', console.warn)
      child.unref()
    } catch (error) { console.warn('Install deferred',error.message) }
  })
}
module.exports = { start, stage, authentic, newer, valid }
