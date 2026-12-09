'use server'
// PROJ-3 server actions. Each one asks requireUser() first; the user id comes only from the
// session, never from the browser. Limits are checked again here (SEC-02, AC-3).
import { requireUser } from '@/features/auth/session'
import { getForecastWithRating, type ForecastWithRating } from './rating.server'
import { saveThresholds } from './thresholds.data'
import { thresholdsSchema, type ThresholdKey, type Thresholds } from './thresholds.schema'

export type SaveThresholdsResult =
  | { ok: true; thresholds: Thresholds }
  | { ok: false; code: 'invalid_input'; fieldErrors: Partial<Record<ThresholdKey, string>> }
  | { ok: false; code: 'storage_failed' }

/** The forecast for the saved place with its rating; stores the check (AC-1, AC-8 to AC-10). */
export async function loadForecastWithRating(): Promise<ForecastWithRating> {
  const user = await requireUser()
  return getForecastWithRating(user.id)
}

/** Creates or replaces the user's limits (AC-2); invalid input stores nothing (AC-3). */
export async function saveThresholdsAction(input: unknown): Promise<SaveThresholdsResult> {
  const user = await requireUser()
  const parsed = thresholdsSchema.safeParse(input)
  if (!parsed.success) {
    const fieldErrors: Partial<Record<ThresholdKey, string>> = {}
    for (const issue of parsed.error.issues) {
      const key = issue.path[0] as ThresholdKey | undefined
      if (key && !fieldErrors[key]) fieldErrors[key] = issue.message
    }
    return { ok: false, code: 'invalid_input', fieldErrors }
  }
  return saveThresholds(user.id, parsed.data)
}
