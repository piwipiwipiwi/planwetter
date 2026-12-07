import {
  signInSchema,
  signUpSchema,
  fieldMessages,
  EMAIL_MAX,
  PASSWORD_MAX,
  CAPTCHA_TOKEN_MAX,
} from './auth.schema';

const valid = { email: 'nutzer@example.com', password: 'abcdefgh', captchaToken: 'tok' };

function firstError(result: { success: boolean; error?: { issues: { path: PropertyKey[]; message: string }[] } }, field: string) {
  if (result.success) return undefined;
  return result.error?.issues.find((i) => i.path[0] === field)?.message;
}

describe('signUpSchema', () => {
  it('accepts valid input and normalises the email (AC-6)', () => {
    const r = signUpSchema.parse({ ...valid, email: '  Nutzer@Example.COM ' });
    expect(r.email).toBe('nutzer@example.com');
  });

  it.each([
    ['', fieldMessages.emailRequired],
    ['   ', fieldMessages.emailRequired],
    ['kein-at-zeichen', fieldMessages.emailInvalid],
    ['a@b', fieldMessages.emailInvalid],
    [`${'a'.repeat(EMAIL_MAX - 11)}@example.com`, fieldMessages.emailTooLong],
  ])('rejects email %#  (AC-4)', (email, message) => {
    expect(firstError(signUpSchema.safeParse({ ...valid, email }), 'email')).toBe(message);
  });

  it('accepts an email of exactly 254 characters', () => {
    const email = `${'a'.repeat(EMAIL_MAX - 12)}@example.com`;
    expect(email).toHaveLength(EMAIL_MAX);
    expect(signUpSchema.safeParse({ ...valid, email }).success).toBe(true);
  });

  it.each([
    ['', fieldMessages.passwordRequired],
    ['1234567', fieldMessages.passwordTooShort],
    ['x'.repeat(PASSWORD_MAX + 1), fieldMessages.passwordTooLong],
  ])('rejects password case %#  (AC-3)', (password, message) => {
    expect(firstError(signUpSchema.safeParse({ ...valid, password }), 'password')).toBe(message);
  });

  it.each([8, PASSWORD_MAX])('accepts a password of %i characters (AC-3 boundaries)', (len) => {
    expect(signUpSchema.safeParse({ ...valid, password: 'p'.repeat(len) }).success).toBe(true);
  });

  it('does not trim the password', () => {
    expect(signUpSchema.parse({ ...valid, password: ' abcdefg ' }).password).toBe(' abcdefg ');
  });

  it.each([[''], ['t'.repeat(CAPTCHA_TOKEN_MAX + 1)], [undefined]])(
    'rejects a missing or oversized captcha token (AC-7) %#',
    (captchaToken) => {
      expect(firstError(signUpSchema.safeParse({ ...valid, captchaToken }), 'captchaToken')).toBe(
        fieldMessages.captchaMissing,
      );
    },
  );
});

describe('signInSchema', () => {
  it('requires email and password but not the registration length (AC-4)', () => {
    expect(signInSchema.safeParse({ ...valid, password: 'kurz' }).success).toBe(true);
    const r = signInSchema.safeParse({ ...valid, email: '', password: '' });
    expect(firstError(r, 'email')).toBe(fieldMessages.emailRequired);
    expect(firstError(r, 'password')).toBe(fieldMessages.passwordRequired);
  });

  it('rejects a password over 72 characters', () => {
    expect(
      firstError(signInSchema.safeParse({ ...valid, password: 'x'.repeat(73) }), 'password'),
    ).toBe(fieldMessages.passwordTooLong);
  });

  it('requires the captcha token (AC-7)', () => {
    expect(firstError(signInSchema.safeParse({ ...valid, captchaToken: '' }), 'captchaToken')).toBe(
      fieldMessages.captchaMissing,
    );
  });
});
