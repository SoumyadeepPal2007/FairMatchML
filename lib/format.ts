import type { JobCategory, ModelId } from '@/types'

export const MODEL_LABELS: Record<ModelId, string> = {
  tfidf: 'TF-IDF',
  sbert: 'Sentence-BERT',
  hybrid: 'Hybrid',
}

export const JOB_CATEGORIES: { value: JobCategory; label: string }[] = [
  { value: 'data-science', label: 'Data Science & ML' },
  { value: 'software-engineering', label: 'Software Engineering' },
  { value: 'product', label: 'Product Management' },
  { value: 'design', label: 'Design' },
  { value: 'marketing', label: 'Marketing' },
  { value: 'operations', label: 'Operations' },
]

export const categoryLabel = (value: JobCategory) =>
  JOB_CATEGORIES.find((c) => c.value === value)?.label ?? value

export function formatDate(iso: string, opts: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric', year: 'numeric' }) {
  return new Intl.DateTimeFormat('en-US', { ...opts, timeZone: 'UTC' }).format(new Date(iso))
}

export function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

export function scoreTone(score: number) {
  if (score >= 75) return 'strong'
  if (score >= 55) return 'moderate'
  return 'weak'
}

export const scoreLabel = (score: number) =>
  ({ strong: 'Strong alignment', moderate: 'Partial alignment', weak: 'Limited alignment' })[scoreTone(score)]
