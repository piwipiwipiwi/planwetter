import { createHash } from 'node:crypto'

vi.mock('server-only', () => ({}))

const rpc = vi.fn()
vi.mock('@/lib/supabase/admin', () => ({ createAdminClient: () => ({ rpc }) }))

const {
  accountHash,
  beginLoginAttempt,
  finishLoginAttempt,
  recordSignupAttempt,
  releaseSignupAttempt,
  sourceHash,
  SOURCE_KEY,
} = await import('./throttle.data')

const sha = (v: string) => createHash('sha256').update(v).digest('hex')

beforeEach(() => {
  rpc.mockReset()
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

describe('keys', () => {
  it('hashes the normalised email, never the plain text (AC-11)', () => {
    expect(accountHash('  Max@Example.DE ')).toBe(sha('max@example.de'))
    expect(accountHash('max@example.de')).toMatch(/^[0-9a-f]{64}$/)
  })

  it('uses the fixed source "local" because x-forwarded-for is client-controlled (AC-12)', () => {
    expect(SOURCE_KEY).toBe('local')
    expect(sourceHash()).toBe(sha('local'))
  })
})

describe('beginLoginAttempt', () => {
  it('calls the database function with both hashes', async () => {
    rpc.mockResolvedValue({ data: { status: 'allowed', event_ids: [7, 8] }, error: null })
    await expect(beginLoginAttempt('A@b.de')).resolves.toEqual({ status: 'allowed', eventIds: [7, 8] })
    expect(rpc).toHaveBeenCalledWith('begin_login_attempt', {
      p_account_hash: sha('a@b.de'),
      p_source_hash: sha('local'),
    })
  })

  it('maps an active lock with its seconds (AC-11)', async () => {
    rpc.mockResolvedValue({ data: { status: 'locked', retry_after_seconds: 841 }, error: null })
    await expect(beginLoginAttempt('a@b.de')).resolves.toEqual({ status: 'locked', retryAfterSeconds: 841 })
  })

  it('maps taken slots without a lock to busy', async () => {
    rpc.mockResolvedValue({ data: { status: 'busy' }, error: null })
    await expect(beginLoginAttempt('a@b.de')).resolves.toEqual({ status: 'busy' })
  })

  it('throws on a database error or an unexpected shape (caller → EC-1)', async () => {
    rpc.mockResolvedValueOnce({ data: null, error: { code: 'PGRST202' } })
    await expect(beginLoginAttempt('a@b.de')).rejects.toThrow()
    rpc.mockResolvedValueOnce({ data: { status: 'allowed' }, error: null })
    await expect(beginLoginAttempt('a@b.de')).rejects.toThrow()
  })
})

describe('finishLoginAttempt', () => {
  it('passes ids and outcome', async () => {
    rpc.mockResolvedValue({ data: null, error: null })
    await finishLoginAttempt([7, 8], 'failed')
    expect(rpc).toHaveBeenCalledWith('finish_login_attempt', { p_event_ids: [7, 8], p_outcome: 'failed' })
  })

  it('never throws; the reservation expires on its own', async () => {
    rpc.mockRejectedValueOnce(new Error('network'))
    await expect(finishLoginAttempt([1, 2], 'success')).resolves.toBeUndefined()
    rpc.mockResolvedValueOnce({ data: null, error: { code: 'XX000' } })
    await expect(finishLoginAttempt([1, 2], 'success')).resolves.toBeUndefined()
  })
})

describe('releaseSignupAttempt (BUG-5)', () => {
  it('passes the event id and never throws', async () => {
    rpc.mockResolvedValueOnce({ data: null, error: null })
    await releaseSignupAttempt(42)
    expect(rpc).toHaveBeenCalledWith('release_signup_attempt', { p_event_id: 42 })
    rpc.mockRejectedValueOnce(new Error('network'))
    await expect(releaseSignupAttempt(42)).resolves.toBeUndefined()
    rpc.mockResolvedValueOnce({ data: null, error: { code: 'XX000' } })
    await expect(releaseSignupAttempt(42)).resolves.toBeUndefined()
  })
})

describe('recordSignupAttempt (AC-8)', () => {
  it('allowed and limited', async () => {
    rpc.mockResolvedValueOnce({ data: { status: 'allowed', event_id: 42 }, error: null })
    await expect(recordSignupAttempt()).resolves.toEqual({ status: 'allowed', eventId: 42 })
    expect(rpc).toHaveBeenCalledWith('record_signup_attempt', { p_source_hash: sha('local') })

    rpc.mockResolvedValueOnce({ data: { status: 'limited', retry_after_seconds: 1200 }, error: null })
    await expect(recordSignupAttempt()).resolves.toEqual({ status: 'limited', retryAfterSeconds: 1200 })
  })

  it('throws on a database error', async () => {
    rpc.mockResolvedValueOnce({ data: null, error: { code: '42501' } })
    await expect(recordSignupAttempt()).rejects.toThrow()
  })
})
