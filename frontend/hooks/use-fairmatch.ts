'use client'

import useSWR from 'swr'
import { useAuth } from '@/context/auth-context'
import { api, isLiveApi } from '@/lib/api'
import { fetchDashboardStats } from '@/lib/api/http-service'
import type { CounterfactualAttribute, ModelId } from '@/types'

const opts = { revalidateOnFocus: false }

export const useResult = (id: string) => {
  const { user } = useAuth()
  const userId = user?.id
  return useSWR(userId ? ['result', userId, id] : null, () => api.getResult(userId!, id), opts)
}

export const useSkillGaps = (id: string) => {
  const { user } = useAuth()
  const userId = user?.id
  return useSWR(userId ? ['skill-gaps', userId, id] : null, () => api.getSkillGaps(userId!, id), opts)
}

export const useHistory = () => {
  const { user } = useAuth()
  const userId = user?.id
  return useSWR(userId ? ['history', userId] : null, () => api.listHistory(userId!), opts)
}

export const useResults = () => {
  const { user } = useAuth()
  const userId = user?.id
  return useSWR(userId ? ['results', userId] : null, () => api.listResults(userId!), opts)
}

export const useDashboardStats = () => {
  const { user } = useAuth()
  const userId = user?.id
  return useSWR(
    userId && isLiveApi ? ['dashboard-stats', userId] : null,
    () => fetchDashboardStats(),
    opts,
  )
}

export const useFairnessAudit = (resultId: string, attribute: CounterfactualAttribute, model: ModelId) => {
  const { user } = useAuth()
  const userId = user?.id
  return useSWR(
    userId && resultId ? ['fairness', userId, resultId, attribute, model] : null,
    () => api.runFairnessAudit(userId!, { resultId, attribute, model }),
    { ...opts, keepPreviousData: true },
  )
}
