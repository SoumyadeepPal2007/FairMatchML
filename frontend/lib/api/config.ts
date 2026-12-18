/**
 * Centralized API configuration for FairMatchML.
 * Production builds require NEXT_PUBLIC_API_BASE_URL (or NEXT_PUBLIC_API_URL)
 * and never fall back to localhost.
 */

const LOCAL_DEV_API_URL = 'http://localhost:8000'
const PRODUCTION_API_URL = 'https://fairmatchml.onrender.com'

export function getApiBaseUrl(): string {
  const configured = (
    process.env.NEXT_PUBLIC_API_BASE_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    ''
  )
    .trim()
    .replace(/\/+$/, '')

  if (configured) {
    return configured
  }

  if (process.env.NODE_ENV === 'production') {
    return PRODUCTION_API_URL
  }

  return LOCAL_DEV_API_URL
}

export function buildApiUrl(path: string): string {
  const base = getApiBaseUrl()
  const normalizedPath = path.startsWith('/') ? path : `/${path}`
  return `${base}${normalizedPath}`
}
