import * as React from 'react'
import { fireEvent, render, screen } from '@testing-library/react'

const reset = vi.fn()
vi.mock('@marsidev/react-turnstile', () => ({
  Turnstile: React.forwardRef(function FakeTurnstile(
    props: { onSuccess: (t: string) => void },
    ref: React.Ref<{ reset: () => void }>,
  ) {
    React.useImperativeHandle(ref, () => ({ reset }))
    return (
      <button type="button" onClick={() => props.onSuccess('tok')}>
        captcha lösen
      </button>
    )
  }),
}))

const signUp = vi.fn()
vi.mock('../auth.actions', () => ({ signUp: (...a: unknown[]) => signUp(...a) }))

const { SignupForm } = await import('./SignupForm')
const { messages } = await import('../auth.rules')
const { fieldMessages } = await import('../auth.schema')

function fillAndSubmit(email: string, password: string) {
  fireEvent.change(screen.getByLabelText('E-Mail-Adresse'), { target: { value: email } })
  fireEvent.change(screen.getByLabelText('Passwort'), { target: { value: password } })
  fireEvent.click(screen.getByRole('button', { name: 'captcha lösen' }))
  fireEvent.click(screen.getByRole('button', { name: 'Konto anlegen' }))
}

beforeEach(() => {
  vi.clearAllMocks()
  render(<SignupForm />)
})

it('AC-3: too short password → field error, nothing is sent, the hint is visible', async () => {
  expect(screen.getByText('Mindestens 8 Zeichen.')).toBeInTheDocument()
  fillAndSubmit('max@example.de', 'kurz')
  expect(await screen.findByText(fieldMessages.passwordTooShort)).toBeInTheDocument()
  expect(signUp).not.toHaveBeenCalled()
})

it('AC-6: existing account → neutral message with a link to the login', async () => {
  signUp.mockResolvedValue({ ok: false, formError: { code: 'user_exists', message: messages.userExists } })
  fillAndSubmit('max@example.de', 'richtig-1')
  const alert = await screen.findByRole('alert')
  expect(alert).toHaveTextContent(messages.userExists)
  expect(screen.getByRole('link', { name: 'Zur Anmeldung' })).toHaveAttribute('href', '/login')
  expect(screen.getByLabelText('E-Mail-Adresse')).toHaveValue('max@example.de')
  expect(screen.getByLabelText('Passwort')).toHaveValue('')
  expect(reset).toHaveBeenCalledTimes(1)
})

it('AC-8: limit message, no login link', async () => {
  signUp.mockResolvedValue({ ok: false, formError: { code: 'signup_limited', message: messages.signupLimit } })
  fillAndSubmit('max@example.de', 'richtig-1')
  expect(await screen.findByRole('alert')).toHaveTextContent(messages.signupLimit)
  expect(screen.queryByRole('link', { name: 'Zur Anmeldung' })).not.toBeInTheDocument()
})

it('server field error (weak password) lands under the password field', async () => {
  signUp.mockResolvedValue({ ok: false, fieldErrors: { password: 'Bitte wähle ein anderes Passwort.' } })
  fillAndSubmit('max@example.de', 'richtig-1')
  expect(await screen.findByText('Bitte wähle ein anderes Passwort.')).toBeInTheDocument()
})

it('AC-23: the privacy notice is linked before signing up', () => {
  expect(screen.getByRole('link', { name: 'Datenschutzhinweisen' })).toHaveAttribute('href', '/privacy')
  expect(screen.getByLabelText('Passwort')).toHaveAttribute('autocomplete', 'new-password')
})

it('BUG-2 (SEC-05): a submit before hydration is a POST, the fields never land in the URL', () => {
  const form = screen.getByRole('button', { name: 'Konto anlegen' }).closest('form')
  expect(form).toHaveAttribute('method', 'post')
})
