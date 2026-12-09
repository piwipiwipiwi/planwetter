// PROJ-3 critical journey: the user changes a limit, saves it, and the rating is computed
// again with the new limit. The original value is put back at the end. Uses the saved session
// and runs after the overview journey (same test account, never in parallel).
import { expect, test, type Page } from '@playwright/test'
import { NO_SESSION, hasSession, keepSession, openOverview } from './session'

test.skip(!hasSession(), NO_SESSION)
test.afterEach(async ({ context }) => keepSession(context))

const WIND_YELLOW = 'Wind: beachtenswert ab … km/h'

async function saveWindYellow(page: Page, value: string): Promise<void> {
  await page.getByRole('button', { name: 'Grenzwerte bearbeiten' }).click()
  const dialog = page.getByRole('dialog', { name: 'Grenzwerte bearbeiten' })
  await expect(dialog).toBeVisible()
  await dialog.getByLabel(WIND_YELLOW).fill(value)
  await dialog.getByRole('button', { name: 'Grenzwerte speichern' }).click()
  // AC-2: confirmation, dialog closes.
  await expect(page.getByText('Grenzwerte gespeichert')).toBeVisible()
  await expect(dialog).toBeHidden()
}

test('Angemeldet: Grenzwert ändern, speichern und sofort neu bewertet sehen (PROJ-3 AC-2, AC-4)', async ({ page }) => {
  await openOverview(page)
  const ratingList = page.getByRole('list', { name: 'Bewertung für drei Tage' })
  await expect(ratingList).toBeVisible()

  // AC-4: the dialog opens with the saved values.
  await page.getByRole('button', { name: 'Grenzwerte bearbeiten' }).click()
  const dialog = page.getByRole('dialog', { name: 'Grenzwerte bearbeiten' })
  const original = await dialog.getByLabel(WIND_YELLOW).inputValue()
  expect(original, 'Das Feld „Wind beachtenswert“ ist nicht vorausgefüllt').toMatch(/^\d+$/)
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  test.skip(original === '1', 'Testkonto steht schon auf 1 km/h; nichts zu ändern')

  try {
    // AC-2: with "beachtenswert ab 1 km/h" every day with any wind gets the wind reason.
    await saveWindYellow(page, '1')
    await expect(ratingList.getByText(/^Gelb: Wind .+ km\/h, beachtenswert ab 1 km\/h$/).first()).toBeVisible()
  } finally {
    // Put the account back the way it was.
    await saveWindYellow(page, original)
  }
  await expect(ratingList.getByText(/beachtenswert ab 1 km\/h$/)).toHaveCount(0)
})
