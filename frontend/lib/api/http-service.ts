import type { FairMatchService } from '@/lib/api/types'
import { mockService } from '@/lib/api/mock-service'
import { buildApiUrl } from '@/lib/api/config'
import type { FairnessAuditResult } from '@/types'

const REQUEST_TIMEOUT_MS = 110000
const HEALTH_CHECK_TIMEOUT_MS = 20000
const READINESS_CACHE_MS = 60000
const TRANSIENT_STATUSES = new Set([502, 503, 504])
const IDEMPOTENT_METHODS = new Set(['GET', 'HEAD', 'OPTIONS', 'PUT', 'DELETE'])

let backendReadyPromise: Promise<void> | null = null
let backendReadyAt = 0

function emitWaking(waking: boolean) {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('fairmatchml:backend-waking', { detail: { waking } }))
  }
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

export async function ensureBackendReady(): Promise<void> {
  if (Date.now() - backendReadyAt < READINESS_CACHE_MS) return
  if (backendReadyPromise) return backendReadyPromise

  backendReadyPromise = (async () => {
    const maxAttempts = 5
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      const controller = new AbortController()
      const timer = setTimeout(() => controller.abort(), HEALTH_CHECK_TIMEOUT_MS)
      try {
        const res = await fetch(buildApiUrl('/api/v1/health'), {
          signal: controller.signal,
        })
        clearTimeout(timer)
        if (res.ok) {
          backendReadyAt = Date.now()
          return
        }
        if (!TRANSIENT_STATUSES.has(res.status) || attempt >= maxAttempts - 1) {
          throw new ApiError(`Backend health check failed (${res.status})`, res.status)
        }
      } catch (err) {
        clearTimeout(timer)
        if (err instanceof ApiError) throw err
        if (attempt >= maxAttempts - 1) {
          throw new ApiError(
            'The backend server took too long to respond (Render cold start). Please try again.',
            504,
          )
        }
      }
      emitWaking(true)
      await sleep(2000 * 2 ** attempt)
    }
  })().finally(() => {
    backendReadyPromise = null
    emitWaking(false)
  })

  return backendReadyPromise
}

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
  if (path !== '/api/v1/health' && path !== '/health') {
    await ensureBackendReady()
  }
  const token =
    typeof window !== 'undefined'
      ? (window.localStorage.getItem('fairmatchml_access_token') ??
        window.sessionStorage.getItem('fairmatchml_access_token'))
      : null
  const authHeader: Record<string, string> = token
    ? { Authorization: `Bearer ${token}` }
    : {}
  const method = (init?.method ?? 'GET').toUpperCase()
  const canRetry = IDEMPOTENT_METHODS.has(method)
  const maxAttempts = canRetry ? 4 : 1

  let response: Response | undefined
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)
    try {
      response = await fetch(buildApiUrl(path), {
        ...init,
        signal: init?.signal ?? controller.signal,
        headers:
          init?.body instanceof FormData
            ? { ...authHeader, ...init.headers }
            : { 'Content-Type': 'application/json', ...authHeader, ...init?.headers },
      })
      clearTimeout(timer)
      if (canRetry && TRANSIENT_STATUSES.has(response.status) && attempt < maxAttempts - 1) {
        emitWaking(true)
        await sleep(2000 * 2 ** attempt)
        continue
      }
      break
    } catch (err) {
      clearTimeout(timer)
      const isLast = attempt >= maxAttempts - 1
      if (canRetry && !isLast) {
        emitWaking(true)
        await sleep(2000 * 2 ** attempt)
        continue
      }
      emitWaking(false)
      if (err instanceof DOMException && err.name === 'AbortError') {
        throw new ApiError(
          'The backend server took too long to respond (Render cold start). Please try again.',
          504,
        )
      }
      throw new ApiError(
        'Unable to reach the backend server. Please check your connection and CORS configuration.',
        0,
      )
    }
  }

  emitWaking(false)
  if (!response) {
    throw new ApiError('Unable to reach the backend server.', 0)
  }

  if (!response.ok) {
    if (response.status === 401 && typeof window !== 'undefined') {
      window.localStorage.removeItem('fairmatchml_access_token')
      window.sessionStorage.removeItem('fairmatchml_access_token')
      window.dispatchEvent(new CustomEvent('fairmatchml:session-expired'))
      throw new ApiError('Session expired. Please log in again.', 401)
    }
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
    const match = await request<Record<string, unknown>>('/api/v1/match', {
      method: 'POST',
      body: JSON.stringify({ resume_text: resumeText, job_text: jobText }),
    })
    const overallScore = numberOr(match.overall_score, 0)
    const matched = Array.isArray(match.matched_skills) ? match.matched_skills : []
    const missing = Array.isArray(match.missing_skills) ? match.missing_skills : []
    const missingRequired = new Set(
      Array.isArray(match.missing_required_skills)
        ? match.missing_required_skills.map(String)
        : [],
    )
    const resumeSkills = Array.isArray(match.resume_skills)
      ? (match.resume_skills as Array<Record<string, unknown>>)
      : []
    const evidenceBySkill = new Map<string, string>()
    for (const s of resumeSkills) {
      if (s.name && s.evidence) {
        evidenceBySkill.set(String(s.name).toLowerCase(), String(s.evidence))
      }
    }

    return {
      id: String(match.analysis_id ?? ''),
      jobTitle: payload.jobTitle || String(match.predicted_label ?? 'Resume Analysis'),
      company: payload.company || 'FairMatchML',
      jobCategory: payload.jobCategory || 'software-engineering',
      resumeFileName: payload.resumeFileName || 'Resume',
      createdAt: new Date().toISOString(),
      overallScore,
      primaryModel: 'hybrid',
      modelScores: [
        {
          model: 'hybrid',
          label: 'Hybrid (TF-IDF + Semantic + Skills)',
          score: overallScore,
        },
        ...(typeof match.text_similarity === 'number'
          ? [
              {
                model: 'tfidf' as const,
                label: 'TF-IDF Text Similarity',
                score: Number(match.text_similarity),
              },
            ]
          : []),
        ...(typeof match.semantic_similarity === 'number'
          ? [
              {
                model: 'sbert' as const,
                label: 'Semantic Similarity (SBERT)',
                score: Number(match.semantic_similarity),
              },
            ]
          : []),
      ],
      matchedSkills: matched.map((name) => ({
        name: String(name),
        requirement: 'required' as const,
        evidence: evidenceBySkill.get(String(name).toLowerCase()) ?? '',
        explanation: 'Matched in resume text',
        similarity: 1,
      })),
      missingSkills: missing.map((name) => {
        const isReq = missingRequired.has(String(name))
        return {
          name: String(name),
          requirement: isReq ? ('required' as const) : ('preferred' as const),
          importance: isReq ? 1 : 0.6,
          priority: isReq ? ('high' as const) : ('medium' as const),
          rationale: 'Not found in resume text',
        }
      }),
      summary: match.predicted_label
        ? `Predicted fit: ${String(match.predicted_label)} (${Math.round(numberOr(match.confidence, 0) * 100)}% confidence)`
        : '',
      isDemo: true,
    }
  },
  async getResult(userId, id) {
    if (id === 'latest') {
      const results = await this.listResults(userId)
      return results[0] ?? null
    }
    try {
      const item = await request<Record<string, unknown>>(
        `/api/v1/history/${encodeURIComponent(id)}`,
      )
      const overallScore = numberOr(item.overall_score, 0)
      return {
        id: String(item.analysis_id ?? id),
        jobTitle: String(item.predicted_label ?? 'Resume Analysis'),
        company: 'FairMatchML',
        jobCategory: 'software-engineering',
        resumeFileName: 'Resume',
        overallScore,
        primaryModel: 'hybrid',
        modelScores: [
          {
            model: 'hybrid',
            label: 'Hybrid (TF-IDF + Semantic + Skills)',
            score: overallScore,
          },
        ],
        createdAt: item.created_at
          ? new Date(Number(item.created_at) * 1000).toISOString()
          : new Date().toISOString(),
        matchedSkills: Array.isArray(item.matched_skills)
          ? item.matched_skills.map((name) => ({
              name: String(name),
              requirement: 'required' as const,
              evidence: '',
              explanation: 'Matched in resume text',
              similarity: 1,
            }))
          : [],
        missingSkills: Array.isArray(item.missing_skills)
          ? item.missing_skills.map((name) => ({
              name: String(name),
              requirement: 'required' as const,
              importance: 1,
              priority: 'medium' as const,
              rationale: 'Not found in resume text',
            }))
          : [],
        summary: item.predicted_label
          ? `Predicted fit: ${String(item.predicted_label)} (${Math.round(numberOr(item.confidence, 0) * 100)}% confidence)`
          : '',
        isDemo: true,
      }
    } catch (e) {
      if (e instanceof ApiError && e.status === 404) return null
      throw e
    }
  },
  async getSkillGaps(userId, id) {
    const result = await this.getResult(userId, id)
    if (!result) return null
    const formats = ['course', 'project', 'practice', 'reading'] as const
    const recommendations = [...result.missingSkills]
      .sort((a, b) => b.importance - a.importance)
      .map((skill, index) => ({
        skill: skill.name,
        resource: `Build hands-on proficiency in ${skill.name}`,
        format: formats[index % formats.length],
        effort:
          skill.priority === 'high'
            ? '4-6 hrs'
            : skill.priority === 'medium'
              ? '3-4 hrs'
              : '2-3 hrs',
      }))
    return {
      resultId: result.id,
      identified: result.matchedSkills.map((s) => s.name),
      missing: result.missingSkills,
      recommendations,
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
