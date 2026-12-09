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

const from = vi.fn(() => builder())
vi.mock('@/lib/supabase/server', () => ({ createClient: async () => ({ from }) }))
vi.mock('@/lib/supabase/admin', () => {
  throw new Error('the admin client must never be used for user data')
})

const { getThresholds, saveThresholds } = await import('./thresholds.data')
const { THRESHOLD_DEFAULTS } = await import('./thresholds.schema')

const USER = '11111111-1111-1111-1111-111111111111'
const ROW = {
  max_temp_yellow: 28,
  max_temp_red: 33,
  min_temp_yellow: '4.5',
  min_temp_red: -3,
  precip_prob_yellow: 40,
  precip_prob_red: 70,
  precip_sum_yellow: 2,
  precip_sum_red: 10,
  wind_yellow: 30,
  wind_red: 50,
}
const PARSED = { ...THRESHOLD_DEFAULTS, minTempYellow: 4.5, minTempRed: -3 }
const names = () => calls.map((c) => c.method)
const argsOf = (method: string) => calls.find((c) => c.method === method)?.args

beforeEach(() => {
  calls = []
  from.mockClear()
  vi.restoreAllMocks()
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

describe('getThresholds (AC-1, AC-12)', () => {
  it('reads only the own row and maps the columns', async () => {
    outcome = { data: ROW, error: null }
    await expect(getThresholds(USER)).resolves.toEqual({ ok: true, thresholds: PARSED })
    expect(from).toHaveBeenCalledWith('weather_thresholds')
    expect(argsOf('eq')).toEqual(['user_id', USER])
    expect(names()).toContain('abortSignal')
  })

  it('returns null when nothing is saved', async () => {
    outcome = { data: null, error: null }
    await expect(getThresholds(USER)).resolves.toEqual({ ok: true, thresholds: null })
  })

  it('returns storage_failed on a database error, a timeout or broken data', async () => {
    outcome = { data: null, error: { code: '500' } }
    await expect(getThresholds(USER)).resolves.toEqual({ ok: false, code: 'storage_failed' })
    outcome = new Error('aborted')
    await expect(getThresholds(USER)).resolves.toEqual({ ok: false, code: 'storage_failed' })
    outcome = { data: { ...ROW, wind_red: 'viel' }, error: null }
    await expect(getThresholds(USER)).resolves.toEqual({ ok: false, code: 'storage_failed' })
    expect(console.error).toHaveBeenCalledWith('rating.thresholds', 'get', 'storage_failed')
  })
})

describe('saveThresholds (AC-2, EC-3)', () => {
  it('creates or replaces the one row in a single upsert keyed by user_id', async () => {
    outcome = { data: ROW, error: null }
    await expect(saveThresholds(USER, PARSED)).resolves.toEqual({ ok: true, thresholds: PARSED })
    const [row, options] = argsOf('upsert') as [Record<string, unknown>, unknown]
    expect(options).toEqual({ onConflict: 'user_id' })
    expect(row).toMatchObject({ user_id: USER, min_temp_yellow: 4.5, min_temp_red: -3, wind_red: 50 })
    expect(Object.keys(row).sort()).toEqual([...Object.keys(ROW), 'updated_at', 'user_id'].sort())
    expect(names().filter((n) => ['insert', 'update'].includes(n))).toEqual([])
  })

  it('returns storage_failed on error', async () => {
    outcome = { data: null, error: { code: '23514' } }
    await expect(saveThresholds(USER, PARSED)).resolves.toEqual({ ok: false, code: 'storage_failed' })
    outcome = new Error('network')
    await expect(saveThresholds(USER, PARSED)).resolves.toEqual({ ok: false, code: 'storage_failed' })
  })
})
