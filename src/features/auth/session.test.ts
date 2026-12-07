// @vitest-environment node
import { NextRequest } from 'next/server'

vi.mock('server-only', () => ({}))

// --- proxy: fake @supabase/ssr --------------------------------------------------------------
type CookieOpts = {
  getAll: () => { name: string; value: string }[]
  setAll: (c: { name: string; value: string; options: object }[], h?: Record<string, string>) => void
}
let claimsSub: string | null = null
// The token is still valid locally, but the auth server has revoked the session (BUG-4).
let sessionRevoked = false
let cookiesToWrite: { name: string; value: string; options: object }[] = []
const proxySignOut = vi.fn()
vi.mock('@supabase/ssr', () => ({
  createServerClient: (_u: string, _k: string, opts: { cookies: CookieOpts }) => ({
    auth: {
      getClaims: async () => {
        if (cookiesToWrite.length) opts.cookies.setAll(cookiesToWrite, { 'Cache-Control': 'no-store' })
        return { data: claimsSub ? { claims: { sub: claimsSub } } : null, error: null }
      },
      getUser: async () =>
        claimsSub && !sessionRevoked
          ? { data: { user: { id: claimsSub } }, error: null }
          : { data: { user: null }, error: Object.assign(new Error('session_not_found'), { status: 403 }) },
      signOut: async (o: object) => {
        proxySignOut(o)
        opts.cookies.setAll([{ name: SESSION_COOKIE, value: '', options: { maxAge: 0 } }])
        return { error: null }
      },
    },
  }),
}))

// --- requireUser: fake server client, cookies and redirect ----------------------------------
const getUser = vi.fn()
vi.mock('@/lib/supabase/server', () => ({ createClient: async () => ({ auth: { getUser } }) }))
let requestCookies: { name: string; value: string }[] = []
vi.mock('next/headers', () => ({ cookies: async () => ({ getAll: () => requestCookies }) }))
vi.mock('next/navigation', () => ({
  redirect: (url: string) => {
    throw Object.assign(new Error('NEXT_REDIRECT'), { url })
  },
}))

const { proxy } = await import('@/proxy')
const { requireUser, hasSessionCookie } = await import('./session')

const SESSION_COOKIE = 'sb-abcd-auth-token'

function request(path: string, cookie?: string) {
  return new NextRequest(new URL(path, 'http://localhost:3000'), {
    headers: cookie ? { cookie } : {},
  })
}

function location(res: Response) {
  const loc = res.headers.get('location')
  return loc ? new URL(loc).pathname + new URL(loc).search : null
}

beforeEach(() => {
  claimsSub = null
  sessionRevoked = false
  proxySignOut.mockReset()
  cookiesToWrite = []
  requestCookies = []
  getUser.mockReset()
})

describe('proxy redirects', () => {
  it('AC-13: signed-out visitor on /dashboard → /login without notice', async () => {
    expect(location(await proxy(request('/dashboard')))).toBe('/login')
    expect(location(await proxy(request('/dashboard/anything')))).toBe('/login')
  })

  it('AC-18: stale session cookie on a protected page → login with session-expired', async () => {
    const res = await proxy(request('/dashboard', `${SESSION_COOKIE}=stale`))
    expect(location(res)).toBe('/login?notice=session-expired')
  })

  it('AC-18: cookies cleared by the refresh are carried on the redirect', async () => {
    cookiesToWrite = [{ name: SESSION_COOKIE, value: '', options: { maxAge: 0 } }]
    const res = await proxy(request('/dashboard', `${SESSION_COOKIE}=stale`))
    expect(res.headers.get('set-cookie')).toContain(`${SESSION_COOKIE}=`)
  })

  it('AC-14: signed-in user on /login or /signup → /dashboard', async () => {
    claimsSub = 'user-1'
    expect(location(await proxy(request('/login')))).toBe('/dashboard')
    expect(location(await proxy(request('/signup')))).toBe('/dashboard')
  })

  it('AC-15: / goes to dashboard or login', async () => {
    expect(location(await proxy(request('/')))).toBe('/login')
    claimsSub = 'user-1'
    expect(location(await proxy(request('/')))).toBe('/dashboard')
  })

  it('lets public pages through for everyone', async () => {
    for (const path of ['/login', '/signup', '/privacy']) {
      expect(location(await proxy(request(path)))).toBeNull()
    }
    claimsSub = 'user-1'
    expect(location(await proxy(request('/privacy')))).toBeNull()
  })

  it('AC-17: protected pages are marked no-store, so Back shows nothing from cache', async () => {
    claimsSub = 'user-1'
    const res = await proxy(request('/dashboard', `${SESSION_COOKIE}=ok`))
    expect(location(res)).toBeNull()
    expect(res.headers.get('cache-control')).toContain('no-store')
  })

  it('AC-16: refreshed session cookies are written to the response', async () => {
    claimsSub = 'user-1'
    cookiesToWrite = [{ name: SESSION_COOKIE, value: 'fresh', options: { path: '/' } }]
    const res = await proxy(request('/dashboard', `${SESSION_COOKIE}=old`))
    expect(res.headers.get('set-cookie')).toContain(`${SESSION_COOKIE}=fresh`)
  })

  it('BUG-4 (AC-18, EC-4): revoked session with a still-valid token → login page shows, cookies cleared, no loop', async () => {
    claimsSub = 'user-1'
    sessionRevoked = true
    const res = await proxy(request('/login?notice=session-expired', `${SESSION_COOKIE}=revoked`))
    expect(location(res)).toBeNull()
    expect(proxySignOut).toHaveBeenCalledWith({ scope: 'local' })
    expect(res.headers.get('set-cookie')).toContain(`${SESSION_COOKIE}=;`)
  })

  it('does not take a next= parameter (no open redirect)', async () => {
    claimsSub = 'user-1'
    expect(location(await proxy(request('/login?next=https://evil.example')))).toBe('/dashboard')
  })
})

describe('requireUser', () => {
  it('returns the user the auth server confirms', async () => {
    getUser.mockResolvedValue({ data: { user: { id: 'u1', email: 'a@b.de' } }, error: null })
    await expect(requireUser()).resolves.toMatchObject({ id: 'u1' })
  })

  it('EC-4: token of a signed-out or deleted account → login with session-expired', async () => {
    requestCookies = [{ name: SESSION_COOKIE, value: 'still-valid-jwt' }]
    getUser.mockResolvedValue({ data: { user: null }, error: { status: 403, code: 'user_not_found' } })
    await expect(requireUser()).rejects.toMatchObject({ url: '/login?notice=session-expired' })
  })

  it('AC-13: no session at all → plain /login', async () => {
    const missing = Object.assign(new Error('Auth session missing!'), {
      name: 'AuthSessionMissingError',
      __isAuthError: true,
      status: 400,
    })
    getUser.mockResolvedValue({ data: { user: null }, error: missing })
    await expect(requireUser()).rejects.toMatchObject({ url: '/login' })
  })

  it('auth server outage is an error, not a logout', async () => {
    requestCookies = [{ name: SESSION_COOKIE, value: 'x' }]
    getUser.mockResolvedValue({ data: { user: null }, error: { status: 0, name: 'AuthRetryableFetchError' } })
    await expect(requireUser()).rejects.toThrow('auth_unavailable')
  })

  it('hasSessionCookie recognises chunked Supabase cookies only', () => {
    expect(hasSessionCookie([{ name: 'sb-abcd-auth-token.0' }])).toBe(true)
    expect(hasSessionCookie([{ name: 'theme' }])).toBe(false)
  })
})
