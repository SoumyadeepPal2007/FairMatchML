'use client'

import Link from 'next/link'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowLeft, Loader2, MailCheck } from 'lucide-react'
import { Button, buttonVariants } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { AuthHeading, Field } from '@/components/forms/form-field'
import { useAuth } from '@/context/auth-context'
import { forgotPasswordSchema, type ForgotPasswordValues } from '@/lib/validation/schemas'
import { cn } from '@/lib/utils'

export default function ForgotPasswordPage() {
  const { requestPasswordReset } = useAuth()
  const [sentTo, setSentTo] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordValues>({ resolver: zodResolver(forgotPasswordSchema), defaultValues: { email: '' } })

  const onSubmit = async ({ email }: ForgotPasswordValues) => {
    await requestPasswordReset(email)
    setSentTo(email)
  }

  if (sentTo) {
    return (
      <div className="flex flex-col gap-6" role="status">
        <div className="flex size-12 items-center justify-center rounded-full bg-sage-soft">
          <MailCheck className="size-5 text-sage" aria-hidden="true" />
        </div>
        <AuthHeading
          eyebrow="Check your inbox"
          title="Reset link sent"
          description={`If an account exists for ${sentTo}, you'll receive a link to reset your password shortly.`}
        />
        <Link href="/reset-password" className={cn(buttonVariants(), 'h-11 w-full')}>
          Open reset link (demo)
        </Link>
        <Link href="/login" className={cn(buttonVariants({ variant: 'ghost' }), 'h-11 w-full gap-2')}>
          <ArrowLeft className="size-4" aria-hidden="true" /> Back to sign in
        </Link>
      </div>
    )
  }

  return (
    <>
      <AuthHeading eyebrow="Account recovery" title="Forgot your password?" description="Enter the email you signed up with and we'll send you a reset link." />
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-5">
        <Field id="email" label="Email" error={errors.email?.message}>
          <Input id="email" type="email" autoComplete="email" className="h-11" aria-invalid={!!errors.email} {...register('email')} />
        </Field>
        <Button type="submit" disabled={isSubmitting} className="h-11 w-full">
          {isSubmitting && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
          {isSubmitting ? 'Sending…' : 'Send reset link'}
        </Button>
      </form>
      <Link href="/login" className="mt-8 flex items-center justify-center gap-2 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" aria-hidden="true" /> Back to sign in
      </Link>
    </>
  )
}
