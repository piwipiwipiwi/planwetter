// /signup (AC-1 – AC-8). Signed-in users never get here: the proxy sends them to /dashboard (AC-14).
import type { Metadata } from 'next'
import { SignupForm } from '@/features/auth/components/SignupForm'

export const metadata: Metadata = { title: 'Registrieren · PlanWetter' }

export default function SignupPage() {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-10">
      <SignupForm />
    </main>
  )
}
