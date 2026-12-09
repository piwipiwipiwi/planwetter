// The saved session for the signed-in journeys. The user creates it once with
// `npm run test:e2e:login` (signs in by hand, Turnstile included). It holds session cookies,
// so tests/.auth/ is git-ignored and is never read or printed by anyone but Playwright.
import { existsSync } from 'node:fs'
import path from 'node:path'
import { expect, type BrowserContext, type Page } from '@playwright/test'

export const SESSION_FILE = path.join(__dirname, '.auth', 'user.json')

export const NO_SESSION =
  'Keine gespeicherte Sitzung: einmal `npm run test:e2e:login` ausführen und im Fenster anmelden.'

export function hasSession(): boolean {
  return existsSync(SESSION_FILE)
}

/** Supabase rotates the refresh token, so keep the refreshed cookies for the next run. */
export async function keepSession(context: BrowserContext): Promise<void> {
  await context.storageState({ path: SESSION_FILE })
}

/** Opens the overview and fails with a clear message when the saved session has run out. */
export async function openOverview(page: Page): Promise<void> {
  await page.goto('/dashboard')
  expect(new URL(page.url()).pathname, `Sitzung abgelaufen — ${NO_SESSION}`).toBe('/dashboard')
  await expect(page.getByRole('heading', { name: 'Übersicht', level: 1 })).toBeVisible()
}
