import Link from 'next/link'
import type { Metadata } from 'next'
import { ArrowLeft, LogOut } from 'lucide-react'
import { buttonVariants } from '@/components/ui/button'
import { AuthHeading } from '@/components/forms/form-field'
import { ClearSession } from '@/components/forms/clear-session'
import { cn } from '@/lib/utils'

export const metadata: Metadata = { title: 'Signed out' }

export default function SignedOutPage() {
  return (
    <div className="flex flex-col gap-6" role="status">
      <ClearSession />
      <div className="flex size-12 items-center justify-center rounded-full bg-muted">
        <LogOut className="size-5 text-foreground" aria-hidden="true" />
      </div>
      <AuthHeading
        eyebrow="Session ended"
        title="You've been signed out"
        description="Your demo session was cleared from this browser tab. Nothing was stored, so you can sign back in at any time."
      />
      <Link href="/login" className={cn(buttonVariants(), 'h-11 w-full')}>
        Sign in again
      </Link>
      <Link href="/" className={cn(buttonVariants({ variant: 'ghost' }), 'h-11 w-full gap-2')}>
        <ArrowLeft className="size-4" aria-hidden="true" /> Back to homepage
      </Link>
    </div>
  )
}
