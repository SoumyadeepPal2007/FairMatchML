'use client'

import useSWR from 'swr'
import { api } from '@/lib/api'
import type { CounterfactualAttribute, ModelId } from '@/types'

const opts = { revalidateOnFocus: false }

export const useResult = (id: string) => useSWR(['result', id], () => api.getResult(id), opts)
export const useSkillGaps = (id: string) => useSWR(['skill-gaps', id], () => api.getSkillGaps(id), opts)
export const useModelMetrics = () => useSWR('model-metrics', () => api.getModelMetrics(), opts)
export const useHistory = () => useSWR('history', () => api.listHistory(), opts)
export const useResults = () => useSWR('results', () => api.listResults(), opts)

export const useFairnessAudit = (resultId: string, attribute: CounterfactualAttribute, model: ModelId) =>
  useSWR(['fairness', resultId, attribute, model], () => api.runFairnessAudit({ resultId, attribute, model }), {
    ...opts,
    keepPreviousData: true,
  })
