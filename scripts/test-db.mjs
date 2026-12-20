import { PGlite } from '@electric-sql/pglite'
import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
const db = new PGlite()
try {
  await db.exec(`create role anon; create role authenticated; create schema auth;
  create function auth.uid() returns uuid language sql as $$select current_setting('test.uid')::uuid$$;
  create table auth.users (id uuid primary key);
  grant usage on schema auth to authenticated;
  insert into auth.users values ('00000000-0000-0000-0000-000000000001'),('00000000-0000-0000-0000-000000000002');`)
  await db.exec(await readFile('supabase/migrations/202612200001_luup.sql', 'utf8'))
  const scalar = async (sql) => (await db.query('select ' + sql + ' as val')).rows[0].val
  const login = async (id) =>
    db.exec("set role authenticated; set test.uid = '00000000-0000-0000-0000-00000000000" + id + "'")
  await db.exec('set role anon')
  await assert.rejects(scalar('read_luup(0)'), /permission denied/)
  await login(1)
  assert.equal(await scalar(`write_luup(0,'{"demo":false}')`), 1)
  assert.equal(await scalar(`write_luup(0,'{"demo":false}')`), 0)
  assert.equal(await scalar(`write_luup(1,'{"demo":false,"name":"One"}')`), 2)
  assert.equal(await scalar(`write_luup(1,'{"demo":false}')`), 0)
  assert.equal((await scalar('read_luup(2)')).planner, null)
  await login(2)
  assert.equal((await scalar('read_luup(0)')).revision, 0)
  assert.equal(await scalar('(select count(*)::int from luup_planners)'), 0)
  assert.equal(await scalar(`write_luup(2,'{"demo":false}')`), 0)
  await assert.rejects(scalar(`write_luup(0,'{"demo":true}')`), /check constraint/)
  assert.equal(await scalar(`write_luup(0,'{"demo":false}')`), 1)
  await login(1)
  assert.equal((await scalar('read_luup(0)')).planner.name, 'One')
  console.log('Database access, isolation, sample exclusion and stale write checks passed')
} finally {
  await db.close()
}
