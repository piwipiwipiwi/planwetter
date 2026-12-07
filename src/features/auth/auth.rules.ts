// PROJ-1 pure rules: normalisation, lock minutes, error → fixed German message.
// Time and errors come in as inputs so every branch is unit-testable (design.md → Feste Meldungen).
import { fieldMessages } from './auth.schema';

export const messages = {
  invalidCredentials: 'E-Mail-Adresse oder Passwort ist falsch.',
  busy: 'Bitte versuche es gleich erneut.',
  providerLoginLimit: 'Zu viele Anmeldeversuche. Bitte versuche es in einigen Minuten erneut.',
  userExists:
    'Die Registrierung war mit diesen Angaben nicht möglich. Falls du bereits ein Konto hast, melde dich an.',
  captchaFailed: fieldMessages.captchaMissing,
  signupLimit: 'Zu viele Registrierungen. Bitte versuche es später erneut.',
  unavailable: 'Die Anmeldung ist gerade nicht möglich. Bitte versuche es später erneut.',
  deleteFailed: 'Das Konto konnte gerade nicht gelöscht werden. Bitte versuche es erneut.',
} as const;

export const notices = {
  'signed-out': 'Du wurdest abgemeldet',
  'session-expired': 'Deine Sitzung ist abgelaufen. Bitte melde dich erneut an.',
  'account-deleted': 'Dein Konto wurde gelöscht.',
} as const;

export type NoticeKey = keyof typeof notices;

export type FormErrorCode =
  | 'invalid_credentials'
  | 'locked'
  | 'busy'
  | 'provider_rate_limited'
  | 'user_exists'
  | 'captcha_failed'
  | 'signup_limited'
  | 'unavailable';

export type FieldName = 'email' | 'password' | 'captchaToken';

/** What a rejected server action returns to the form. */
export type AuthFormResult = {
  ok: false;
  formError?: { code: FormErrorCode; message: string };
  fieldErrors?: Partial<Record<FieldName, string>>;
};

/** Same normalisation as the schema, for keys that must match it (throttle hash). */
export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

/** Remaining lock minutes, rounded up, at least 1 (AC-11). */
export function remainingMinutes(retryAfterSeconds: number): number {
  if (!Number.isFinite(retryAfterSeconds) || retryAfterSeconds <= 0) return 1;
  return Math.max(1, Math.ceil(retryAfterSeconds / 60));
}

export function lockedMessage(retryAfterSeconds: number): string {
  // Wording fixed by AC-11 („in X Minuten“), also for X = 1.
  return `Zu viele Anmeldeversuche. Bitte versuche es in ${remainingMinutes(retryAfterSeconds)} Minuten erneut.`;
}

/** Result of „Anmeldeversuch beginnen“ when it refuses (AC-11, AC-12, parallel requests). */
export type LoginThrottleRejection =
  | { status: 'locked'; retryAfterSeconds: number }
  | { status: 'busy' };

export function loginThrottleError(rejection: LoginThrottleRejection): AuthFormResult {
  if (rejection.status === 'locked') {
    return {
      ok: false,
      formError: { code: 'locked', message: lockedMessage(rejection.retryAfterSeconds) },
    };
  }
  // Slots taken by running attempts, no lock yet: never name minutes here.
  return { ok: false, formError: { code: 'busy', message: messages.busy } };
}

export function signupLimitError(): AuthFormResult {
  return { ok: false, formError: { code: 'signup_limited', message: messages.signupLimit } };
}

/** Anything shaped like a Supabase AuthError, a fetch failure or a timeout. */
export type AuthErrorLike = { code?: string | null; status?: number | null; name?: string | null };

export type AuthErrorKind =
  | 'invalid_credentials'
  | 'captcha_failed'
  | 'user_exists'
  | 'weak_password'
  | 'rate_limited'
  | 'unavailable';

/** Classifies a Supabase auth error. Unknown or missing codes count as „unavailable“ (EC-1). */
export function classifyAuthError(error: AuthErrorLike): AuthErrorKind {
  switch (error.code) {
    case 'invalid_credentials':
      return 'invalid_credentials';
    case 'captcha_failed':
      return 'captcha_failed';
    case 'user_already_exists':
    case 'email_exists':
      return 'user_exists';
    case 'weak_password':
      return 'weak_password';
    case 'over_request_rate_limit':
      return 'rate_limited';
  }
  if (error.status === 429) return 'rate_limited';
  return 'unavailable';
}

/** How a finished login attempt is booked: only wrong credentials count as a failure (AC-7, EC-1). */
export function loginOutcome(kind: AuthErrorKind): 'failed' | 'not_counted' {
  return kind === 'invalid_credentials' ? 'failed' : 'not_counted';
}

export function signInError(kind: AuthErrorKind): AuthFormResult {
  switch (kind) {
    case 'invalid_credentials':
      return { ok: false, formError: { code: 'invalid_credentials', message: messages.invalidCredentials } };
    case 'captcha_failed':
      return { ok: false, formError: { code: 'captcha_failed', message: messages.captchaFailed } };
    case 'rate_limited':
      return { ok: false, formError: { code: 'provider_rate_limited', message: messages.providerLoginLimit } };
    default:
      return { ok: false, formError: { code: 'unavailable', message: messages.unavailable } };
  }
}

export function signUpError(kind: AuthErrorKind): AuthFormResult {
  switch (kind) {
    case 'user_exists':
      return { ok: false, formError: { code: 'user_exists', message: messages.userExists } };
    case 'captcha_failed':
      return { ok: false, formError: { code: 'captcha_failed', message: messages.captchaFailed } };
    case 'weak_password':
      return { ok: false, fieldErrors: { password: fieldMessages.passwordTooShort } };
    case 'rate_limited':
      return signupLimitError();
    default:
      return { ok: false, formError: { code: 'unavailable', message: messages.unavailable } };
  }
}

export function unavailableError(): AuthFormResult {
  return { ok: false, formError: { code: 'unavailable', message: messages.unavailable } };
}

/** Maps the `notice` query value to its fixed text; anything else shows nothing. */
export function noticeMessage(value: string | string[] | undefined): string | null {
  if (typeof value !== 'string') return null;
  return Object.hasOwn(notices, value) ? notices[value as NoticeKey] : null;
}
