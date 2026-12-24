'use client'

import { useEffect, useState } from 'react'
import { Loader2 } from 'lucide-react'
import { ensureBackendReady } from '@/lib/api/http-service'

export function BackendWakeupBanner() {
  const [waking, setWaking] = useState(false)

  useEffect(() => {
    const onWaking = (event: Event) => {
      const custom = event as CustomEvent<{ waking?: boolean }>
      setWaking(Boolean(custom.detail?.waking))
    }
    window.addEventListener('fairmatchml:backend-waking', onWaking)

    ensureBackendReady().catch(() => {
      // Ignore initial background wake-up failure; active requests handle errors
    })
    return () => {
      window.removeEventListener('fairmatchml:backend-waking', onWaking)
    }
  }, [])

  if (!waking) return null

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 right-4 z-50 flex max-w-sm items-center gap-3 rounded-xl border border-border bg-card/95 px-4 py-3 text-sm text-foreground shadow-lg backdrop-blur"
    >
      <Loader2 className="size-4 shrink-0 animate-spin text-brass" aria-hidden="true" />
      <div className="flex flex-col gap-1">
        <span className="font-medium">Starting the server... This may take up to a minute.</span>
        <div className="h-1 w-full overflow-hidden rounded-full bg-muted">
          <div className="h-full w-1/2 animate-pulse rounded-full bg-brass" />
        </div>
      </div>
    </div>
  )
}
