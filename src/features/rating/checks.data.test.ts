export {}

vi.mock('server-only', () => ({}))

type Call = { method: string; args: unknown[] }
let calls: Call[]
let outcome: { data: unknown; error: unknown } | Error

/** Records the query chain and resolves with the configured outcome at the end. */
function builder(): unknown {
  const proxy: unknown = new Proxy(
    {},
    {
      get(_t, method: string) {
        if (method === 'then') {
          return (resolve: (v: unknown) => void, reject: (e: unknown) => void) =>
            outcome instanceof Error ? reject(outcome) : resolve(outcome)
        }
        return (...args: unknown[]) => {
          calls.push({ method, args })
          return proxy
        }
      },
    },
  )
  return proxy
}

// Reads go through the user's client (RLS, AC-12); the write is server-only (BUG-1), so it must use
// the service-role client: signed-in users have no INSERT/UPDATE on weather_checks.
const from = vi.fn(() => builder())
const adminFrom = vi.fn(() => builder())
vi.mock('@/lib/supabase/server', () => ({ createClient: async () => ({ from }) }))
vi.mock('@/lib/supabase/admin', () => ({ createAdminClient: () => ({ from: adminFrom }) }))

const { getLastCheckSummary, saveCheck } = await import('./checks.data')
const { THRESHOLD_DEFAULTS } = await import('./thresholds.schema')

const USER = '11111111-1111-1111-1111-111111111111'
const values = { maxTemp: 20, minTemp: 10, precipProb: 10, precipSum: 0, wind: 52 }
const day = (date: string) => ({
  date,
  values,
  level: 'red' as const,
  reasons: [{ rule: 'wind' as const, level: 'red' as const, value: 52, limit: 50 }],
})
const check = {
  checkedAt: '2026-12-09T07:45:00.000Z',
  location: { name: 'Neukirchen', region: 'Schleswig-Holstein', country: 'Deutschland' },
  days: [day('2026-12-09'), day('2026-12-10'), day('2026-12-11')],
  thresholds: THRESHOLD_DEFAULTS,
}
const argsOf = (method: string) => calls.find((c) => c.method === method)?.args

beforeEach(() => {
  calls = []
  from.mockClear()
  adminFrom.mockClear()
  vi.restoreAllMocks()
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

describe('saveCheck (AC-8, AC-15, EC-3)', () => {
  it('upserts exactly the snapshot fields, keyed by user_id', async () => {
    outcome = { data: null, error: null }
    await expect(saveCheck(USER, check)).resolves.toEqual({ ok: true })
    expect(adminFrom).toHaveBeenCalledWith('weather_checks')
    expect(from).not.toHaveBeenCalled()
    const [row, options] = argsOf('upsert') as [Record<string, unknown>, unknown]
    expect(options).toEqual({ onConflict: 'user_id' })
    expect(Object.keys(row).sort()).toEqual(['checked_at', 'country', 'days', 'name', 'region', 'source', 'thresholds', 'user_id'])
    expect(row).toMatchObject({ user_id: USER, checked_at: check.checkedAt, source: 'Open-Meteo', name: 'Neukirchen' })
    expect(row.days).toEqual(check.days)
  })

  it('never stores coordinates or extra fields, even when the input carries them', async () => {
    outcome = { data: null, error: null }
    const sneaky = {
      ...check,
      location: { ...check.location, latitude: 54.3, longitude: 11.0, email: 'a@b.c' },
      days: check.days.map((d) => ({ ...d, latitude: 54.3 })),
    }
    await saveCheck(USER, sneaky)
    const [row] = argsOf('upsert') as [Record<string, unknown>]
    expect(JSON.stringify(row)).not.toMatch(/latitude|longitude|email/)
  })

  it('returns storage_failed on error, e.g. when the place was removed meanwhile (AC-14)', async () => {
    outcome = { data: null, error: { code: '23503' } }
    await expect(saveCheck(USER, check)).resolves.toEqual({ ok: false, code: 'storage_failed' })
    outcome = new Error('network')
    await expect(saveCheck(USER, check)).resolves.toEqual({ ok: false, code: 'storage_failed' })
    expect(console.error).toHaveBeenCalledWith('rating.checks', 'save', 'storage_failed')
  })
})

describe('getLastCheckSummary (AC-9)', () => {
  it('reads time and place name of the own row only', async () => {
    outcome = { data: { checked_at: check.checkedAt, name: 'Neukirchen' }, error: null }
    await expect(getLastCheckSummary(USER)).resolves.toEqual({ ok: true, summary: { checkedAt: check.checkedAt, name: 'Neukirchen' } })
    expect(from).toHaveBeenCalledWith('weather_checks')
    expect(adminFrom).not.toHaveBeenCalled()
    expect(argsOf('select')).toEqual(['checked_at, name'])
    expect(argsOf('eq')).toEqual(['user_id', USER])
  })

  it('returns null without a check and storage_failed on error', async () => {
    outcome = { data: null, error: null }
    await expect(getLastCheckSummary(USER)).resolves.toEqual({ ok: true, summary: null })
    outcome = { data: null, error: { code: '500' } }
    await expect(getLastCheckSummary(USER)).resolves.toEqual({ ok: false, code: 'storage_failed' })
  })
})
