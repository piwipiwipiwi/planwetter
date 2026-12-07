// /login (AC-9 – AC-12, AC-17, AC-18, AC-22). Signed-in users never get here: the proxy sends
// them to /dashboard (AC-14).
import type { Metadata } from 'next'
import { noticeMessage } from '@/features/auth/auth.rules'
import { AuthNotice } from '@/features/auth/components/AuthNotice'
import { LoginForm } from '@/features/auth/components/LoginForm'

export const metadata: Metadata = { title: 'Anmelden · PlanWetter' }

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ notice?: string | string[] }>
}) {
  const { notice } = await searchParams
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-10">
      <AuthNotice message={noticeMessage(notice)} />
      <LoginForm />
    </main>
  )
}
