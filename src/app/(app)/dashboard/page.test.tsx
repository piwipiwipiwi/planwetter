// Written by /qa PROJ-2: regression guard for the refined PROJ-1 AC-19.
import { render, screen, within } from '@testing-library/react'

vi.mock('@/features/auth/session', () => ({
  requireUser: async () => ({ id: '11111111-1111-1111-1111-111111111111', email: 'pruefer@example.test' }),
}))
vi.mock('@/features/weather/location.data', () => ({ getSavedLocation: async () => ({ ok: true, location: null }) }))
vi.mock('@/features/auth/auth.actions', () => ({ signOut: vi.fn(), deleteAccount: vi.fn() }))
vi.mock('@/features/weather/weather.actions', () => ({
  searchLocations: vi.fn(), saveSelectedLocation: vi.fn(), removeLocation: vi.fn(), loadForecast: vi.fn(),
}))
vi.mock('@/features/rating/thresholds.data', () => ({ getThresholds: async () => ({ ok: true, thresholds: null }) }))
vi.mock('@/features/rating/rating.actions', () => ({ saveThresholdsAction: vi.fn(), loadForecastWithRating: vi.fn() }))
vi.mock('sonner', () => ({ toast: Object.assign(vi.fn(), { error: vi.fn() }) }))

const { default: AppLayout } = await import('@/app/(app)/layout')
const { default: DashboardPage } = await import('@/app/(app)/dashboard/page')

it('PROJ-1 AC-19 (refined 2026-12-09): header, sr-only h1 „Übersicht“ in main, PROJ-2 section instead of the welcome card', async () => {
  const page = await DashboardPage()
  const tree = await AppLayout({ children: page })
  render(tree)
  const banner = screen.getByRole('banner')
  expect(within(banner).getByText('PlanWetter')).toBeInTheDocument()
  expect(within(banner).getByText('pruefer@example.test')).toBeInTheDocument()
  expect(within(banner).getByRole('button', { name: 'Abmelden' })).toBeInTheDocument()
  const main = screen.getByRole('main')
  const h1s = screen.getAllByRole('heading', { level: 1 })
  expect(h1s).toHaveLength(1)
  expect(h1s[0]).toHaveTextContent('Übersicht')
  expect(main).toContainElement(h1s[0])
  expect(h1s[0]).toHaveClass('sr-only')
  expect(within(main).getByRole('heading', { level: 2, name: 'Ort & Vorhersage' })).toBeInTheDocument()
  expect(screen.queryByText(/Willkommen bei PlanWetter/)).toBeNull()
  // header precedes main in document order
  expect(banner.compareDocumentPosition(main) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
})
