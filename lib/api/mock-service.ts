import type { FairMatchService } from '@/lib/api/types'
import { sessionStore } from '@/lib/mock-data/session-store'
import { buildFairnessAudit, buildRecommendations, MODEL_METRICS } from '@/lib/mock-data/research'

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

export const mockService: FairMatchService = {
  async analyze(request) {
    await delay(400)
    return sessionStore.analyze(request)
  },
  async getResult(id) {
    await delay(250)
    return id === 'latest' ? sessionStore.latestResult() : sessionStore.getResult(id)
  },
  async getSkillGaps(id) {
    await delay(250)
    const result = id === 'latest' ? sessionStore.latestResult() : sessionStore.getResult(id)
    if (!result) return null
    return {
      resultId: result.id,
      identified: result.matchedSkills.map((s) => s.name),
      missing: result.missingSkills,
      recommendations: buildRecommendations(result.missingSkills),
    }
  },
  async runFairnessAudit({ resultId, attribute, model }) {
    await delay(500)
    const result = sessionStore.getResult(resultId) ?? sessionStore.latestResult()
    const baseline = result?.modelScores.find((m) => m.model === model)?.score ?? 78.4
    return buildFairnessAudit(baseline, attribute, model)
  },
  async getModelMetrics() {
    await delay(250)
    return MODEL_METRICS
  },
  async listHistory() {
    await delay(200)
    return sessionStore.listHistory()
  },
  async deleteHistoryEntry(id) {
    await delay(200)
    sessionStore.deleteHistory(id)
  },
  async listResults() {
    await delay(250)
    return sessionStore.allResults()
  },
}
