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

const { deleteLocation, getSavedLocation, saveLocation } = await import('./location.data')

const USER = '11111111-1111-1111-1111-111111111111'
const berlin = { name: 'Berlin', region: 'Land Berlin', country: 'Deutschland', latitude: 52.52, longitude: 13.41 }
const names = () => calls.map((c) => c.method)
const argsOf = (method: string) => calls.find((c) => c.method === method)?.args

beforeEach(() => {
  calls = []
  from.mockClear()
  vi.restoreAllMocks()
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

describe('getSavedLocation (AC-17)', () => {
  it('reads only the own row of saved_locations', async () => {
    outcome = { data: berlin, error: null }
    await expect(getSavedLocation(USER)).resolves.toEqual({ ok: true, location: berlin })
    expect(from).toHaveBeenCalledWith('saved_locations')
    expect(argsOf('eq')).toEqual(['user_id', USER])
    expect(names()).toContain('abortSignal')
  })

  it('returns null when no place is saved', async () => {
    outcome = { data: null, error: null }
    await expect(getSavedLocation(USER)).resolves.toEqual({ ok: true, location: null })
  })

  it('returns storage_failed on a database error, a timeout or broken data', async () => {
    outcome = { data: null, error: { code: '500' } }
    await expect(getSavedLocation(USER)).resolves.toEqual({ ok: false, code: 'storage_failed' })
    outcome = new Error('aborted')
    await expect(getSavedLocation(USER)).resolves.toEqual({ ok: false, code: 'storage_failed' })
    outcome = { data: { ...berlin, latitude: 'x' }, error: null }
    await expect(getSavedLocation(USER)).resolves.toEqual({ ok: false, code: 'storage_failed' })
  })
})

describe('saveLocation (AC-5, AC-21, EC-2, EC-6)', () => {
  it('creates or replaces the one row in a single upsert keyed by user_id', async () => {
    outcome = { data: berlin, error: null }
    await expect(saveLocation(USER, berlin)).resolves.toEqual({ ok: true, location: berlin })
    expect(argsOf('upsert')).toEqual([{ user_id: USER, ...berlin }, { onConflict: 'user_id' }])
    expect(names().filter((n) => ['insert', 'update'].includes(n))).toEqual([])
  })

  it('returns storage_failed on error', async () => {
    outcome = { data: null, error: { code: '42501' } }
    await expect(saveLocation(USER, berlin)).resolves.toEqual({ ok: false, code: 'storage_failed' })
    outcome = new Error('network')
    await expect(saveLocation(USER, berlin)).resolves.toEqual({ ok: false, code: 'storage_failed' })
  })
})

describe('deleteLocation (AC-6)', () => {
  it('deletes the own row; no row is success too', async () => {
    outcome = { data: null, error: null }
    await expect(deleteLocation(USER)).resolves.toEqual({ ok: true })
    expect(names()).toContain('delete')
    expect(argsOf('eq')).toEqual(['user_id', USER])
  })

  it('returns storage_failed on error and logs the code only', async () => {
    outcome = { data: null, error: { code: '500' } }
    await expect(deleteLocation(USER)).resolves.toEqual({ ok: false, code: 'storage_failed' })
    expect(console.error).toHaveBeenCalledWith('weather.location', 'delete', 'storage_failed')
  })
})
