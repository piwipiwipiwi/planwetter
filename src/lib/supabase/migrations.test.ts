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
