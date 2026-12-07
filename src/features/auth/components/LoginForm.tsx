'use client'
// Login form (AC-4, AC-7, AC-9, AC-10, AC-11, EC-1, EC-2). After every submit the Turnstile
// widget is reset (tokens are single-use). On any server rejection the email stays and only
// the password field is cleared; browser validation errors keep everything and send nothing.
import * as React from 'react'
import Link from 'next/link'
import { zodResolver } from '@hookform/resolvers/zod'
import { Turnstile, type TurnstileInstance } from '@marsidev/react-turnstile'
import { Loader2 } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { signIn } from '../auth.actions'
import { messages, type AuthFormResult, type FieldName } from '../auth.rules'
import { signInSchema } from '../auth.schema'
import { PasswordInput } from './PasswordInput'

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? ''

export function LoginForm() {
  const turnstile = React.useRef<TurnstileInstance | null>(null)
  const [formError, setFormError] = React.useState<string | null>(null)
  const form = useForm({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: '', password: '', captchaToken: '' },
  })
  const pending = form.formState.isSubmitting

  async function onSubmit(values: { email: string; password: string; captchaToken: string }) {
    setFormError(null)
    let result: AuthFormResult | undefined
    try {
      result = await signIn(values)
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
    if (result.formError) setFormError(result.formError.message)
  }

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <h1 className="text-2xl font-semibold leading-none tracking-tight">Anmelden</h1>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form method="post" onSubmit={form.handleSubmit(onSubmit)} noValidate className="space-y-4">
            {formError && (
              <Alert variant="destructive" role="alert">
                <AlertDescription>{formError}</AlertDescription>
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
                    <PasswordInput autoComplete="current-password" disabled={pending} {...field} />
                  </FormControl>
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
                    options={{ action: 'login', language: 'de', theme: 'auto', size: 'flexible' }}
                    onSuccess={(token) => form.setValue('captchaToken', token, { shouldValidate: true })}
                    onExpire={() => form.setValue('captchaToken', '')}
                    onError={() => form.setValue('captchaToken', '')}
                  />
                  <FormMessage />
                </FormItem>
              )}
            />
            <Button type="submit" className="w-full" disabled={pending}>
              {pending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
              {pending ? 'Wird angemeldet …' : 'Anmelden'}
            </Button>
            <p className="text-center text-sm text-muted-foreground">
              Noch kein Konto?{' '}
              <Link href="/signup" className="text-primary underline-offset-4 hover:underline">
                Registrieren
              </Link>
            </p>
          </form>
        </Form>
      </CardContent>
    </Card>
  )
}
