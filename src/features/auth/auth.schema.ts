// PROJ-1 form rules — shared by the browser forms and the server actions (AC-3, AC-4, AC-7).
import { z } from 'zod';

export const EMAIL_MAX = 254;
export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 72;
export const CAPTCHA_TOKEN_MAX = 2048;

export const fieldMessages = {
  emailRequired: 'Bitte gib deine E-Mail-Adresse ein.',
  emailInvalid: 'Bitte gib eine gültige E-Mail-Adresse ein.',
  emailTooLong: `Die E-Mail-Adresse darf höchstens ${EMAIL_MAX} Zeichen lang sein.`,
  passwordRequired: 'Bitte gib dein Passwort ein.',
  passwordTooShort: `Das Passwort muss mindestens ${PASSWORD_MIN} Zeichen lang sein.`,
  passwordTooLong: `Das Passwort darf höchstens ${PASSWORD_MAX} Zeichen lang sein.`,
  captchaMissing:
    'Die Sicherheitsprüfung ist fehlgeschlagen. Bitte warte, bis sie abgeschlossen ist, und versuche es erneut.',
} as const;

/** Trimmed, lower-cased, valid format, at most 254 characters. */
export const emailSchema = z
  .string({ error: fieldMessages.emailRequired })
  .trim()
  .toLowerCase()
  .min(1, fieldMessages.emailRequired)
  .max(EMAIL_MAX, fieldMessages.emailTooLong)
  .pipe(z.email(fieldMessages.emailInvalid));

/** Registration: 8 to 72 characters (AC-3). Not trimmed — spaces are part of a password. */
export const newPasswordSchema = z
  .string({ error: fieldMessages.passwordRequired })
  .min(1, fieldMessages.passwordRequired)
  .min(PASSWORD_MIN, fieldMessages.passwordTooShort)
  .max(PASSWORD_MAX, fieldMessages.passwordTooLong);

/** Login: only required and the upper bound; the length rule is the registration's (AC-4). */
export const loginPasswordSchema = z
  .string({ error: fieldMessages.passwordRequired })
  .min(1, fieldMessages.passwordRequired)
  .max(PASSWORD_MAX, fieldMessages.passwordTooLong);

/** Turnstile token: required, at most 2048 characters (AC-7). */
export const captchaTokenSchema = z
  .string({ error: fieldMessages.captchaMissing })
  .min(1, fieldMessages.captchaMissing)
  .max(CAPTCHA_TOKEN_MAX, fieldMessages.captchaMissing);

export const signUpSchema = z.object({
  email: emailSchema,
  password: newPasswordSchema,
  captchaToken: captchaTokenSchema,
});

export const signInSchema = z.object({
  email: emailSchema,
  password: loginPasswordSchema,
  captchaToken: captchaTokenSchema,
});

export type SignUpInput = z.infer<typeof signUpSchema>;
export type SignInInput = z.infer<typeof signInSchema>;
