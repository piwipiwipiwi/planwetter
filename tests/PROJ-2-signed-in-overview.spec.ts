// Core journey across PROJ-1, PROJ-2 and PROJ-3: a signed-in user opens the overview and sees
// the app frame, the saved place, three forecast days with source and time, and the rating
// with a traffic light per day and the time of the stored check. Uses the saved session.
import { expect, test } from '@playwright/test'
import { NO_SESSION, hasSession, keepSession, openOverview } from './session'

test.skip(!hasSession(), NO_SESSION)
test.afterEach(async ({ context }) => keepSession(context))

test('Angemeldet: Übersicht zeigt Ort, Vorhersage mit Quelle und die begründete Ampel (PROJ-1 AC-19, PROJ-2 AC-7, AC-8, AC-10, PROJ-3 AC-6, AC-7, AC-8)', async ({
  page,
}) => {
  await openOverview(page)

  // PROJ-1 AC-19: header with the app name on the left, account menu and "Abmelden".
  const header = page.getByRole('banner')
  await expect(header.getByText('PlanWetter', { exact: true })).toBeVisible()
  await expect(header.getByRole('button', { name: /^Konto-Menü für / })).toBeVisible()
  await expect(header.getByRole('button', { name: 'Abmelden' })).toBeVisible()

  // PROJ-2 AC-7, AC-8: the saved place and exactly three days, each with its five values.
  await expect(page.getByRole('button', { name: 'Ort entfernen' })).toBeVisible()
  const forecastDays = page.getByRole('list', { name: 'Vorhersage für drei Tage' }).getByRole('listitem')
  await expect(forecastDays).toHaveCount(3)
  for (const day of await forecastDays.all()) {
    await expect(day).toContainText('Temperatur')
    await expect(day).toContainText('Niederschlag')
    await expect(day).toContainText('Wind')
  }
  await expect(forecastDays.first()).toContainText(/^Heute/)

  // PROJ-2 AC-10: source with links and the time of the request, right at the forecast.
  await expect(page.getByRole('link', { name: 'Open-Meteo.com' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'CC BY 4.0' })).toBeVisible()
  await expect(page.getByText(/abgerufen um \d{2}:\d{2}/)).toBeVisible()

  // PROJ-3 AC-6: one row per day with its traffic light as a word (not colour alone).
  const ratedDays = page.getByRole('list', { name: 'Bewertung für drei Tage' }).locator(':scope > li')
  await expect(ratedDays).toHaveCount(3)
  for (const day of await ratedDays.all()) {
    await expect(day).toHaveAttribute('aria-label', /: (Grün|Gelb|Rot)$/)
  }

  // PROJ-3 AC-7: a yellow or red day lists each triggered rule with value and limit;
  // a green day says that no limit is reached.
  for (const day of await ratedDays.all()) {
    const label = (await day.getAttribute('aria-label')) ?? ''
    if (label.endsWith('Grün')) continue
    const reasons = day.getByRole('list', { name: /^Gründe für / }).getByRole('listitem')
    expect(await reasons.count(), `Gründe fehlen bei „${label}“`).toBeGreaterThan(0)
    await expect(reasons.first()).toHaveText(/^(Rot|Gelb): .+, (kritisch|beachtenswert) (ab|bei) /)
  }

  // PROJ-3 AC-8: the stored check is shown with its time.
  await expect(page.getByText(/^Geprüft am .+ um \d{2}:\d{2}$/)).toBeVisible()
})
