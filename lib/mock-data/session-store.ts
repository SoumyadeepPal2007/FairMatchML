import type { AnalysisResult, AnalyzeRequest, HistoryEntry, JobCategory } from '@/types'
import { runMockAnalysis, SAMPLE_JOB, SAMPLE_RESUME } from '@/lib/mock-data/analyzer'

/**
 * In-memory session data for the demo prototype. Demo fixtures belong only to
 * the explicit demo account; other accounts start with an empty workspace.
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

type SessionState = {
  results: Map<string, AnalysisResult>
  history: HistoryEntry[]
  counter: number
}

const sessions = new Map<string, SessionState>()

function stateFor(userId: string) {
  let state = sessions.get(userId)
  if (!state) {
    state = { results: new Map(), history: [], counter: 1000 }
    sessions.set(userId, state)
  }
  return state
}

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

function seedDemo() {
  const state = stateFor('usr_demo')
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
  state.results.set(demo.id, demo)
  state.history.push(toHistory(demo))

  SEED_JOBS.forEach((job, i) => {
    const result = runMockAnalysis(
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
    result.primaryModel = i % 3 === 1 ? 'sbert' : 'hybrid'
    state.results.set(result.id, result)
    state.history.push(toHistory(result))
  })
}

seedDemo()

export const sessionStore = {
  analyze(userId: string, request: AnalyzeRequest) {
    const state = stateFor(userId)
    const id = `fm-${++state.counter}`
    const result = runMockAnalysis(request, id, new Date().toISOString())
    state.results.set(id, result)
    state.history = [toHistory(result), ...state.history]
    return result
  },
  getResult(userId: string, id: string) {
    return stateFor(userId).results.get(id) ?? null
  },
  latestResult(userId: string) {
    const state = stateFor(userId)
    const latestId = state.history[0]?.id
    return latestId ? (state.results.get(latestId) ?? null) : null
  },
  listHistory(userId: string) {
    return [...stateFor(userId).history]
  },
  deleteHistory(userId: string, id: string) {
    const state = stateFor(userId)
    state.history = state.history.filter((entry) => entry.id !== id)
    state.results.delete(id)
  },
  allResults(userId: string) {
    const state = stateFor(userId)
    return state.history.map((entry) => state.results.get(entry.id)).filter((result): result is AnalysisResult => Boolean(result))
  },
}
