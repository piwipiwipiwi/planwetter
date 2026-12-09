// @vitest-environment node
// BUG-1 class: a table whose default grants are revoked must get explicit grants for the role
// that uses it. RLS bypass (service_role) does not replace table privileges in Postgres.
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const dir = join(process.cwd(), 'supabase', 'migrations')
const sql = readdirSync(dir)
  .filter((f) => f.endsWith('.sql'))
  .sort()
  .map((f) => readFileSync(join(dir, f), 'utf8'))
  .join('\n')
  .toLowerCase()

const revoked = [...sql.matchAll(/revoke all on table (public\.\w+)/g)].map((m) => m[1])

it('finds the tables whose default grants are revoked', () => {
  expect(revoked).toEqual(
    expect.arrayContaining(['public.profiles', 'public.auth_throttle_events', 'public.auth_throttle_locks']),
  )
})

it.each(revoked)('%s is granted again to the role that uses it', (table) => {
  const grant = new RegExp(`grant [a-z, ]+ on table [a-z_., ]*${table.replace('.', '\\.')}\\b[a-z_., ]* to (\\w+)`)
  expect(sql).toMatch(grant)
})

it('the throttle tables are granted to service_role (the only caller of the throttle functions)', () => {
  for (const table of ['public.auth_throttle_events', 'public.auth_throttle_locks']) {
    const grant = new RegExp(`grant [a-z, ]+ on table [a-z_., ]*${table.replace('.', '\\.')}\\b[a-z_., ]* to service_role`)
    expect(sql).toMatch(grant)
  }
})

// PROJ-3 BUG-1 class: a table the server computes must not be writable by the client role.
// Statements are read in migration order; the last word on each privilege counts.
const serverWritten = ['public.weather_checks']

function lastGrantOrRevoke(table: string, privilege: string, role: string): 'grant' | 'revoke' | null {
  const pattern = new RegExp(`(grant|revoke) ([a-z, ]+) on table ${table.replace('.', '\\.')} (?:to|from) ([a-z_, ]+);`, 'g')
  let last: 'grant' | 'revoke' | null = null
  for (const m of sql.matchAll(pattern)) {
    const privileges = m[2].split(',').map((p) => p.trim())
    const roles = m[3].split(',').map((r) => r.trim())
    if (roles.includes(role) && (privileges.includes(privilege) || privileges.includes('all'))) last = m[1] as 'grant' | 'revoke'
  }
  return last
}

it.each(serverWritten)('%s: signed-in users can read but not write it', (table) => {
  expect(lastGrantOrRevoke(table, 'select', 'authenticated')).toBe('grant')
  for (const privilege of ['insert', 'update', 'delete']) {
    expect(lastGrantOrRevoke(table, privilege, 'authenticated')).not.toBe('grant')
  }
  const name = table.split('.')[1]
  for (const op of ['insert', 'update', 'delete']) {
    expect(sql).toMatch(new RegExp(`drop policy "${name}_${op}_own"`))
  }
})

it.each(serverWritten)('%s: the server role may write it', (table) => {
  for (const privilege of ['insert', 'update']) {
    expect(lastGrantOrRevoke(table, privilege, 'service_role')).toBe('grant')
  }
})
