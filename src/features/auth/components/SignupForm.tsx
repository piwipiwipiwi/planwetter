'use client'
// Signup form (AC-1, AC-3, AC-5, AC-6, AC-7, AC-8, AC-23, EC-1, EC-2). Same submit contract as
// the login form: the widget is reset after every submit, a server rejection keeps the email
// and clears only the password, client validation errors send nothing.
import * as React from 'react'
import Link from 'next/link'
import { zodResolver } from '@hookform/resolvers/zod'
import { Turnstile, type TurnstileInstance } from '@marsidev/react-turnstile'
import { Loader2 } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { signUp } from '../auth.actions'
import { messages, type AuthFormResult, type FieldName, type FormErrorCode } from '../auth.rules'
import { PASSWORD_MIN, signUpSchema } from '../auth.schema'
import { PasswordInput } from './PasswordInput'

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? ''
const linkClass = 'text-primary underline-offset-4 hover:underline'

export function SignupForm() {
  const turnstile = React.useRef<TurnstileInstance | null>(null)
  const [formError, setFormError] = React.useState<{ code: FormErrorCode; message: string } | null>(null)
  const form = useForm({
    resolver: zodResolver(signUpSchema),
    defaultValues: { email: '', password: '', captchaToken: '' },
  })
  const pending = form.formState.isSubmitting

  async function onSubmit(values: { email: string; password: string; captchaToken: string }) {
    setFormError(null)
    let result: AuthFormResult | undefined
    try {
      result = await signUp(values)
    } catch {
      result = { ok: false, formError: { code: 'unavailable', message: messages.unavailable } }
    } finally {
      turnstile.current?.reset()
      form.setValue('captchaToken', '')
    }
    if (!result) return // redirected
    form.setValue('password', '')
    for (const [field, message] of Object.entries(result.fieldErrors ?? {})) {
      form.setError(field as FieldName, { message })
    }
    if (result.formError) setFormError(result.formError)
  }

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <h1 className="text-2xl font-semibold leading-none tracking-tight">Registrieren</h1>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form method="post" onSubmit={form.handleSubmit(onSubmit)} noValidate className="space-y-4">
            {formError && (
              <Alert variant="destructive" role="alert">
                <AlertDescription>
                  {formError.message}
                  {formError.code === 'user_exists' && (
                    <>
                      {' '}
                      <Link href="/login" className="font-medium underline underline-offset-4">
                        Zur Anmeldung
                      </Link>
                    </>
                  )}
                </AlertDescription>
              </Alert>
            )}
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>E-Mail-Adresse</FormLabel>
                  <FormControl>
                    <Input type="email" autoComplete="email" disabled={pending} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="password"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Passwort</FormLabel>
                  <FormControl>
                    <PasswordInput autoComplete="new-password" disabled={pending} {...field} />
                  </FormControl>
                  <FormDescription>Mindestens {PASSWORD_MIN} Zeichen.</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="captchaToken"
              render={() => (
                <FormItem>
                  <Turnstile
                    ref={turnstile}
                    siteKey={SITE_KEY}
                    options={{ action: 'signup', language: 'de', theme: 'auto', size: 'flexible' }}
                    onSuccess={(token) => form.setValue('captchaToken', token, { shouldValidate: true })}
                    onExpire={() => form.setValue('captchaToken', '')}
                    onError={() => form.setValue('captchaToken', '')}
                  />
                  <FormMessage />
                </FormItem>
              )}
            />
            <p className="text-sm text-muted-foreground">
              Mit der Registrierung wird ein Konto mit deiner E-Mail-Adresse angelegt. Mehr dazu in den{' '}
              <Link href="/privacy" className={linkClass}>
                Datenschutzhinweisen
              </Link>
              .
            </p>
            <Button type="submit" className="w-full" disabled={pending}>
              {pending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
              {pending ? 'Konto wird angelegt …' : 'Konto anlegen'}
            </Button>
            <p className="text-center text-sm text-muted-foreground">
              Schon registriert?{' '}
              <Link href="/login" className={linkClass}>
                Anmelden
              </Link>
            </p>
          </form>
        </Form>
      </CardContent>
    </Card>
  )
}
