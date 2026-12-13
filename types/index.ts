export type ModelId = 'tfidf' | 'sbert' | 'hybrid'

export interface User {
  id: string
  name: string
  email: string
  role: string
  initials: string
  joinedAt: string
  headline?: string
  location?: string
  bio?: string
  website?: string
  linkedin?: string
  targetRole?: string
  skills?: string[]
  openToWork?: boolean
  avatarUrl?: string
}

export type EditableProfile = Omit<User, 'id' | 'initials' | 'joinedAt'>

export type JobCategory =
  | 'data-science'
  | 'software-engineering'
  | 'product'
  | 'design'
  | 'marketing'
  | 'operations'

export interface AnalyzeRequest {
  resumeFileName: string
  resumeFileSize: number
  jobTitle: string
  company?: string
  jobCategory: JobCategory
  jobDescription: string
}

export interface ModelScore {
  model: ModelId
  label: string
  score: number
}

export type SkillRequirement = 'required' | 'preferred'

export interface MatchedSkill {
  name: string
  requirement: SkillRequirement
  evidence: string
  explanation: string
  similarity: number
}

export interface MissingSkill {
  name: string
  requirement: SkillRequirement
  importance: number
  priority: 'high' | 'medium' | 'low'
  rationale: string
}

export interface AnalysisResult {
  id: string
  jobTitle: string
  company: string
  jobCategory: JobCategory
  resumeFileName: string
  createdAt: string
  overallScore: number
  primaryModel: ModelId
  modelScores: ModelScore[]
  matchedSkills: MatchedSkill[]
  missingSkills: MissingSkill[]
  summary: string
  isDemo: true
}

export interface LearningRecommendation {
  skill: string
  resource: string
  format: 'course' | 'project' | 'reading' | 'practice'
  effort: string
  progress: number
}

export interface SkillGapReport {
  resultId: string
  identified: string[]
  missing: MissingSkill[]
  recommendations: LearningRecommendation[]
}

export type CounterfactualAttribute = 'name' | 'gender' | 'college'

export interface CounterfactualVariant {
  id: string
  label: string
  attribute: CounterfactualAttribute
  original: number
  modified: number
}

export interface FairnessAuditRequest {
  resultId: string
  attribute: CounterfactualAttribute
  model: ModelId
}

export interface FairnessStatistics {
  variants: number
  meanDifference: number
  meanAbsoluteDifference: number
  pValue: number
  ciLow: number
  ciHigh: number
}

export interface FairnessAuditResult {
  attribute: CounterfactualAttribute
  model: ModelId
  baselineScore: number
  variants: CounterfactualVariant[]
  statistics: FairnessStatistics
  isDemo: true
}

export interface ModelMetrics {
  model: ModelId
  label: string
  description: string
  spearman: number
  ndcg5: number
  precision: number
  recall: number
  f1: number
  latencyMs: number
}

export interface HistoryEntry {
  id: string
  jobTitle: string
  company: string
  score: number
  date: string
  model: ModelId
}
