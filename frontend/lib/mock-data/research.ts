import type {
  CounterfactualAttribute,
  CounterfactualVariant,
  FairnessAuditResult,
  LearningRecommendation,
  MissingSkill,
  ModelId,
} from '@/types'
import { computeFairnessStatistics } from '@/lib/fairness-stats'
import { createRng, hashString, normal, round } from '@/lib/random'
import { SKILL_VOCABULARY } from '@/lib/mock-data/skills'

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
    return {
      skill: m.name,
      resource: def?.resource ?? `Introduction to ${m.name}`,
      format: def?.format ?? 'course',
      effort: def?.effort ?? '2 weeks',
    }
  })
}
