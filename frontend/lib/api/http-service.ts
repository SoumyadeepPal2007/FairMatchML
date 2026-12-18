import type { FairMatchService } from '@/lib/api/types'
import { mockService } from '@/lib/api/mock-service'
import type { FairnessAuditResult } from '@/types'

/**
 * Typed client for the future FastAPI backend (hosted on Render).
 * Enabled when NEXT_PUBLIC_API_MODE=live and NEXT_PUBLIC_API_BASE_URL is set.
 * No response shapes are assumed beyond the shared FairMatchML types.
 */
const BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, '') ?? ''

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
  // History endpoints are not yet defined by the backend; keep them session-local.
  listHistory: mockService.listHistory,
  deleteHistoryEntry: mockService.deleteHistoryEntry,
  listResults: mockService.listResults,
}
