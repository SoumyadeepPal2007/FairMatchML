'use client'

import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { useState } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2, Sparkles } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { AuthHeading, Field, PasswordInput } from '@/components/forms/form-field'
import { useAuth } from '@/context/auth-context'
import { loginSchema, type LoginValues } from '@/lib/validation/schemas'

export function LoginForm() {
  const router = useRouter()
  const params = useSearchParams()
  const { signIn, signInDemo } = useAuth()
  const [demoLoading, setDemoLoading] = useState(false)
  const next = params.get('next') ?? '/app/dashboard'
  const safeNext = next.startsWith('/app') ? next : '/app/dashboard'

  const {
    register,
    control,
    setError,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '', remember: true },
  })

  const onSubmit = async (values: LoginValues) => {
    try {
      const user = await signIn(values.email, values.password)
      toast.success(`Welcome back, ${user.name.split(' ')[0]}`)
      router.push(safeNext)
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Invalid email or password.'
      setError('root', { message })
      toast.error(message)
    }
  }

  const onDemo = async () => {
    setDemoLoading(true)
    try {
      await signInDemo()
      toast.success('Signed in to the demo account')
      router.push(safeNext)
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to start demo session.'
      setError('root', { message })
      toast.error(message)
    } finally {
      setDemoLoading(false)
    }
  }

  return (
    <>
      <AuthHeading eyebrow="Sign in" title="Welcome back" description="Sign in to review your matches, skill gaps and fairness audits." />
      {params.get('demo') && (
        <div className="mb-6 rounded-lg border border-brass/30 bg-brass-soft p-4 text-sm text-foreground">
          Explore every screen with sample data — no account needed.
        </div>
      )}
      <Button type="button" variant="outline" onClick={onDemo} disabled={demoLoading || isSubmitting} className="h-11 w-full gap-2">
        {demoLoading ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <Sparkles className="size-4 text-brass" aria-hidden="true" />}
        Continue with demo account
      </Button>
      <div className="my-6 flex items-center gap-3">
        <span className="h-px flex-1 bg-border" />
        <span className="annotation">or with email</span>
        <span className="h-px flex-1 bg-border" />
      </div>
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-5">
        {errors.root?.message && (
          <p role="alert" className="text-sm text-destructive">
            {errors.root.message}
          </p>
        )}
        <Field id="email" label="Email" error={errors.email?.message}>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            aria-invalid={!!errors.email}
            aria-describedby={errors.email ? 'email-error' : undefined}
            className="h-11"
            {...register('email')}
          />
        </Field>
        <Field
          id="password"
          label="Password"
          error={errors.password?.message}
          labelAction={
            <Link href="/forgot-password" className="text-xs font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
              Forgot password?
            </Link>
          }
        >
          <PasswordInput
            id="password"
            autoComplete="current-password"
            aria-invalid={!!errors.password}
            aria-describedby={errors.password ? 'password-error' : undefined}
            {...register('password')}
          />
        </Field>
        <Controller
          control={control}
          name="remember"
          render={({ field }) => (
            <div className="flex items-center gap-2.5">
              <Checkbox id="remember" checked={field.value} onCheckedChange={(v) => field.onChange(Boolean(v))} />
              <Label htmlFor="remember" className="font-normal text-muted-foreground">
                Remember me
              </Label>
            </div>
          )}
        />
        <Button type="submit" disabled={isSubmitting || demoLoading} className="h-11 w-full">
          {isSubmitting && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
          {isSubmitting ? 'Signing in…' : 'Sign In'}
        </Button>
      </form>
      <p className="mt-8 text-center text-sm text-muted-foreground">
        {"Don't have an account? "}
        <Link href="/signup" className="font-medium text-foreground underline-offset-4 hover:underline">
          Create one
        </Link>
      </p>
    </>
  )
}
