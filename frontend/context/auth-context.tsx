'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { buildApiUrl, getApiBaseUrl } from '@/lib/api/config'
import { ensureBackendReady } from '@/lib/api/http-service'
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
  token: string | null
  isAuthenticated: boolean
  isDemoAccount: boolean
  signIn: (email: string, password?: string) => Promise<User>
  signInDemo: (email?: string) => Promise<User>
  signUp: (name: string, email: string, password?: string) => Promise<User>
  signOut: () => void
  updateProfile: (patch: Partial<EditableProfile>) => void
  requestPasswordReset: (email: string) => Promise<void>
  resetPassword: () => Promise<void>
}

const TOKEN_STORAGE_KEY = 'fairmatchml_access_token'
const AUTH_TIMEOUT_MS = 110000

function readStoredToken(): string | null {
  if (typeof window === 'undefined') return null
  return (
    window.localStorage.getItem(TOKEN_STORAGE_KEY) ??
    window.sessionStorage.getItem(TOKEN_STORAGE_KEY)
  )
}

function writeStoredToken(value: string) {
  if (typeof window === 'undefined') return
  window.localStorage.setItem(TOKEN_STORAGE_KEY, value)
}

function clearStoredToken() {
  if (typeof window === 'undefined') return
  window.localStorage.removeItem(TOKEN_STORAGE_KEY)
  window.sessionStorage.removeItem(TOKEN_STORAGE_KEY)
}

function extractErrorMessage(body: unknown, fallback: string): string {
  if (!body || typeof body !== 'object') return fallback
  const detail = (body as { detail?: unknown }).detail
  if (typeof detail === 'string' && detail.trim()) return detail
  if (Array.isArray(detail)) {
    const messages = detail
      .map((item) => {
        if (typeof item === 'string') return item
        if (item && typeof item === 'object' && 'msg' in item && typeof item.msg === 'string') {
          return item.msg.replace(/^Value error,\s*/i, '')
        }
        return ''
      })
      .filter(Boolean)
    if (messages.length > 0) return messages.join('. ')
  }
  if (detail && typeof detail === 'object' && 'message' in detail && typeof detail.message === 'string') {
    return detail.message
  }
  return fallback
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
  const [token, setToken] = useState<string | null>(null)

  useEffect(() => {
    const onExpired = () => {
      clearStoredToken()
      setToken(null)
      setUser(null)
    }
    window.addEventListener('fairmatchml:session-expired', onExpired)

    const stored = readStoredToken()
    if (!stored) {
      return () => window.removeEventListener('fairmatchml:session-expired', onExpired)
    }

    let cancelled = false
    ;(async () => {
      try {
        await ensureBackendReady()
        const res = await fetch(buildApiUrl('/api/v1/auth/me'), {
          headers: { Authorization: `Bearer ${stored}` },
        })
        if (cancelled) return
        if (res.status === 401) {
          clearStoredToken()
          return
        }
        if (!res.ok) return
        const data = await res.json()
        if (cancelled) return
        setToken(stored)
        setUser({
          id: data.id,
          name: data.name,
          email: data.email,
          role: 'Member',
          initials: initialsOf(data.name ?? data.email ?? 'FM'),
          joinedAt: new Date().toISOString(),
        })
      } catch {
        // Keep stored token on transient network/cold-start errors
      }
    })()

    return () => {
      cancelled = true
      window.removeEventListener('fairmatchml:session-expired', onExpired)
    }
  }, [])

  const signIn = useCallback(async (email: string, password = '') => {
    let res: Response
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), AUTH_TIMEOUT_MS)
    try {
      res = await fetch(buildApiUrl('/api/v1/auth/login'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password }),
        signal: controller.signal,
      })
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        throw new Error('The backend server took too long to respond (Render cold start). Please try again.')
      }
      throw new Error(
        `Unable to reach the backend server at ${getApiBaseUrl()}. Please verify the backend is running and CORS is enabled.`,
      )
    } finally {
      clearTimeout(timer)
    }
    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      throw new Error(extractErrorMessage(err, 'Invalid email or password.'))
    }
    const data = await res.json().catch(() => {
      throw new Error('Received an invalid response from the server.')
    })
    setToken(data.access_token)
    writeStoredToken(data.access_token)
    const next: User = {
      id: data.user.id,
      name: data.user.name,
      email: data.user.email,
      role: 'Member',
      initials: initialsOf(data.user.name),
      joinedAt: new Date().toISOString(),
    }
    setUser(next)
    return next
  }, [])

  const signInDemo = useCallback(async (email?: string) => {
    const targetEmail = (email || DEMO_USER.email).trim()
    let res: Response
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), AUTH_TIMEOUT_MS)
    try {
      res = await fetch(buildApiUrl('/api/v1/auth/demo'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: targetEmail }),
        signal: controller.signal,
      })
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        throw new Error('The backend server took too long to respond (Render cold start). Please try again.')
      }
      throw new Error(
        `Unable to reach the backend server at ${getApiBaseUrl()}. Please verify the backend is running and CORS is enabled.`,
      )
    } finally {
      clearTimeout(timer)
    }
    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      throw new Error(extractErrorMessage(err, 'Unable to start demo session.'))
    }
    const data = await res.json().catch(() => {
      throw new Error('Received an invalid response from the server.')
    })
    setToken(data.access_token)
    writeStoredToken(data.access_token)
    const demoUser: User = {
      ...DEMO_USER,
      id: data.user.id,
      email: data.user.email,
    }
    setUser(demoUser)
    return demoUser
  }, [])

  const signUp = useCallback(async (name: string, email: string, password = '') => {
    let res: Response
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), AUTH_TIMEOUT_MS)
    try {
      res = await fetch(buildApiUrl('/api/v1/auth/signup'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim(), email: email.trim(), password }),
        signal: controller.signal,
      })
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        throw new Error('The backend server took too long to respond (Render cold start). Please try again.')
      }
      throw new Error(
        `Unable to reach the backend server at ${getApiBaseUrl()}. Please verify the backend is running and CORS is enabled.`,
      )
    } finally {
      clearTimeout(timer)
    }
    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      throw new Error(extractErrorMessage(err, 'Unable to create account.'))
    }
    const data = await res.json().catch(() => {
      throw new Error('Received an invalid response from the server.')
    })
    setToken(data.access_token)
    writeStoredToken(data.access_token)
    const next: User = {
      id: data.user.id,
      name: data.user.name,
      email: data.user.email,
      role: 'Member',
      initials: initialsOf(data.user.name),
      joinedAt: new Date().toISOString(),
    }
    setUser(next)
    return next
  }, [])

  const signOut = useCallback(() => {
    if (token) {
      fetch(buildApiUrl('/api/v1/auth/logout'), {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => {})
    }
    setToken(null)
    setUser(null)
    clearStoredToken()
  }, [token])

  const updateProfile = useCallback<AuthContextValue['updateProfile']>((patch) => {
    setUser((u) => (u ? { ...u, ...patch, initials: patch.name ? initialsOf(patch.name) : u.initials } : u))
  }, [])

  const requestPasswordReset = useCallback(async () => {
    throw new Error('Password recovery is not supported in this version.')
  }, [])

  const resetPassword = useCallback(async () => {
    throw new Error('Password recovery is not supported in this version.')
  }, [])

  const value = useMemo(
    () => ({
      user,
      token,
      isAuthenticated: Boolean(user),
      isDemoAccount: Boolean(user?.id?.startsWith('demo-')),
      signIn,
      signInDemo,
      signUp,
      signOut,
      updateProfile,
      requestPasswordReset,
      resetPassword,
    }),
    [user, token, signIn, signInDemo, signUp, signOut, updateProfile, requestPasswordReset, resetPassword],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
