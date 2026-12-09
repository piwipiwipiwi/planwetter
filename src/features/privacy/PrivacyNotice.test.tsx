// Written by /qa PROJ-2: the privacy notice states what AC-22 requires about the saved place.
import { render, screen } from '@testing-library/react'
import { PrivacyNotice } from './PrivacyNotice'

describe('PrivacyNotice (PROJ-2 AC-22)', () => {
  beforeEach(() => render(<PrivacyNotice />))

  it('names the stored place fields and their purpose, and that search term and forecast are not stored', () => {
    const text = document.body.textContent ?? ''
    expect(text).toMatch(/Für deinen Ort:\s*Name, Region, Land und\s*Koordinaten/)
    expect(text).toMatch(/Vorhersage zeigen können/)
    expect(text).toMatch(/Dein Suchbegriff und die Vorhersage werden nicht gespeichert/)
  })

  it('names Open-Meteo, its seat, what it receives and its 90-day log retention', () => {
    const text = document.body.textContent ?? ''
    expect(text).toMatch(/Open-Meteo \(OpenMeteo GmbH, Schweiz\)/)
    expect(text).toMatch(/IP-Adresse unseres Servers/)
    expect(text).toMatch(/weder deine E-Mail-Adresse noch deine Nutzer-ID noch deine IP-Adresse/)
    expect(text).toMatch(/bis zu 90 Tage/)
  })

  it('states the retention of the place and how to remove it', () => {
    const text = document.body.textContent ?? ''
    expect(text).toMatch(/Dein Ort, bis du ihn entfernst, durch einen anderen ersetzt oder dein Konto löschst, dann sofort/)
    expect(screen.getByRole('heading', { level: 2, name: 'So entfernst du deinen Ort' })).toBeInTheDocument()
    expect(text).toMatch(/Konto, Profil und gespeicherter Ort werden sofort gelöscht/)
  })
})

// Written by /qa PROJ-3: the privacy notice states what PROJ-3 AC-16 requires.
describe('PrivacyNotice (PROJ-3 AC-16)', () => {
  beforeEach(() => render(<PrivacyNotice />))

  it('names limits and last check with place name, without coordinates, and the purpose', () => {
    const text = document.body.textContent ?? ''
    expect(text).toMatch(/deine zehn Grenzwerte und deine letzte Wetterprüfung \(Zeitpunkt, Ortsname, Region und Land/)
    expect(text).toMatch(/keine Koordinaten\)/)
    expect(text).toMatch(/Zweck\s+ist die persönliche Bewertung der Vorhersage/)
  })

  it('states that the next check replaces the last and when both are deleted', () => {
    const text = document.body.textContent ?? ''
    expect(text).toMatch(/Jede neue Prüfung ersetzt die vorige/)
    expect(text).toMatch(/Die Prüfung wird\s+gelöscht, wenn du deinen Ort entfernst/)
    expect(text).toMatch(/Grenzwerte und Prüfung werden gelöscht, wenn du dein Konto\s+löschst/)
    expect(text).toMatch(/ebenso deine Grenzwerte und deine letzte Wetterprüfung/)
  })
})
