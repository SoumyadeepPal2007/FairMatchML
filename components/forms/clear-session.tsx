'use client'

import { useEffect } from 'react'
import { useAuth } from '@/context/auth-context'

/** Clears the simulated session after leaving the guarded app, so the guard can't redirect mid-navigation. */
export function ClearSession() {
  const { signOut } = useAuth()
  useEffect(() => {
    signOut()
  }, [signOut])
  return null
}
