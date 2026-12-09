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
