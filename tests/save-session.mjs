// Saves the session for the signed-in E2E journeys (npm run test:e2e:login).
// Opens the installed Google Chrome as a normal window with a fresh, empty profile. The user
// signs in there by hand, Turnstile included; nothing is typed or solved by a script. Once the
// overview is open, Playwright attaches to that window, writes the session cookies to
// tests/.auth/user.json (git-ignored) and closes the window. The temporary profile is deleted.
import { spawn } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from '@playwright/test'

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const PORT = 9333
const LOGIN = 'http://localhost:3000/login'
const SESSION_FILE = path.join(path.dirname(fileURLToPath(import.meta.url)), '.auth', 'user.json')
const profile = mkdtempSync(path.join(tmpdir(), 'planwetter-e2e-'))

const chrome = spawn(
  CHROME,
  [`--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--no-first-run', '--no-default-browser-check', LOGIN],
  { stdio: 'ignore' },
)

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

async function attach() {
  for (let i = 0; i < 30; i++) {
    try {
      return await chromium.connectOverCDP(`http://127.0.0.1:${PORT}`)
    } catch {
      await sleep(1000)
    }
  }
  throw new Error('Chrome hat sich nicht gemeldet.')
}

try {
  const browser = await attach()
  const context = browser.contexts()[0]
  console.log('Bitte im geöffneten Chrome-Fenster anmelden. Ich warte, bis die Übersicht erscheint (max. 10 Minuten) …')
  const deadline = Date.now() + 10 * 60 * 1000
  let signedIn = false
  while (Date.now() < deadline && !signedIn) {
    signedIn = context.pages().some((page) => new URL(page.url()).pathname === '/dashboard')
    if (!signedIn) await sleep(1500)
  }
  if (!signedIn) throw new Error('Keine Anmeldung innerhalb von 10 Minuten.')
  await sleep(1500)
  await context.storageState({ path: SESSION_FILE })
  console.log('Sitzung gespeichert in tests/.auth/user.json. Das Fenster wird geschlossen.')
  await browser.close()
} catch (error) {
  console.error(error instanceof Error ? error.message : error)
  process.exitCode = 1
} finally {
  chrome.kill()
  await sleep(500)
  rmSync(profile, { recursive: true, force: true })
}
