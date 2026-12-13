'use client'

import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import type { EditableProfile, User } from '@/types'

/**
 * Simulated, in-memory authentication for the frontend demo.
 * No credentials are stored or transmitted; state resets on page refresh.
 */

export const DEMO_USER: User = {
  id: 'usr_demo',
  name: 'Alex Morgan',
  email: 'alex.morgan@demo.fairmatch.ml',
  role: 'Data Scientist',
  initials: 'AM',
  joinedAt: '2026-07-04T00:00:00Z',
  headline: 'Applied ML for people-centric products',
  location: 'Brooklyn, NY',
  bio: 'Data scientist focused on ranking systems and responsible evaluation. Previously built matching models for a hiring marketplace.',
  website: 'https://alexmorgan.dev',
  linkedin: 'https://linkedin.com/in/alexmorgan',
  targetRole: 'Senior Data Scientist',
  skills: ['Python', 'PyTorch', 'SQL', 'Causal inference', 'A/B testing'],
  openToWork: true,
}

interface AuthContextValue {
  user: User | null
  isAuthenticated: boolean
  isDemoAccount: boolean
  signIn: (email: string) => Promise<User>
  signInDemo: () => Promise<User>
  signUp: (name: string, email: string) => Promise<User>
  signOut: () => void
  updateProfile: (patch: Partial<EditableProfile>) => void
  requestPasswordReset: (email: string) => Promise<void>
  resetPassword: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

function initialsOf(name: string) {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase())
      .join('') || 'FM'
  )
}

function nameFromEmail(email: string) {
  const local = email.split('@')[0] ?? 'member'
  return local
    .split(/[._-]+/)
    .filter(Boolean)
    .map((p) => p[0].toUpperCase() + p.slice(1))
    .join(' ')
}

const simulatedAccountIds = new Map<string, string>()

function accountIdFor(email: string) {
  const normalizedEmail = email.trim().toLowerCase()
  let id = simulatedAccountIds.get(normalizedEmail)
  if (!id) {
    id = `usr_${Date.now()}_${Math.random().toString(36).slice(2)}`
    simulatedAccountIds.set(normalizedEmail, id)
  }
  return id
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)

  const signIn = useCallback(async (email: string) => {
    await wait(700)
    const name = nameFromEmail(email)
    const next: User = {
      id: accountIdFor(email),
      name,
      email: email.trim(),
      role: 'Member',
      initials: initialsOf(name),
      joinedAt: new Date().toISOString(),
    }
    setUser(next)
    return next
  }, [])

  const signInDemo = useCallback(async () => {
    await wait(500)
    setUser(DEMO_USER)
    return DEMO_USER
  }, [])

  const signUp = useCallback(async (name: string, email: string) => {
    await wait(900)
    const next: User = {
      id: accountIdFor(email),
      name: name.trim(),
      email: email.trim(),
      role: 'Member',
      initials: initialsOf(name),
      joinedAt: new Date().toISOString(),
    }
    setUser(next)
    return next
  }, [])

  const signOut = useCallback(() => setUser(null), [])

  const updateProfile = useCallback<AuthContextValue['updateProfile']>((patch) => {
    setUser((u) => (u ? { ...u, ...patch, initials: patch.name ? initialsOf(patch.name) : u.initials } : u))
  }, [])

  const requestPasswordReset = useCallback(async () => {
    await wait(800)
  }, [])

  const resetPassword = useCallback(async () => {
    await wait(800)
  }, [])

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isDemoAccount: user?.id === DEMO_USER.id,
      signIn,
      signInDemo,
      signUp,
      signOut,
      updateProfile,
      requestPasswordReset,
      resetPassword,
    }),
    [user, signIn, signInDemo, signUp, signOut, updateProfile, requestPasswordReset, resetPassword],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
