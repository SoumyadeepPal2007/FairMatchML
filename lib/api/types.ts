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
 * Page components depend only on this interface.
 */
export interface FairMatchService {
  /** POST /api/v1/analyze */
  analyze(request: AnalyzeRequest, file?: File): Promise<AnalysisResult>
  /** GET /api/v1/results/{id} */
  getResult(id: string): Promise<AnalysisResult | null>
  /** GET /api/v1/skill-gaps/{id} */
  getSkillGaps(id: string): Promise<SkillGapReport | null>
  /** POST /api/v1/fairness-audit */
  runFairnessAudit(request: FairnessAuditRequest): Promise<FairnessAuditResult>
  /** GET /api/v1/models/metrics */
  getModelMetrics(): Promise<ModelMetrics[]>

  /** Session-only helpers (kept client-side for now). */
  listHistory(): Promise<HistoryEntry[]>
  deleteHistoryEntry(id: string): Promise<void>
  listResults(): Promise<AnalysisResult[]>
}
