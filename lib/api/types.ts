import type {
  AnalysisResult,
  AnalyzeRequest,
  FairnessAuditRequest,
  FairnessAuditResult,
  HistoryEntry,
  ModelMetrics,
  SkillGapReport,
} from '@/types'

/**
 * Contract shared by the mock implementation and the future FastAPI client.
 * Account-owned operations receive the active account scope explicitly.
 */
export interface FairMatchService {
  /** POST /api/v1/analyze */
  analyze(userId: string, request: AnalyzeRequest, file?: File): Promise<AnalysisResult>
  /** GET /api/v1/results/{id} */
  getResult(userId: string, id: string): Promise<AnalysisResult | null>
  /** GET /api/v1/skill-gaps/{id} */
  getSkillGaps(userId: string, id: string): Promise<SkillGapReport | null>
  /** POST /api/v1/fairness-audit */
  runFairnessAudit(userId: string, request: FairnessAuditRequest): Promise<FairnessAuditResult>
  /** GET /api/v1/models/metrics */
  getModelMetrics(): Promise<ModelMetrics[]>

  /** Session-only helpers (kept client-side for now). */
  listHistory(userId: string): Promise<HistoryEntry[]>
  deleteHistoryEntry(userId: string, id: string): Promise<void>
  listResults(userId: string): Promise<AnalysisResult[]>
}
