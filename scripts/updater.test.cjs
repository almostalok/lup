const test = require('node:test')
const assert = require('node:assert/strict')
const crypto = require('node:crypto')
const fs = require('node:fs')
const {newer, authentic, valid, stage} = require('../desktop/updater.cjs')

test('only newer stable version tags qualify', () => {
  assert.ok(newer('v0.10.0','0.9.9'))
  for (const tag of ['v0.9.1','v0.10.0','v1.1.1-beta','v1.2.3/evil','latest']) {
    assert.equal(newer(tag,'0.10.0'),false)
  }
})
test('signatures bind both versioned filename and exact content', () => {
  const {publicKey,privateKey} = crypto.generateKeyPairSync('ed25519')
  const name = 'Luup-Setup-1.0.0.exe'
  const hash = crypto.createHash('sha256').update(fs.readFileSync(__filename)).digest('hex')
  const sig = crypto.sign(null,Buffer.from(name+'\n'+hash),privateKey)
  assert.ok(valid(__filename,hash))
  assert.ok(!valid(__filename,'0'.repeat(64)))
  assert.ok(authentic(name,hash,sig,publicKey))
  assert.ok(!authentic(name,hash,sig))
  assert.ok(!authentic('other',hash,sig,publicKey))
  assert.ok(!authentic(name,'0'.repeat(64),sig,publicKey))
})
test('untrusted releases cannot trigger an installer download',async t => {
  const previous = global.fetch
  t.after(() => { global.fetch = previous })
  const calls = []
  global.fetch = async url => {
    calls.push(url)
    const data = url.endsWith('.sig') ? Buffer.alloc(64) : JSON.stringify({
      tag_name:'v1.0.0',assets:[{name:'Luup-Setup-1.0.0.exe',digest:'sha256:'+'1'.repeat(64)}],
    })
    return {ok:true,url,body:[Buffer.from(data)]}
  }
  await assert.rejects(stage('unused','0.10.0'),/Untrusted/)
  assert.equal(calls.length,2)
  assert.ok(calls[1].endsWith('.sig'))
})
