// AC-15: "/" has no content of its own. The proxy already redirects; this is the fallback in
// case the proxy did not run for this request.
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

export default async function Home() {
  const supabase = await createClient()
  const { data } = await supabase.auth.getClaims()
  redirect(data?.claims?.sub ? '/dashboard' : '/login')
}
