'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { AuthHeading, Field, PasswordInput } from '@/components/forms/form-field'
import { useAuth } from '@/context/auth-context'
import { passwordStrength, signupSchema, type SignupValues } from '@/lib/validation/schemas'
import { cn } from '@/lib/utils'

export default function SignupPage() {
  const router = useRouter()
  const { signUp } = useAuth()
  const {
    register,
    control,
    watch,
    setError,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignupValues>({
    resolver: zodResolver(signupSchema),
    defaultValues: { name: '', email: '', password: '', confirmPassword: '', terms: false },
  })
  const password = watch('password')
  const strength = passwordStrength(password)

  const onSubmit = async (values: SignupValues) => {
    try {
      await signUp(values.name, values.email, values.password)
      toast.success('Account created')
      router.push('/app/dashboard')
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to create account.'
      setError('root', { message })
      toast.error(message)
    }
  }

  return (
    <>
      <AuthHeading eyebrow="Create account" title="Start matching fairly" description="Analyze resumes with explainable scores and built-in bias auditing." />
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-5">
        <Field id="name" label="Full name" error={errors.name?.message}>
          <Input id="name" autoComplete="name" className="h-11" aria-invalid={!!errors.name} {...register('name')} />
        </Field>
        <Field id="email" label="Email" error={errors.email?.message}>
          <Input id="email" type="email" autoComplete="email" className="h-11" aria-invalid={!!errors.email} {...register('email')} />
        </Field>
        <Field id="password" label="Password" error={errors.password?.message}>
          <PasswordInput id="password" autoComplete="new-password" aria-invalid={!!errors.password} aria-describedby="password-strength" {...register('password')} />
          <div id="password-strength" className="flex items-center gap-3" aria-live="polite">
            <div className="flex flex-1 gap-1" aria-hidden="true">
              {[1, 2, 3, 4].map((i) => (
                <span
                  key={i}
                  className={cn(
                    'h-1 flex-1 rounded-full bg-muted transition-colors',
                    password && i <= strength.level && (strength.level >= 3 ? 'bg-sage' : 'bg-brass'),
                  )}
                />
              ))}
            </div>
            <span className="w-16 text-right text-xs text-muted-foreground">{password ? strength.label : ''}</span>
          </div>
        </Field>
        <Field id="confirmPassword" label="Confirm password" error={errors.confirmPassword?.message}>
          <PasswordInput id="confirmPassword" autoComplete="new-password" aria-invalid={!!errors.confirmPassword} {...register('confirmPassword')} />
        </Field>
        <Controller
          control={control}
          name="terms"
          render={({ field }) => (
            <div className="flex flex-col gap-1.5">
              <div className="flex items-start gap-2.5">
                <Checkbox id="terms" checked={field.value} onCheckedChange={(v) => field.onChange(Boolean(v))} aria-invalid={!!errors.terms} className="mt-0.5" />
                <Label htmlFor="terms" className="leading-relaxed font-normal text-muted-foreground">
                  <span>
                    I agree to the{' '}
                    <Link href="/privacy" className="font-medium text-foreground underline underline-offset-4">
                      privacy policy
                    </Link>{' '}
                    and understand scores are not hiring predictions.
                  </span>
                </Label>
              </div>
              {errors.terms && (
                <p role="alert" className="text-xs text-destructive">
                  {errors.terms.message}
                </p>
              )}
            </div>
          )}
        />
        {errors.root?.message && (
          <p role="alert" className="text-sm text-destructive">
            {errors.root.message}
          </p>
        )}
        <Button type="submit" disabled={isSubmitting} className="h-11 w-full">
          {isSubmitting && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
          {isSubmitting ? 'Creating account…' : 'Create Account'}
        </Button>
      </form>
      <p className="mt-8 text-center text-sm text-muted-foreground">
        Already have an account?{' '}
        <Link href="/login" className="font-medium text-foreground underline-offset-4 hover:underline">
          Sign in
        </Link>
      </p>
    </>
  )
}
