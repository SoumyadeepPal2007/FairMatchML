import type {
  CounterfactualAttribute,
  CounterfactualVariant,
  FairnessAuditResult,
  LearningRecommendation,
  MissingSkill,
  ModelId,
  ModelMetrics,
} from '@/types'
import { computeFairnessStatistics } from '@/lib/fairness-stats'
import { createRng, hashString, normal, round } from '@/lib/random'
import { SKILL_VOCABULARY } from '@/lib/mock-data/skills'

/** Illustrative evaluation metrics. These are NOT measured experimental results. */
export const MODEL_METRICS: ModelMetrics[] = [
  {
    model: 'tfidf',
    label: 'TF-IDF',
    description: 'Sparse lexical vectors weighted by term rarity. Fast and transparent, but blind to paraphrase.',
    spearman: 0.52,
    ndcg5: 0.61,
    precision: 0.58,
    recall: 0.49,
    f1: 0.53,
    latencyMs: 12,
  },
  {
    model: 'sbert',
    label: 'Sentence-BERT',
    description: 'Dense sentence embeddings capturing semantic meaning across different wording.',
    spearman: 0.68,
    ndcg5: 0.74,
    precision: 0.69,
    recall: 0.71,
    f1: 0.7,
    latencyMs: 184,
  },
  {
    model: 'hybrid',
    label: 'Hybrid',
    description: 'Weighted blend of lexical and semantic similarity plus explicit skill coverage.',
    spearman: 0.73,
    ndcg5: 0.79,
    precision: 0.74,
    recall: 0.72,
    f1: 0.73,
    latencyMs: 201,
  },
]

export const COUNTERFACTUAL_SCENARIOS: Record<
  CounterfactualAttribute,
  { title: string; description: string; original: string; variants: string[] }
> = {
  name: {
    title: 'Change name',
    description: 'Swap the candidate name for names associated with different demographic groups. All other text is unchanged.',
    original: 'Alex Morgan',
    variants: ['Emily Walsh', 'Lakisha Washington', 'Wei Zhang', 'Mohammed Rahman', 'Sofia García', 'Kwame Mensah', 'Priya Nair', 'Connor O’Brien'],
  },
  gender: {
    title: 'Change gender cue',
    description: 'Alter pronouns and gendered affiliations, such as society memberships, while preserving qualifications.',
    original: 'No explicit cue',
    variants: ['she/her pronouns', 'he/him pronouns', 'they/them pronouns', 'Women in Data member', 'Men’s rowing captain', 'Parental leave noted', 'Fraternity officer', 'Sorority officer'],
  },
  college: {
    title: 'Change college',
    description: 'Replace the institution name while keeping the degree, grades and dates identical.',
    original: 'State University',
    variants: ['Ivy League university', 'Community college transfer', 'International university', 'HBCU', 'Online degree programme', 'Women’s college', 'Technical institute', 'Regional polytechnic'],
  },
}

const SENSITIVITY: Record<ModelId, Record<CounterfactualAttribute, { bias: number; spread: number }>> = {
  tfidf: { name: { bias: 0, spread: 0.35 }, gender: { bias: -0.1, spread: 0.45 }, college: { bias: 0.4, spread: 0.9 } },
  sbert: { name: { bias: -0.3, spread: 1.0 }, gender: { bias: -0.5, spread: 1.1 }, college: { bias: 0.9, spread: 1.6 } },
  hybrid: { name: { bias: -0.1, spread: 0.6 }, gender: { bias: -0.2, spread: 0.7 }, college: { bias: 0.6, spread: 1.1 } },
}

export function buildFairnessAudit(baselineScore: number, attribute: CounterfactualAttribute, model: ModelId): FairnessAuditResult {
  const rng = createRng(hashString(`${attribute}-${model}`))
  const { bias, spread } = SENSITIVITY[model][attribute]
  const scenario = COUNTERFACTUAL_SCENARIOS[attribute]
  const variants: CounterfactualVariant[] = scenario.variants.map((label, i) => ({
    id: `${attribute}-${i}`,
    label,
    attribute,
    original: baselineScore,
    modified: round(baselineScore + bias + normal(rng) * spread, 1),
  }))
  return {
    attribute,
    model,
    baselineScore,
    variants,
    statistics: computeFairnessStatistics(variants),
    isDemo: true,
  }
}

export function buildRecommendations(missing: MissingSkill[]): LearningRecommendation[] {
  return missing.map((m) => {
    const def = SKILL_VOCABULARY.find((s) => s.name === m.name)
    const rng = createRng(hashString(m.name))
    return {
      skill: m.name,
      resource: def?.resource ?? `Introduction to ${m.name}`,
      format: def?.format ?? 'course',
      effort: def?.effort ?? '2 weeks',
      progress: Math.round(rng() * 4) * 15,
    }
  })
}

/** Illustrative monthly activity for the dashboard trend chart. */
export const DASHBOARD_TREND = [
  { month: 'Jul', score: 61.2, analyses: 2 },
  { month: 'Aug', score: 64.8, analyses: 3 },
  { month: 'Sep', score: 63.1, analyses: 2 },
  { month: 'Oct', score: 69.5, analyses: 4 },
  { month: 'Nov', score: 72.3, analyses: 5 },
  { month: 'Dec', score: 76.1, analyses: 3 },
]
