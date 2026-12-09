// PROJ-1 critical journey: a signed-out visitor never reaches the protected area and can
// read the privacy notes before signing in. Needs no session.
import { expect, test } from '@playwright/test'

test('Abgemeldet: Übersicht und Startseite führen zur Anmeldung, Datenschutz ist erreichbar (PROJ-1 AC-13, AC-15, AC-23)', async ({
  page,
}) => {
  // AC-13: the overview opened directly sends a signed-out visitor to the login page.
  await page.goto('/dashboard')
  await expect(page).toHaveURL(/\/login$/)
  await expect(page.getByRole('heading', { name: 'Anmelden', level: 1 })).toBeVisible()
  await expect(page.getByText('Übersicht', { exact: true })).toHaveCount(0)

  // AC-15: the start page sends a signed-out visitor to the login page as well.
  await page.goto('/')
  await expect(page).toHaveURL(/\/login$/)

  // AC-23: the privacy notes are one click away from the login page, before any sign-in.
  await page.getByRole('link', { name: 'Datenschutz' }).click()
  await expect(page).toHaveURL(/\/privacy$/)
  await expect(page.getByRole('heading', { name: 'Datenschutzhinweise', level: 1 })).toBeVisible()
})
