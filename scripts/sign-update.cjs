const fs = require('node:fs')
const path = require('node:path')
const crypto = require('node:crypto')
const { authentic } = require('../desktop/updater.cjs')
const file = process.argv[2]
const name = path.basename(file)
if (name !== 'Luup-Setup-' + require('../desktop/package.json').version + '.exe') throw Error('Unexpected installer name')
const key = crypto.createPrivateKey({
  key: Buffer.from(fs.readFileSync(0, 'utf8').trim(), 'base64'),
  format: 'der', type: 'pkcs8',
})
const digest = crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex')
const signature = crypto.sign(null, Buffer.from(name + '\n' + digest), key)
if (!authentic(name, digest, signature)) throw Error('Incorrect signing key')
fs.writeFileSync(file + '.sig', signature, {flag:'wx'})
