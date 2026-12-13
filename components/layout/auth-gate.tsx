'use client'

import { useEffect } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { Loader2 } from 'lucide-react'
import { useAuth } from '@/context/auth-context'

/** Client-side guard for the simulated session. Real auth will move to the server. */
export function AuthGate({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuth()
  const router = useRouter()
  const pathname = usePathname()

  useEffect(() => {
    if (!isAuthenticated) router.replace(`/login?next=${encodeURIComponent(pathname)}`)
  }, [isAuthenticated, pathname, router])

  if (!isAuthenticated) {
    return (
      <div className="flex min-h-svh items-center justify-center bg-background" role="status">
        <Loader2 className="size-5 animate-spin text-muted-foreground" aria-hidden="true" />
        <span className="sr-only">Redirecting to sign in</span>
      </div>
    )
  }
  return <>{children}</>
}
