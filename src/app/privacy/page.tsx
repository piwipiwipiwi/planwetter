// AC-23: reachable for everyone, signed in or not (the proxy does not protect /privacy).
import type { Metadata } from 'next'
import Link from 'next/link'
import { PrivacyNotice } from '@/features/privacy/PrivacyNotice'

export const metadata: Metadata = { title: 'Datenschutz · PlanWetter' }

export default function PrivacyPage() {
  return (
    <main className="mx-auto w-full max-w-3xl space-y-6 px-4 py-10">
      <Link href="/" className="text-sm text-primary underline-offset-4 hover:underline">
        ← Zurück zu PlanWetter
      </Link>
      <PrivacyNotice />
    </main>
  )
}
