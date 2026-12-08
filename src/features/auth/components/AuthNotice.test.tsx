import { render } from '@testing-library/react'

const toast = vi.fn()
vi.mock('sonner', () => ({ toast: (...a: unknown[]) => toast(...a) }))

const replace = vi.fn()
vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace }),
  usePathname: () => '/login',
}))

const { AuthNotice } = await import('./AuthNotice')
const { notices } = await import('../auth.rules')

beforeEach(() => vi.clearAllMocks())

it('AC-17: shows the notice once and removes ?notice= from the address', () => {
  const { rerender } = render(<AuthNotice message={notices['signed-out']} />)
  rerender(<AuthNotice message={notices['signed-out']} />)
  expect(toast).toHaveBeenCalledTimes(1)
  expect(toast).toHaveBeenCalledWith('Du wurdest abgemeldet')
  expect(replace).toHaveBeenCalledWith('/login', { scroll: false })
})

it('AC-18/AC-22: a different notice is shown as well', () => {
  const { rerender } = render(<AuthNotice message={notices['session-expired']} />)
  rerender(<AuthNotice message={notices['account-deleted']} />)
  expect(toast).toHaveBeenNthCalledWith(1, 'Deine Sitzung ist abgelaufen. Bitte melde dich erneut an.')
  expect(toast).toHaveBeenNthCalledWith(2, 'Dein Konto wurde gelöscht.')
})

it('no notice → no toast, the address is left alone', () => {
  render(<AuthNotice message={null} />)
  expect(toast).not.toHaveBeenCalled()
  expect(replace).not.toHaveBeenCalled()
})
