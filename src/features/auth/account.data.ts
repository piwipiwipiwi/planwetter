// PROJ-1 account deletion (AC-22): one hard delete through the admin API; the profile and
// every table hung on the account follow by cascade, so nothing is left half-deleted.
import 'server-only'
import { createAdminClient } from '@/lib/supabase/admin'

/** Deletes the auth user for good. The id must come from requireUser(), never from a form. */
export async function deleteAuthUser(userId: string): Promise<{ ok: boolean }> {
  try {
    const { error } = await createAdminClient().auth.admin.deleteUser(userId, false)
    if (error) {
      console.error('auth.account.delete_failed', error.code ?? error.status ?? 'unknown')
      return { ok: false }
    }
    return { ok: true }
  } catch {
    console.error('auth.account.delete_failed', 'unreachable')
    return { ok: false }
  }
}
