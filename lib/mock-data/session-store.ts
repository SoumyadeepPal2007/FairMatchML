import type { AnalysisResult, AnalyzeRequest, HistoryEntry, JobCategory } from '@/types'
import { runMockAnalysis, SAMPLE_JOB, SAMPLE_RESUME } from '@/lib/mock-data/analyzer'

/**
 * In-memory session store backing the mock services. Lives only in the
 * browser tab's memory and resets on refresh — nothing is persisted.
 */

const SEED_JOBS: { title: string; company: string; category: JobCategory; date: string; description: string }[] = [
  {
    title: 'Machine Learning Engineer',
    company: 'Halden Health',
    category: 'data-science',
    date: '2026-12-09T14:20:00Z',
    description:
      'Requirements: Python, PyTorch, Docker, Kubernetes and MLOps experience deploying deep learning models. SQL and Git required. Preferred: Spark and AWS are a plus.',
  },
  {
    title: 'Product Data Analyst',
    company: 'Lumen & Co.',
    category: 'product',
    date: '2026-12-02T09:05:00Z',
    description:
      'Requirements: SQL, A/B testing, statistics and data visualization with Tableau or Looker. Strong communication with cross-functional stakeholders. Nice to have: Python and dbt.',
  },
  {
    title: 'NLP Research Engineer',
    company: 'Corvid Labs',
    category: 'data-science',
    date: '2026-11-24T16:40:00Z',
    description:
      'Requirements: NLP, deep learning, PyTorch, LLMs and Python. Experience with machine learning evaluation and statistics. Preferred: GCP, causal inference.',
  },
  {
    title: 'Analytics Engineer',
    company: 'Fieldstone',
    category: 'software-engineering',
    date: '2026-11-15T11:10:00Z',
    description:
      'Requirements: SQL, dbt, Airflow and Git. Data visualization and stakeholder communication. Preferred: Python, Spark and AWS.',
  },
  {
    title: 'Data Scientist, Growth',
    company: 'Parcel',
    category: 'marketing',
    date: '2026-11-03T08:30:00Z',
    description:
      'Requirements: Python, SQL, A/B testing, causal inference, statistics and machine learning. Communicate insights to marketing stakeholders. Nice to have: uplift modelling.',
  },
]

const results = new Map<string, AnalysisResult>()
let history: HistoryEntry[] = []
let counter = 1000

function toHistory(result: AnalysisResult): HistoryEntry {
  return {
    id: result.id,
    jobTitle: result.jobTitle,
    company: result.company,
    score: result.overallScore,
    date: result.createdAt,
    model: result.primaryModel,
  }
}

function seed() {
  const demo = runMockAnalysis(
    {
      resumeFileName: SAMPLE_RESUME.name,
      resumeFileSize: SAMPLE_RESUME.size,
      jobTitle: SAMPLE_JOB.jobTitle,
      company: SAMPLE_JOB.company,
      jobCategory: SAMPLE_JOB.jobCategory,
      jobDescription: SAMPLE_JOB.jobDescription,
    },
    'demo',
    '2026-12-12T10:15:00Z',
  )
  results.set(demo.id, demo)
  history.push(toHistory(demo))

  SEED_JOBS.forEach((job, i) => {
    const r = runMockAnalysis(
      {
        resumeFileName: SAMPLE_RESUME.name,
        resumeFileSize: SAMPLE_RESUME.size,
        jobTitle: job.title,
        company: job.company,
        jobCategory: job.category,
        jobDescription: job.description,
      },
      `fm-${(i + 1).toString().padStart(3, '0')}`,
      job.date,
    )
    r.primaryModel = i % 3 === 1 ? 'sbert' : 'hybrid'
    results.set(r.id, r)
    history.push(toHistory(r))
  })
}

seed()

export const sessionStore = {
  analyze(request: AnalyzeRequest) {
    const id = `fm-${++counter}`
    const result = runMockAnalysis(request, id, new Date().toISOString())
    results.set(id, result)
    history = [toHistory(result), ...history]
    return result
  },
  getResult(id: string) {
    return results.get(id) ?? null
  },
  latestResult() {
    const latestId = history[0]?.id
    return latestId ? (results.get(latestId) ?? null) : null
  },
  listHistory() {
    return [...history]
  },
  deleteHistory(id: string) {
    history = history.filter((h) => h.id !== id)
    results.delete(id)
  },
  allResults() {
    return history.map((h) => results.get(h.id)).filter((r): r is AnalysisResult => Boolean(r))
  },
}
