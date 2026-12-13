'use client'

import Link from 'next/link'
import { useState } from 'react'
import { Loader2, MailCheck } from 'lucide-react'
import { toast } from 'sonner'
import { Button, buttonVariants } from '@/components/ui/button'
import { AuthHeading } from '@/components/forms/form-field'
import { useAuth } from '@/context/auth-context'
import { cn } from '@/lib/utils'

export default function VerifyEmailPage() {
  const { user } = useAuth()
  const [resending, setResending] = useState(false)
  const email = user?.email ?? 'your inbox'

  const resend = async () => {
    setResending(true)
    await new Promise((r) => setTimeout(r, 800))
    setResending(false)
    toast.success('Verification email resent (demo)')
  }

  return (
    <div className="flex flex-col gap-6" role="status">
      <div className="flex size-12 items-center justify-center rounded-full bg-sage-soft">
        <MailCheck className="size-5 text-sage" aria-hidden="true" />
      </div>
      <AuthHeading
        eyebrow="Verify your email"
        title="One last step"
        description={`We sent a confirmation link to ${email}. In this demo, no email is actually sent; continue straight to your workspace.`}
      />
      <Link href={user ? '/app/dashboard' : '/login'} className={cn(buttonVariants(), 'h-11 w-full')}>
        {user ? 'Continue to dashboard' : 'Go to sign in'}
      </Link>
      <Button type="button" variant="ghost" className="h-11 w-full" onClick={resend} disabled={resending}>
        {resending && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
        {resending ? 'Resending…' : 'Resend verification email'}
      </Button>
    </div>
  )
}
