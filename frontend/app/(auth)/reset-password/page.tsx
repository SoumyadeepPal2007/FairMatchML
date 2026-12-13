'use client'

import Link from 'next/link'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { CheckCircle2, Loader2 } from 'lucide-react'
import { Button, buttonVariants } from '@/components/ui/button'
import { AuthHeading, Field, PasswordInput } from '@/components/forms/form-field'
import { useAuth } from '@/context/auth-context'
import { resetPasswordSchema, type ResetPasswordValues } from '@/lib/validation/schemas'
import { cn } from '@/lib/utils'

export default function ResetPasswordPage() {
  const { resetPassword } = useAuth()
  const [done, setDone] = useState(false)
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { password: '', confirmPassword: '' },
  })

  const onSubmit = async () => {
    await resetPassword()
    setDone(true)
  }

  if (done) {
    return (
      <div className="flex flex-col gap-6" role="status">
        <div className="flex size-12 items-center justify-center rounded-full bg-sage-soft">
          <CheckCircle2 className="size-5 text-sage" aria-hidden="true" />
        </div>
        <AuthHeading eyebrow="All set" title="Password updated" description="Your password has been changed. Sign in with your new credentials." />
        <Link href="/login" className={cn(buttonVariants(), 'h-11 w-full')}>
          Continue to sign in
        </Link>
      </div>
    )
  }

  return (
    <>
      <AuthHeading eyebrow="Account recovery" title="Set a new password" description="Use at least 8 characters with an uppercase letter and a number." />
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-5">
        <Field id="password" label="New password" error={errors.password?.message}>
          <PasswordInput id="password" autoComplete="new-password" aria-invalid={!!errors.password} {...register('password')} />
        </Field>
        <Field id="confirmPassword" label="Confirm new password" error={errors.confirmPassword?.message}>
          <PasswordInput id="confirmPassword" autoComplete="new-password" aria-invalid={!!errors.confirmPassword} {...register('confirmPassword')} />
        </Field>
        <Button type="submit" disabled={isSubmitting} className="h-11 w-full">
          {isSubmitting && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
          {isSubmitting ? 'Updating…' : 'Update password'}
        </Button>
      </form>
    </>
  )
}
