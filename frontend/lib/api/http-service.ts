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
  async analyze(_userId, payload, file) {
    let resumeText = (payload as { resumeText?: string }).resumeText ?? ''
    if (file) {
      const form = new FormData()
      form.append('file', file)
      const parsed = await request<{ cleaned_text: string }>('/api/v1/resume/parse', {
        method: 'POST',
        body: form,
      })
      resumeText = parsed.cleaned_text
    }
    const jobText = (payload as { jobDescription?: string; jobText?: string }).jobDescription
      ?? (payload as { jobText?: string }).jobText
      ?? ''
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
    const stored = payload.resultId ? await this.getResult(userId, payload.resultId) : null
    const resumeText = stored?.resumeText || 'Candidate resume'
    const jobText = stored?.jobText || 'Job description'
    const mappedAttr = attrMap[payload.attribute] ?? payload.attribute
    const mappedModel = modelMap[payload.model] ?? payload.model

    const res: any = await request('/api/v1/fairness-audit', {
      method: 'POST',
      body: JSON.stringify({
        resume_text: resumeText,
        job_text: jobText,
        preferred_job_text: '',
        attributes: [mappedAttr],
        model_type: mappedModel,
      }),
    })
    const s = res.statistics ?? {}
    const variants = (res.variants ?? []).map((v: any) => ({
      label: String(v.variant_label ?? '').replace(/^[^:]+:/, ''),
      original: Number(v.baseline_score ?? 0),
      modified: Number(v.counterfactual_score ?? 0),
    }))
    const meanAbs =
      variants.length > 0
        ? variants.reduce((acc: number, v: any) => acc + Math.abs(v.modified - v.original), 0) / variants.length
        : 0
    return {
      resultId: payload.resultId,
      attribute: payload.attribute,
      model: payload.model,
      baselineScore: Number(res.baseline_score ?? 0),
      variants,
      statistics: {
        variants: Number(s.sample_size ?? variants.length),
        meanDifference: Number(s.mean_difference ?? 0),
        meanAbsoluteDifference: Number(meanAbs.toFixed(4)),
        pValue: s.p_value != null ? Number(s.p_value) : 1,
        ciLow: s.ci_95_low != null ? Number(s.ci_95_low) : 0,
        ciHigh: s.ci_95_high != null ? Number(s.ci_95_high) : 0,
      },
    }
  },
  getModelMetrics() {
    return request('/api/v1/models/metrics')
  },
  // History endpoints are not yet defined by the backend; keep them session-local.
  listHistory: mockService.listHistory,
  deleteHistoryEntry: mockService.deleteHistoryEntry,
  listResults: mockService.listResults,
}
