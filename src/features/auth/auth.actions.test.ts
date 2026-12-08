// @vitest-environment node
export {}

vi.mock('server-only', () => ({}))

const auth = {
  signUp: vi.fn(),
  signInWithPassword: vi.fn(),
  signOut: vi.fn(),
}
vi.mock('@/lib/supabase/server', () => ({ createClient: async () => ({ auth }) }))

const throttle = {
  beginLoginAttempt: vi.fn(),
  finishLoginAttempt: vi.fn(),
  recordSignupAttempt: vi.fn(),
  releaseSignupAttempt: vi.fn(),
}
vi.mock('./throttle.data', () => throttle)

const deleteAuthUser = vi.fn()
vi.mock('./account.data', () => ({ deleteAuthUser }))

const requireUser = vi.fn()
vi.mock('./session', async (orig) => ({
  ...(await orig<typeof import('./session')>()),
  requireUser,
}))

const cookieStore = { getAll: vi.fn(), delete: vi.fn() }
vi.mock('next/headers', () => ({ cookies: async () => cookieStore }))
vi.mock('next/navigation', () => ({
  redirect: (url: string) => {
    throw Object.assign(new Error('NEXT_REDIRECT'), { url })
  },
}))

const { signUp, signIn, signOut, deleteAccount } = await import('./auth.actions')
const { messages } = await import('./auth.rules')
const { fieldMessages } = await import('./auth.schema')

const input = { email: ' Max@Example.de ', password: 'richtig-1', captchaToken: 'tok' }

beforeEach(() => {
  vi.clearAllMocks()
  vi.useRealTimers()
  vi.spyOn(console, 'error').mockImplementation(() => {})
  throttle.beginLoginAttempt.mockResolvedValue({ status: 'allowed', eventIds: [1, 2] })
  throttle.recordSignupAttempt.mockResolvedValue({ status: 'allowed', eventId: 5 })
  throttle.finishLoginAttempt.mockResolvedValue(undefined)
  cookieStore.getAll.mockReturnValue([{ name: 'sb-ref-auth-token.0' }, { name: 'theme' }])
})

describe('signIn', () => {
  it('AC-4: invalid input → field errors, nothing is counted or sent', async () => {
    const r = await signIn({ email: 'kaputt', password: '', captchaToken: 'tok' })
    expect(r.fieldErrors).toEqual({
      email: fieldMessages.emailInvalid,
      password: fieldMessages.passwordRequired,
    })
    expect(throttle.beginLoginAttempt).not.toHaveBeenCalled()
    expect(auth.signInWithPassword).not.toHaveBeenCalled()
  })

  it('AC-9/AC-13: success → reservation released, redirect to /dashboard', async () => {
    auth.signInWithPassword.mockResolvedValue({ data: {}, error: null })
    await expect(signIn(input)).rejects.toMatchObject({ url: '/dashboard' })
    expect(throttle.beginLoginAttempt).toHaveBeenCalledWith('max@example.de')
    expect(auth.signInWithPassword).toHaveBeenCalledWith({
      email: 'max@example.de',
      password: 'richtig-1',
      options: { captchaToken: 'tok' },
    })
    expect(throttle.finishLoginAttempt).toHaveBeenCalledWith([1, 2], 'success')
  })

  it('AC-10: wrong credentials → counted as failure, neutral message', async () => {
    auth.signInWithPassword.mockResolvedValue({ data: {}, error: { code: 'invalid_credentials', status: 400 } })
    const r = await signIn(input)
    expect(r.formError?.message).toBe(messages.invalidCredentials)
    expect(throttle.finishLoginAttempt).toHaveBeenCalledWith([1, 2], 'failed')
  })

  it('AC-11/AC-12: active lock → minutes, Supabase is never called', async () => {
    throttle.beginLoginAttempt.mockResolvedValue({ status: 'locked', retryAfterSeconds: 841 })
    const r = await signIn(input)
    expect(r.formError?.message).toBe('Zu viele Anmeldeversuche. Bitte versuche es in 15 Minuten erneut.')
    expect(auth.signInWithPassword).not.toHaveBeenCalled()
    expect(throttle.finishLoginAttempt).not.toHaveBeenCalled()
  })

  it('parallel requests: slots taken → "gleich erneut", Supabase is never called', async () => {
    throttle.beginLoginAttempt.mockResolvedValue({ status: 'busy' })
    const r = await signIn(input)
    expect(r.formError?.message).toBe(messages.busy)
    expect(auth.signInWithPassword).not.toHaveBeenCalled()
  })

  it('AC-7: captcha failure is not counted', async () => {
    auth.signInWithPassword.mockResolvedValue({ data: {}, error: { code: 'captcha_failed', status: 400 } })
    const r = await signIn(input)
    expect(r.formError?.code).toBe('captcha_failed')
    expect(throttle.finishLoginAttempt).toHaveBeenCalledWith([1, 2], 'not_counted')
  })

  it('EC-1: Supabase unreachable → fixed message, not counted, no details logged', async () => {
    auth.signInWithPassword.mockRejectedValue(new Error('fetch failed for max@example.de'))
    const r = await signIn(input)
    expect(r.formError?.message).toBe(messages.unavailable)
    expect(throttle.finishLoginAttempt).toHaveBeenCalledWith([1, 2], 'not_counted')
    const logged = JSON.stringify(vi.mocked(console.error).mock.calls)
    expect(logged).not.toMatch(/max@example|richtig-1|tok/)
  })

  it('EC-1: Supabase does not answer within 10 seconds', async () => {
    vi.useFakeTimers()
    auth.signInWithPassword.mockReturnValue(new Promise(() => {}))
    const pending = signIn(input)
    await vi.advanceTimersByTimeAsync(10_000)
    await expect(pending).resolves.toMatchObject({ formError: { code: 'unavailable' } })
    expect(throttle.finishLoginAttempt).toHaveBeenCalledWith([1, 2], 'not_counted')
  })

  it('EC-1: throttle database unreachable → fixed message, Supabase not called', async () => {
    throttle.beginLoginAttempt.mockRejectedValue(new Error('db down'))
    const r = await signIn(input)
    expect(r.formError?.code).toBe('unavailable')
    expect(auth.signInWithPassword).not.toHaveBeenCalled()
  })
})

describe('signUp', () => {
  it('AC-3: too short password → field error, nothing counted', async () => {
    const r = await signUp({ ...input, password: 'kurz' })
    expect(r.fieldErrors?.password).toBe(fieldMessages.passwordTooShort)
    expect(throttle.recordSignupAttempt).not.toHaveBeenCalled()
  })

  it('AC-1: success with a session → /dashboard', async () => {
    auth.signUp.mockResolvedValue({ data: { session: { access_token: 'x' } }, error: null })
    await expect(signUp(input)).rejects.toMatchObject({ url: '/dashboard' })
    expect(auth.signUp).toHaveBeenCalledWith({
      email: 'max@example.de',
      password: 'richtig-1',
      options: { captchaToken: 'tok' },
    })
  })

  it('AC-8: limit reached → message, Supabase not called', async () => {
    throttle.recordSignupAttempt.mockResolvedValue({ status: 'limited', retryAfterSeconds: 100 })
    const r = await signUp(input)
    expect(r.formError?.message).toBe(messages.signupLimit)
    expect(auth.signUp).not.toHaveBeenCalled()
  })

  it('AC-6: existing account → neutral message', async () => {
    auth.signUp.mockResolvedValue({ data: {}, error: { code: 'user_already_exists', status: 422 } })
    expect((await signUp(input)).formError?.message).toBe(messages.userExists)
  })

  it('AC-7: captcha failure', async () => {
    auth.signUp.mockResolvedValue({ data: {}, error: { code: 'captcha_failed', status: 400 } })
    expect((await signUp(input)).formError?.code).toBe('captcha_failed')
  })

  it('BUG-5 (AC-7, AC-8): a failed bot check gives its counted attempt back, other outcomes keep it', async () => {
    throttle.recordSignupAttempt.mockResolvedValue({ status: 'allowed', eventId: 42 })
    auth.signUp.mockResolvedValue({ data: {}, error: { code: 'captcha_failed', status: 400 } })
    await signUp(input)
    expect(throttle.releaseSignupAttempt).toHaveBeenCalledWith(42)

    throttle.releaseSignupAttempt.mockClear()
    auth.signUp.mockResolvedValue({ data: {}, error: { code: 'user_already_exists', status: 422 } })
    await signUp(input)
    expect(throttle.releaseSignupAttempt).not.toHaveBeenCalled()
  })

  it('no session although confirm email should be off → EC-1 message', async () => {
    auth.signUp.mockResolvedValue({ data: { session: null, user: {} }, error: null })
    expect((await signUp(input)).formError?.code).toBe('unavailable')
  })

  it('EC-1: unreachable', async () => {
    auth.signUp.mockRejectedValue(new Error('down'))
    expect((await signUp(input)).formError?.message).toBe(messages.unavailable)
  })
})

describe('signOut (AC-17, EC-4)', () => {
  it('ends all sessions globally and shows the notice', async () => {
    auth.signOut.mockResolvedValue({ error: null })
    await expect(signOut()).rejects.toMatchObject({ url: '/login?notice=signed-out' })
    expect(auth.signOut).toHaveBeenCalledWith({ scope: 'global' })
    expect(cookieStore.delete).not.toHaveBeenCalled()
  })

  it('if the global sign-out fails, the session cookies are still removed here', async () => {
    auth.signOut.mockResolvedValue({ error: { status: 500 } })
    await expect(signOut()).rejects.toMatchObject({ url: '/login?notice=signed-out' })
    expect(cookieStore.delete).toHaveBeenCalledWith('sb-ref-auth-token.0')
    expect(cookieStore.delete).not.toHaveBeenCalledWith('theme')
  })
})

describe('deleteAccount (AC-22)', () => {
  it('deletes the own account from requireUser, clears cookies, shows the notice', async () => {
    requireUser.mockResolvedValue({ id: 'own-id' })
    deleteAuthUser.mockResolvedValue({ ok: true })
    await expect(deleteAccount()).rejects.toMatchObject({ url: '/login?notice=account-deleted' })
    expect(deleteAuthUser).toHaveBeenCalledWith('own-id')
    expect(cookieStore.delete).toHaveBeenCalledWith('sb-ref-auth-token.0')
  })

  it('takes no id from outside', async () => {
    requireUser.mockResolvedValue({ id: 'own-id' })
    deleteAuthUser.mockResolvedValue({ ok: true })
    await expect((deleteAccount as (x: unknown) => Promise<unknown>)({ id: 'foreign' })).rejects.toBeTruthy()
    expect(deleteAuthUser).toHaveBeenCalledWith('own-id')
  })

  it('failure → message, user stays signed in', async () => {
    requireUser.mockResolvedValue({ id: 'own-id' })
    deleteAuthUser.mockResolvedValue({ ok: false })
    await expect(deleteAccount()).resolves.toEqual({ ok: false, message: messages.deleteFailed })
    expect(cookieStore.delete).not.toHaveBeenCalled()
  })

  it('not signed in → requireUser redirects, nothing is deleted', async () => {
    requireUser.mockRejectedValue(Object.assign(new Error('NEXT_REDIRECT'), { url: '/login' }))
    await expect(deleteAccount()).rejects.toMatchObject({ url: '/login' })
    expect(deleteAuthUser).not.toHaveBeenCalled()
  })
})
