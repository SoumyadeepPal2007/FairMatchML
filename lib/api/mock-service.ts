import type { FairMatchService } from '@/lib/api/types'
import { sessionStore } from '@/lib/mock-data/session-store'
import { buildFairnessAudit, buildRecommendations, MODEL_METRICS } from '@/lib/mock-data/research'

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

export const mockService: FairMatchService = {
  async analyze(userId, request) {
    await delay(400)
    return sessionStore.analyze(userId, request)
  },
  async getResult(userId, id) {
    await delay(250)
    return id === 'latest' ? sessionStore.latestResult(userId) : sessionStore.getResult(userId, id)
  },
  async getSkillGaps(userId, id) {
    await delay(250)
    const result = id === 'latest' ? sessionStore.latestResult(userId) : sessionStore.getResult(userId, id)
    if (!result) return null
    return {
      resultId: result.id,
      identified: result.matchedSkills.map((skill) => skill.name),
      missing: result.missingSkills,
      recommendations: buildRecommendations(result.missingSkills),
    }
  },
  async runFairnessAudit(userId, { resultId, attribute, model }) {
    await delay(500)
    const result = sessionStore.getResult(userId, resultId) ?? sessionStore.latestResult(userId)
    const baseline = result?.modelScores.find((score) => score.model === model)?.score ?? 78.4
    return buildFairnessAudit(baseline, attribute, model)
  },
  async getModelMetrics() {
    await delay(250)
    return MODEL_METRICS
  },
  async listHistory(userId) {
    await delay(200)
    return sessionStore.listHistory(userId)
  },
  async deleteHistoryEntry(userId, id) {
    await delay(200)
    sessionStore.deleteHistory(userId, id)
  },
  async listResults(userId) {
    await delay(250)
    return sessionStore.allResults(userId)
  },
}
