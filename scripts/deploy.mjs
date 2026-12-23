import { spawnSync } from 'node:child_process'
import { randomBytes, createHash } from 'node:crypto'
import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'

function cf(...args) {
  const p = spawnSync(process.execPath, ['node_modules/wrangler/bin/wrangler.js', ...args], {
    encoding: 'utf8',
    env: { ...process.env, WRANGLER_HIDE_BANNER: 'true', NO_COLOR: '1' },
  })
  if (p.status !== 0) throw Error(p.stderr + ' ' + p.stdout)
  return p.stdout
}
const stateDir = join(process.env.LOCALAPPDATA || homedir(), 'LuupSync')
const stateFile = join(stateDir, 'deployment.json')
const codeFile = join(stateDir, 'pairing-code.txt')
const config = 'wrangler.local.json'
const webConfig = 'wrangler.web.local.json'
const deviceLogin = process.argv.includes('--device')
if (deviceLogin || process.argv.includes('--login')) {
  const login = spawnSync(
    process.execPath,
    [
      'node_modules/wrangler/bin/wrangler.js',
      'login',
      ...(deviceLogin ? ['--device', '--browser=false'] : []),
      '--scopes',
      'account:read',
      'user:read',
      'workers_scripts:write',
      'd1:write',
    ],
    { stdio: 'inherit' },
  )
  if (login.status !== 0) process.exit(1)
}
mkdirSync(stateDir, { recursive: true, mode: 0o700 })
const state = existsSync(stateFile)
  ? JSON.parse(readFileSync(stateFile, 'utf8'))
  : { name: 'luup-' + randomBytes(5).toString('hex'), key: randomBytes(32).toString('hex') }
const save = () => writeFileSync(stateFile, JSON.stringify(state), { mode: 0o600 })
save()
if (!state.id) {
  const result = cf('d1', 'create', state.name)
  state.id = result.match(/[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}/i)?.[0]
  if (!state.id) throw Error('Could not determine database ID. Check D1 for ' + state.name)
  save()
}
if (process.argv.includes('--rotate')) {
  state.key = randomBytes(32).toString('hex')
  save()
}
if (process.argv.includes('--web')) {
  const siteName = state.name.replace('luup-', 'luup-web-')
  writeFileSync(
    webConfig,
    JSON.stringify({
      name: siteName,
      compatibility_date: '2025-10-01',
      workers_dev: true,
      preview_urls: false,
      assets: { directory: './dist' },
    }),
  )
  cpSync('web-media', 'dist/films', { recursive: true })
  const output = cf('deploy', '--config', webConfig)
  const origin = output.match(/https:\/\/[a-z0-9-]+\.[a-z0-9-]+\.workers\.dev/i)?.[0]
  if (!origin || new URL(origin).hostname.split('.')[0] !== siteName)
    throw Error('Verify web deployment in Cloudflare')
  state.webOrigin = origin
  save()
  console.log('Landing page:', origin)
}
writeFileSync(
  config,
  JSON.stringify({
    name: state.name,
    main: 'worker/index.js',
    compatibility_date: '2025-10-01',
    workers_dev: true,
    preview_urls: false,
    vars: {
      ...(state.webOrigin ? { WEB_ORIGIN: state.webOrigin } : {}),
      KEY_HASH: createHash('sha256').update(state.key).digest('hex'),
    },
    d1_databases: [{ binding: 'DB', database_name: state.name, database_id: state.id }],
  }),
)
cf('d1', 'execute', 'DB', '--remote', '--file', 'worker/schema.sql', '--config', config, '--yes')
const result = cf('deploy', '--config', config)
const host = result.match(/https:\/\/([a-z0-9-]+\.[a-z0-9-]+\.workers\.dev)/i)?.[1]
if (!host || !host.startsWith(state.name + '.'))
  throw Error('Check Workers deployment and workers.dev URL for ' + state.name)
writeFileSync(codeFile, host + ':' + state.key, { mode: 0o600 })
for (let i = 0; i < 10; i++) {
  const response = await fetch('https://' + host + '/read', {
    method: 'POST',
    redirect: 'error',
    headers: { Authorization: 'Bearer ' + state.key, 'Content-Type': 'application/json' },
    body: JSON.stringify({ revision: 0 }),
  }).catch(() => null)
  if (response?.ok && Number.isInteger((await response.json()).revision)) {
    console.log('Worker and remote D1 connected. Private pairing code saved at ' + codeFile)
    process.exit(0)
  }
  await new Promise((resolve) => setTimeout(resolve, 3000))
}
throw Error(
  'Deployment finished but the Worker is not responding. Check workers.dev activation and retry.',
)
