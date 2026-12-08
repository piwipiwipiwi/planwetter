import * as React from 'react'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'

const reset = vi.fn()
vi.mock('@marsidev/react-turnstile', () => ({
  Turnstile: React.forwardRef(function FakeTurnstile(
    props: { onSuccess: (t: string) => void; onExpire: () => void },
    ref: React.Ref<{ reset: () => void }>,
  ) {
    React.useImperativeHandle(ref, () => ({ reset }))
    return (
      <>
        <button type="button" onClick={() => props.onSuccess('tok')}>
          captcha lösen
        </button>
        <button type="button" onClick={() => props.onExpire()}>
          captcha ablaufen
        </button>
      </>
    )
  }),
}))

const signIn = vi.fn()
vi.mock('../auth.actions', () => ({ signIn: (...a: unknown[]) => signIn(...a) }))

const { LoginForm } = await import('./LoginForm')
const { messages } = await import('../auth.rules')
const { fieldMessages } = await import('../auth.schema')

function fill(email: string, password: string) {
  fireEvent.change(screen.getByLabelText('E-Mail-Adresse'), { target: { value: email } })
  fireEvent.change(screen.getByLabelText('Passwort'), { target: { value: password } })
}
const submit = () => fireEvent.click(screen.getByRole('button', { name: 'Anmelden' }))
const solve = () => fireEvent.click(screen.getByRole('button', { name: 'captcha lösen' }))

beforeEach(() => {
  vi.clearAllMocks()
  render(<LoginForm />)
})

it('AC-4: invalid input → field errors, nothing is sent', async () => {
  fill('kaputt', '')
  solve()
  submit()
  expect(await screen.findByText(fieldMessages.emailInvalid)).toBeInTheDocument()
  expect(screen.getByText(fieldMessages.passwordRequired)).toBeInTheDocument()
  expect(signIn).not.toHaveBeenCalled()
})

it('AC-7: no captcha solved → hint under the widget, nothing is sent', async () => {
  fill('max@example.de', 'richtig-1')
  submit()
  expect(await screen.findByText(fieldMessages.captchaMissing)).toBeInTheDocument()
  expect(signIn).not.toHaveBeenCalled()
})

it('AC-7: an expired token counts as missing', async () => {
  fill('max@example.de', 'richtig-1')
  solve()
  fireEvent.click(screen.getByRole('button', { name: 'captcha ablaufen' }))
  submit()
  expect(await screen.findByText(fieldMessages.captchaMissing)).toBeInTheDocument()
  expect(signIn).not.toHaveBeenCalled()
})

it('AC-10: rejection → message, email kept, password cleared, widget reset', async () => {
  signIn.mockResolvedValue({ ok: false, formError: { code: 'invalid_credentials', message: messages.invalidCredentials } })
  fill('max@example.de', 'falsch-123')
  solve()
  submit()
  expect(await screen.findByRole('alert')).toHaveTextContent(messages.invalidCredentials)
  expect(signIn).toHaveBeenCalledWith({ email: 'max@example.de', password: 'falsch-123', captchaToken: 'tok' })
  expect(screen.getByLabelText('E-Mail-Adresse')).toHaveValue('max@example.de')
  expect(screen.getByLabelText('Passwort')).toHaveValue('')
  expect(reset).toHaveBeenCalledTimes(1)
})

it('AC-7: after a rejection the token is used up — a second submit needs a new one', async () => {
  signIn.mockResolvedValue({ ok: false, formError: { code: 'captcha_failed', message: messages.captchaFailed } })
  fill('max@example.de', 'falsch-123')
  solve()
  submit()
  await screen.findByRole('alert')
  fill('max@example.de', 'falsch-456')
  submit()
  expect(await screen.findByText(fieldMessages.captchaMissing)).toBeInTheDocument()
  expect(signIn).toHaveBeenCalledTimes(1)
})

it('EC-1: the action call itself fails → fixed message, password cleared', async () => {
  signIn.mockRejectedValue(new Error('network'))
  fill('max@example.de', 'richtig-1')
  solve()
  submit()
  expect(await screen.findByRole('alert')).toHaveTextContent(messages.unavailable)
  expect(screen.getByLabelText('Passwort')).toHaveValue('')
  expect(reset).toHaveBeenCalled()
})

it('EC-2: while the request runs the button is disabled and shows progress', async () => {
  let resolve!: (v: unknown) => void
  signIn.mockReturnValue(new Promise((r) => (resolve = r)))
  fill('max@example.de', 'richtig-1')
  solve()
  submit()
  const busy = await screen.findByRole('button', { name: /Wird angemeldet/ })
  expect(busy).toBeDisabled()
  fireEvent.click(busy)
  expect(signIn).toHaveBeenCalledTimes(1)
  await act(async () => resolve({ ok: false, formError: { code: 'busy', message: messages.busy } }))
  await waitFor(() => expect(screen.getByRole('button', { name: 'Anmelden' })).toBeEnabled())
})

it('AC-5: the eye button shows and hides the password', () => {
  const field = screen.getByLabelText('Passwort')
  expect(field).toHaveAttribute('type', 'password')
  fireEvent.click(screen.getByRole('button', { name: 'Passwort anzeigen' }))
  expect(field).toHaveAttribute('type', 'text')
  fireEvent.click(screen.getByRole('button', { name: 'Passwort verbergen' }))
  expect(field).toHaveAttribute('type', 'password')
})

it('links to the signup page', () => {
  expect(screen.getByRole('link', { name: 'Registrieren' })).toHaveAttribute('href', '/signup')
})

it('BUG-2 (SEC-05): a submit before hydration is a POST, the fields never land in the URL', () => {
  const form = screen.getByRole('button', { name: 'Anmelden' }).closest('form')
  expect(form).toHaveAttribute('method', 'post')
})
