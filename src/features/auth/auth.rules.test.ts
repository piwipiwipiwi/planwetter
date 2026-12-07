import {
  classifyAuthError,
  lockedMessage,
  loginOutcome,
  loginThrottleError,
  messages,
  normalizeEmail,
  noticeMessage,
  remainingMinutes,
  signInError,
  signUpError,
  signupLimitError,
} from './auth.rules';
import { fieldMessages } from './auth.schema';

describe('normalizeEmail', () => {
  it('trims and lower-cases (AC-6)', () => {
    expect(normalizeEmail('  Max@Example.DE ')).toBe('max@example.de');
  });
});

describe('remainingMinutes (AC-11)', () => {
  it.each([
    [900, 15],
    [899, 15],
    [841, 15],
    [840, 14],
    [61, 2],
    [60, 1],
    [1, 1],
    [0, 1],
    [-5, 1],
    [Number.NaN, 1],
  ])('%i seconds → %i minutes', (seconds, minutes) => {
    expect(remainingMinutes(seconds)).toBe(minutes);
  });

  it('builds the fixed lock message', () => {
    expect(lockedMessage(841)).toBe('Zu viele Anmeldeversuche. Bitte versuche es in 15 Minuten erneut.');
    expect(lockedMessage(30)).toBe('Zu viele Anmeldeversuche. Bitte versuche es in 1 Minuten erneut.');
  });
});

describe('loginThrottleError (AC-11, AC-12, parallel requests)', () => {
  it('active lock → message with remaining minutes', () => {
    expect(loginThrottleError({ status: 'locked', retryAfterSeconds: 600 }).formError).toEqual({
      code: 'locked',
      message: 'Zu viele Anmeldeversuche. Bitte versuche es in 10 Minuten erneut.',
    });
  });

  it('slots only taken → "gleich erneut", never minutes', () => {
    const r = loginThrottleError({ status: 'busy' });
    expect(r.formError).toEqual({ code: 'busy', message: 'Bitte versuche es gleich erneut.' });
    expect(r.formError?.message).not.toMatch(/Minute/);
  });
});

describe('classifyAuthError', () => {
  it.each([
    [{ code: 'invalid_credentials', status: 400 }, 'invalid_credentials'],
    [{ code: 'captcha_failed', status: 400 }, 'captcha_failed'],
    [{ code: 'user_already_exists', status: 422 }, 'user_exists'],
    [{ code: 'email_exists', status: 422 }, 'user_exists'],
    [{ code: 'weak_password', status: 422 }, 'weak_password'],
    [{ code: 'over_request_rate_limit', status: 429 }, 'rate_limited'],
    [{ status: 429 }, 'rate_limited'],
    [{ code: 'unexpected_failure', status: 500 }, 'unavailable'],
    [{ status: 503 }, 'unavailable'],
    [{ name: 'AbortError' }, 'unavailable'],
    [{}, 'unavailable'],
  ] as const)('%j → %s', (error, kind) => {
    expect(classifyAuthError(error)).toBe(kind);
  });
});

describe('loginOutcome (AC-7, EC-1)', () => {
  it('only wrong credentials count as a failed attempt', () => {
    expect(loginOutcome('invalid_credentials')).toBe('failed');
    for (const kind of ['captcha_failed', 'rate_limited', 'unavailable', 'user_exists', 'weak_password'] as const) {
      expect(loginOutcome(kind)).toBe('not_counted');
    }
  });
});

describe('signInError', () => {
  it('same message for unknown email and wrong password (AC-10)', () => {
    expect(signInError('invalid_credentials').formError?.message).toBe(
      'E-Mail-Adresse oder Passwort ist falsch.',
    );
  });
  it('captcha failure (AC-7)', () => {
    expect(signInError('captcha_failed').formError?.message).toBe(fieldMessages.captchaMissing);
  });
  it('provider rate limit has no fixed minutes', () => {
    expect(signInError('rate_limited').formError?.message).toBe(messages.providerLoginLimit);
  });
  it('outage → EC-1 text without technical details', () => {
    expect(signInError('unavailable').formError?.message).toBe(
      'Die Anmeldung ist gerade nicht möglich. Bitte versuche es später erneut.',
    );
  });
});

describe('signUpError', () => {
  it('existing account → neutral AC-6 text', () => {
    expect(signUpError('user_exists').formError?.message).toBe(
      'Die Registrierung war mit diesen Angaben nicht möglich. Falls du bereits ein Konto hast, melde dich an.',
    );
  });
  it('weak password → field error on the password (AC-3)', () => {
    expect(signUpError('weak_password')).toEqual({
      ok: false,
      fieldErrors: { password: fieldMessages.passwordTooShort },
    });
  });
  it('provider rate limit and own limit → AC-8 text', () => {
    const text = 'Zu viele Registrierungen. Bitte versuche es später erneut.';
    expect(signUpError('rate_limited').formError?.message).toBe(text);
    expect(signupLimitError().formError?.message).toBe(text);
  });
  it('captcha and outage', () => {
    expect(signUpError('captcha_failed').formError?.code).toBe('captcha_failed');
    expect(signUpError('unavailable').formError?.message).toBe(messages.unavailable);
    expect(signUpError('invalid_credentials').formError?.code).toBe('unavailable');
  });
});

describe('noticeMessage', () => {
  it.each([
    ['signed-out', 'Du wurdest abgemeldet'],
    ['session-expired', 'Deine Sitzung ist abgelaufen. Bitte melde dich erneut an.'],
    ['account-deleted', 'Dein Konto wurde gelöscht.'],
  ])('%s → fixed text', (key, text) => {
    expect(noticeMessage(key)).toBe(text);
  });
  it.each([[undefined], ['toString'], ['<script>'], [['signed-out']]])('ignores %j', (v) => {
    expect(noticeMessage(v as never)).toBeNull();
  });
});
