import type { FairMatchService } from '@/lib/api/types'
import { mockService } from '@/lib/api/mock-service'
import { buildApiUrl } from '@/lib/api/config'
import type { FairnessAuditResult } from '@/types'

const REQUEST_TIMEOUT_MS = 45000

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function numberOr(value: unknown, fallback: number): number {
  const parsed = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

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
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)

  let response: Response
  try {
    response = await fetch(buildApiUrl(path), {
      ...init,
      signal: init?.signal ?? controller.signal,
      headers:
        init?.body instanceof FormData
          ? { ...authHeader, ...init.headers }
          : { 'Content-Type': 'application/json', ...authHeader, ...init?.headers },
    })
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new ApiError(
        'The backend server took too long to respond (it may be waking up from a cold start). Please try again.',
        504,
      )
    }
    throw new ApiError(
      'Unable to reach the backend server. Please check your connection and CORS configuration.',
      0,
    )
  } finally {
    clearTimeout(timer)
  }

  if (!response.ok) {
    let detail = `Request to ${path} failed (${response.status})`
    try {
      const body = await response.json()
      if (isRecord(body) && typeof body.detail === 'string' && body.detail.trim()) {
        detail = body.detail
      }
    } catch {
      // ignore non-JSON error body
    }
    throw new ApiError(detail, response.status)
  }
  return (await response.json()) as T
}

export const httpService: FairMatchService = {
  async analyze(_userId, payload, file) {
    let resumeText = ''
    if (file) {
      const form = new FormData()
      form.append('file', file)
      const parsed = await request<{ cleaned_text: string }>('/api/v1/resume/parse', {
        method: 'POST',
        body: form,
      })
      resumeText = parsed.cleaned_text
    }
    const jobText = payload.jobDescription
    return request('/api/v1/match', {
      method: 'POST',
      body: JSON.stringify({ resume_text: resumeText, job_text: jobText }),
    })
  },
  async getResult(_userId, id) {
    try {
      return await request(`/api/v1/explain/${encodeURIComponent(id)}`)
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
  async runFairnessAudit(userId, payload) {
    const attrMap: Record<string, string> = {
      name: 'name',
      gender: 'gender_cues',
      college: 'institution',
    }
    const modelMap: Record<string, string> = {
      tfidf: 'tfidf',
      sbert: 'sentence_bert',
      hybrid: 'hybrid',
    }
    const mappedAttr = attrMap[payload.attribute] ?? payload.attribute
    const mappedModel = modelMap[payload.model] ?? payload.model

    const response = await request<unknown>('/api/v1/fairness-audit', {
      method: 'POST',
      body: JSON.stringify({
        resume_text: 'Candidate resume',
        job_text: 'Job description',
        preferred_job_text: '',
        attributes: [mappedAttr],
        model_type: mappedModel,
      }),
    })
    if (!isRecord(response)) throw new ApiError('Invalid fairness audit response', 502)

    const statistics = isRecord(response.statistics) ? response.statistics : {}
    const variants = (Array.isArray(response.variants) ? response.variants : []).map((item, index) => {
      const variant = isRecord(item) ? item : {}
      return {
        id: `${payload.resultId}-${index}`,
        label: String(variant.variant_label ?? '').replace(/^[^:]+:/, '').trim(),
        attribute: payload.attribute,
        original: numberOr(variant.baseline_score, 0),
        modified: numberOr(variant.counterfactual_score, 0),
      }
    })
    const meanAbsoluteDifference = variants.length
      ? variants.reduce((total, variant) => total + Math.abs(variant.modified - variant.original), 0) / variants.length
      : 0

    const result: FairnessAuditResult = {
      attribute: payload.attribute,
      model: payload.model,
      baselineScore: numberOr(response.baseline_score, 0),
      variants,
      statistics: {
        variants: numberOr(statistics.sample_size, variants.length),
        meanDifference: numberOr(statistics.mean_difference, 0),
        meanAbsoluteDifference: Number(meanAbsoluteDifference.toFixed(4)),
        pValue: numberOr(statistics.p_value, 1),
        ciLow: numberOr(statistics.ci_95_low, 0),
        ciHigh: numberOr(statistics.ci_95_high, 0),
      },
      isDemo: false,
    }
    return result
  },
  async listHistory(_userId) {
    const res = await request<{ items: Array<Record<string, unknown>> }>('/api/v1/history?sort=newest')
    return (res.items ?? []).map((item) => ({
      id: String(item.analysis_id ?? ''),
      resultId: String(item.analysis_id ?? ''),
      jobTitle: String(item.predicted_label ?? 'Analysis'),
      company: 'FairMatchML',
      resumeFileName: 'Resume',
      score: numberOr(item.overall_score, 0),
      model: 'hybrid',
      date: item.created_at
        ? new Date(Number(item.created_at) * 1000).toISOString()
        : new Date().toISOString(),
    }))
  },
  async deleteHistoryEntry(_userId, id) {
    await request(`/api/v1/history/${encodeURIComponent(id)}`, { method: 'DELETE' })
  },
  async listResults(_userId) {
    const res = await request<{ items: Array<Record<string, unknown>> }>('/api/v1/history?sort=newest')
    return (res.items ?? []).map((item) => ({
      id: String(item.analysis_id ?? ''),
      jobTitle: String(item.predicted_label ?? 'Analysis'),
      company: 'FairMatchML',
      resumeFileName: 'Resume',
      overallScore: numberOr(item.overall_score, 0),
      model: 'hybrid',
      createdAt: item.created_at
        ? new Date(Number(item.created_at) * 1000).toISOString()
        : new Date().toISOString(),
      matchedSkills: Array.isArray(item.matched_skills)
        ? item.matched_skills.map((name) => ({ name: String(name), requirement: 'required' as const, confidence: 1 }))
        : [],
      missingSkills: Array.isArray(item.missing_skills)
        ? item.missing_skills.map((name) => ({ name: String(name), requirement: 'required' as const, importance: 1 }))
        : [],
      breakdown: [],
      evidence: [],
      summary: '',
    }))
  },
}

export async function fetchDashboardStats() {
  return request<{
    total_analyses: number
    average_match_score: number
    skills_identified: number
    open_skill_gaps: number
  }>('/api/v1/dashboard')
}

export async function fetchProfile() {
  return request<{
    user_id: string
    full_name: string
    email: string
    headline: string
    location: string
    about: string
    current_role: string
    target_role: string
    skills: string[]
    open_to_work: boolean
    website_url: string
    linkedin_url: string
  }>('/api/v1/profile')
}

export async function saveProfile(payload: {
  full_name: string
  email: string
  headline: string
  location: string
  about: string
  current_role: string
  target_role: string
  skills: string[]
  open_to_work: boolean
  website_url: string
  linkedin_url: string
}) {
  return request('/api/v1/profile', {
    method: 'PUT',
    body: JSON.stringify(payload),
  })
}

export async function fetchPreferences() {
  return request<{ user_id: string; theme: 'light' | 'dark' }>('/api/v1/preferences')
}

export async function savePreferences(theme: 'light' | 'dark') {
  return request<{ user_id: string; theme: 'light' | 'dark' }>('/api/v1/preferences', {
    method: 'PUT',
    body: JSON.stringify({ theme }),
  })
}
