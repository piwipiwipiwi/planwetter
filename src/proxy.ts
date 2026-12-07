// PROJ-1 proxy: refreshes the Supabase session on every request and does the fast redirects.
// AC-13 (protected → login), AC-14 (login/signup while signed in → dashboard), AC-15 (`/`),
// AC-17 (protected pages are never cached), AC-18 (stale session → notice). The binding check
// for protected content is requireUser() in src/features/auth/session.ts (EC-4).
import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

const PROTECTED_PREFIXES = ['/dashboard']
const AUTH_PAGES = ['/login', '/signup']
const TIMEOUT_MS = 10_000

const fetchWithTimeout: typeof fetch = (input, init) =>
  fetch(input, { ...init, signal: init?.signal ?? AbortSignal.timeout(TIMEOUT_MS) })

function matches(pathname: string, prefixes: string[]) {
  return prefixes.some((p) => pathname === p || pathname.startsWith(`${p}/`))
}

function hasSessionCookie(request: NextRequest) {
  return request.cookies.getAll().some(({ name }) => name.startsWith('sb-') && name.includes('-auth-token'))
}

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      global: { fetch: fetchWithTimeout },
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(cookiesToSet, headers) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          response = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options))
          Object.entries(headers ?? {}).forEach(([key, value]) => response.headers.set(key, value))
        },
      },
    },
  )

  const hadSessionCookie = hasSessionCookie(request)
  let signedIn = false
  try {
    // Refreshes an expired session and writes the new cookies through setAll.
    const { data } = await supabase.auth.getClaims()
    signedIn = Boolean(data?.claims?.sub)
  } catch {
    signedIn = false
  }

  const { pathname } = request.nextUrl
  const isProtected = matches(pathname, PROTECTED_PREFIXES)

  const redirectTo = (path: string, notice?: string) => {
    const url = request.nextUrl.clone()
    url.pathname = path
    url.search = notice ? `?notice=${notice}` : ''
    const redirect = NextResponse.redirect(url)
    // Keep refreshed or cleared session cookies on the redirect.
    response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie))
    redirect.headers.set('Cache-Control', 'private, no-store')
    return redirect
  }

  if (pathname === '/') return redirectTo(signedIn ? '/dashboard' : '/login')

  if (isProtected && !signedIn) {
    return redirectTo('/login', hadSessionCookie ? 'session-expired' : undefined)
  }

  if (signedIn && matches(pathname, AUTH_PAGES)) {
    // getClaims checks the token locally (ES256). A session revoked elsewhere (sign-out on another
    // device, account deleted) still has a valid token for up to an hour, and requireUser would
    // send it straight back here — a redirect loop (BUG-4). Ask the auth server before redirecting;
    // if it refuses, clear the stale cookies locally and show the page (AC-18, EC-4).
    let confirmed = false
    try {
      const { data } = await supabase.auth.getUser()
      confirmed = Boolean(data?.user)
      if (!confirmed) await supabase.auth.signOut({ scope: 'local' })
    } catch {
      confirmed = false
    }
    if (confirmed) return redirectTo('/dashboard')
  }

  if (isProtected) {
    // Back button after sign-out must not show the page from cache (AC-17).
    response.headers.set('Cache-Control', 'private, no-cache, no-store, must-revalidate, max-age=0')
  }
  return response
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)'],
}
