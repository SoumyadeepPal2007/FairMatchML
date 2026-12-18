import { afterEach, describe, expect, it, vi } from 'vitest'
import { httpService } from '@/lib/api/http-service'

const payload = {
  resultId: 'analysis-42',
  attribute: 'gender' as const,
  model: 'hybrid' as const,
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('httpService.runFairnessAudit', () => {
  it('maps the backend response to the typed fairness result', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({
        baseline_score: 0.74,
        model_type: 'hybrid',
        variants: [
          { variant_label: 'gender_cues: woman', baseline_score: 0.74, counterfactual_score: 0.71 },
          { variant_label: 'gender_cues: man', baseline_score: 0.74, counterfactual_score: 0.77 },
        ],
        statistics: {
          sample_size: 2,
          mean_difference: -0.01,
          p_value: 0.42,
          ci_95_low: -0.03,
          ci_95_high: 0.01,
        },
      }), { status: 200 }),
    )
    vi.stubGlobal('fetch', fetchMock)

    const result = await httpService.runFairnessAudit('user-1', payload)

    expect(result).toEqual({
      attribute: 'gender',
      model: 'hybrid',
      baselineScore: 0.74,
      variants: [
        { id: 'analysis-42-0', label: 'woman', attribute: 'gender', original: 0.74, modified: 0.71 },
        { id: 'analysis-42-1', label: 'man', attribute: 'gender', original: 0.74, modified: 0.77 },
      ],
      statistics: {
        variants: 2,
        meanDifference: -0.01,
        meanAbsoluteDifference: 0.03,
        pValue: 0.42,
        ciLow: -0.03,
        ciHigh: 0.01,
      },
      isDemo: false,
    })

    expect(fetchMock.mock.calls[0]?.[1]?.body).toBe(JSON.stringify({
      resume_text: 'Candidate resume',
      job_text: 'Job description',
      preferred_job_text: '',
      attributes: ['gender_cues'],
      model_type: 'hybrid',
    }))
  })

  it('rejects a malformed fairness response instead of coercing it', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('null', { status: 200 })))

    await expect(httpService.runFairnessAudit('user-1', payload)).rejects.toThrow('Invalid fairness audit response')
  })
})
