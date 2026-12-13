import type { FairMatchService } from '@/lib/api/types'
import { mockService } from '@/lib/api/mock-service'

/**
 * Typed client for the future FastAPI backend (hosted on Render).
 * Enabled when NEXT_PUBLIC_API_MODE=live and NEXT_PUBLIC_API_BASE_URL is set.
 * No response shapes are assumed beyond the shared FairMatchML types.
 */
const BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, '') ?? ''

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message)
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const token =
    typeof window !== 'undefined'
      ? window.sessionStorage.getItem('fairmatchml_access_token')
      : null
  const authHeader: Record<string, string> = token
    ? { Authorization: `Bearer ${token}` }
    : {}
  const response = await fetch(`${BASE_URL}${path}`, {
    ...init,
    headers:
      init?.body instanceof FormData
        ? { ...authHeader, ...init.headers }
        : { 'Content-Type': 'application/json', ...authHeader, ...init?.headers },
  })
  if (!response.ok) throw new ApiError(`Request to ${path} failed`, response.status)
  return (await response.json()) as T
}

export const httpService: FairMatchService = {
  analyze(_userId, payload, file) {
    const body = new FormData()
    body.append('payload', JSON.stringify(payload))
    if (file) body.append('resume', file)
    return request('/api/v1/analyze', { method: 'POST', body })
  },
  async getResult(_userId, id) {
    try {
      return await request(`/api/v1/results/${encodeURIComponent(id)}`)
    } catch (e) {
      if (e instanceof ApiError && e.status === 404) return null
      throw e
    }
  },
  async getSkillGaps(_userId, id) {
    try {
      return await request(`/api/v1/skill-gaps/${encodeURIComponent(id)}`)
    } catch (e) {
      if (e instanceof ApiError && e.status === 404) return null
      throw e
    }
  },
  runFairnessAudit(_userId, payload) {
    return request('/api/v1/fairness-audit', { method: 'POST', body: JSON.stringify(payload) })
  },
  getModelMetrics() {
    return request('/api/v1/models/metrics')
  },
  // History endpoints are not yet defined by the backend; keep them session-local.
  listHistory: mockService.listHistory,
  deleteHistoryEntry: mockService.deleteHistoryEntry,
  listResults: mockService.listResults,
}
