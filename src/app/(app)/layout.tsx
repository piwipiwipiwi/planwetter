// Protected area (AC-13, AC-17, AC-19, EC-4). requireUser() is the binding check — the proxy
// redirect alone is not relied upon. It redirects signed-out visitors to /login.
import { requireUser } from '@/features/auth/session'
import { AppHeader } from '@/features/auth/components/AppHeader'
import { BfcacheGuard } from '@/features/auth/components/BfcacheGuard'

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser()
  return (
    <>
      <BfcacheGuard />
      <AppHeader email={user.email ?? ''} />
      <main className="mx-auto w-full max-w-3xl flex-1 space-y-6 px-4 py-8">{children}</main>
    </>
  )
}
