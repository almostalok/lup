import { readFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { join } from 'node:path'

const file = join(process.env.LOCALAPPDATA || homedir(), 'LuupSync', 'pairing-code.txt')
const code = (await readFile(file, 'utf8')).trim()
const match = /^([a-z0-9-]+\.[a-z0-9-]+\.workers\.dev):([a-f0-9]{64})$/.exec(code)
if (!match) throw Error('Invalid local Luup pairing configuration')
const [, host, key] = match

async function read(authorized, revision) {
  return fetch('https://' + host + '/read', {
    method: 'POST',
    redirect: 'error',
    signal: AbortSignal.timeout(15000),
    headers: {
      'Content-Type': 'application/json',
      ...(authorized ? { Authorization: 'Bearer ' + key } : {}),
    },
    body: JSON.stringify({ revision }),
  })
}

const anonymous = await read(false, 0)
if (anonymous.status !== 401) throw Error('Expected anonymous read to be rejected')
const response = await read(true, 0)
if (!response.ok) throw Error('Authenticated read failed with HTTP ' + response.status)
const { revision, planner } = await response.json()
if (!Number.isSafeInteger(revision) || revision < 0 || (revision > 0 && planner?.demo !== false))
  throw Error('Unexpected planner response')
const next = await read(true, revision)
if (!next.ok) throw Error('Revision check failed with HTTP ' + next.status)
const result = await next.json()
if (
  !Number.isSafeInteger(result.revision) ||
  result.revision < revision ||
  (result.revision === revision && result.planner !== undefined)
)
  throw Error('Unexpected revision response')
console.log('Live authentication, D1 read and revision checks passed. No writes performed.')
