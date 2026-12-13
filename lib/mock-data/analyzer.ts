import type {
  AnalysisResult,
  AnalyzeRequest,
  JobCategory,
  MatchedSkill,
  MissingSkill,
  ModelId,
  SkillRequirement,
} from '@/types'
import { SKILL_VOCABULARY, type SkillDefinition } from '@/lib/mock-data/skills'
import { createRng, hashString, round } from '@/lib/random'
import { MODEL_LABELS } from '@/lib/format'

export const SAMPLE_JOB = {
  jobTitle: 'Senior Data Scientist',
  company: 'Northwind Analytics',
  jobCategory: 'data-science' as JobCategory,
  jobDescription: `We are looking for a Senior Data Scientist to join our customer intelligence team.

Responsibilities
- Build and evaluate machine learning models that predict customer churn and lifetime value.
- Write production-quality Python and SQL, and maintain reproducible pipelines with Git.
- Design A/B testing programmes and apply rigorous statistics to product decisions.
- Apply NLP to support tickets and customer feedback.
- Communicate findings to cross-functional stakeholders through clear data visualization.

Requirements
- 4+ years of experience with Python, SQL, Pandas and scikit-learn.
- Strong feature engineering and machine learning fundamentals.
- Experience deploying models with Docker and AWS.

Preferred
- Familiarity with Spark, Airflow or other orchestration tools is a plus.
- Exposure to MLOps practices and model monitoring is preferred.
- Nice to have: experience with PyTorch or LLMs.`,
}

export const SAMPLE_RESUME = {
  name: 'alex-morgan-resume.pdf',
  size: 248_312,
}

const PREFERRED_MARKERS = /(preferred|nice to have|bonus|a plus|is a plus|desirable|optional)/i

function sentencesOf(text: string) {
  return text
    .split(/\n|(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean)
}

function detectSkills(description: string) {
  const sentences = sentencesOf(description)
  const lowered = description.toLowerCase()
  let inPreferredBlock = false
  const requirementBySkill = new Map<string, SkillRequirement>()

  for (const sentence of sentences) {
    if (/^(preferred|nice to have|bonus)/i.test(sentence)) inPreferredBlock = true
    else if (/^(requirements|responsibilities|qualifications|what you)/i.test(sentence)) inPreferredBlock = false
    const s = sentence.toLowerCase()
    for (const skill of SKILL_VOCABULARY) {
      if (skill.aliases.some((alias) => containsTerm(s, alias))) {
        const req: SkillRequirement = inPreferredBlock || PREFERRED_MARKERS.test(sentence) ? 'preferred' : 'required'
        const existing = requirementBySkill.get(skill.name)
        if (!existing || req === 'required') requirementBySkill.set(skill.name, req)
      }
    }
  }

  // Fall back to whole-text detection for skills missed by sentence splitting.
  for (const skill of SKILL_VOCABULARY) {
    if (!requirementBySkill.has(skill.name) && skill.aliases.some((a) => containsTerm(lowered, a))) {
      requirementBySkill.set(skill.name, 'required')
    }
  }
  return requirementBySkill
}

function containsTerm(text: string, term: string) {
  const escaped = term.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')
  return new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, 'i').test(text)
}

function explanationFor(skill: SkillDefinition, requirement: SkillRequirement, similarity: number) {
  const strength = similarity >= 0.8 ? 'closely aligns with' : similarity >= 0.65 ? 'supports' : 'partially addresses'
  return `Resume evidence ${strength} the ${requirement} requirement for ${skill.name}. Semantic similarity between the evidence sentence and the job requirement is ${similarity.toFixed(2)}.`
}

export function runMockAnalysis(request: AnalyzeRequest, id: string, createdAt: string): AnalysisResult {
  const rng = createRng(hashString(request.jobDescription + request.jobTitle))
  let detected = detectSkills(request.jobDescription)
  if (detected.size < 4) detected = detectSkills(SAMPLE_JOB.jobDescription)

  const matchedSkills: MatchedSkill[] = []
  const missingSkills: MissingSkill[] = []

  for (const [name, requirement] of detected) {
    const skill = SKILL_VOCABULARY.find((s) => s.name === name)!
    if (skill.evidence) {
      const similarity = round(0.58 + rng() * 0.36, 2)
      matchedSkills.push({
        name,
        requirement,
        evidence: skill.evidence,
        similarity,
        explanation: explanationFor(skill, requirement, similarity),
      })
    } else {
      const importance = Math.round(requirement === 'required' ? 70 + rng() * 28 : 30 + rng() * 35)
      missingSkills.push({
        name,
        requirement,
        importance,
        priority: importance >= 75 ? 'high' : importance >= 50 ? 'medium' : 'low',
        rationale: skill.rationale,
      })
    }
  }

  matchedSkills.sort((a, b) => (a.requirement === b.requirement ? b.similarity - a.similarity : a.requirement === 'required' ? -1 : 1))
  missingSkills.sort((a, b) => b.importance - a.importance)

  const weight = (r: SkillRequirement) => (r === 'required' ? 1 : 0.45)
  const totalWeight = [...detected.values()].reduce((sum, r) => sum + weight(r), 0)
  const matchedWeight = matchedSkills.reduce((sum, s) => sum + weight(s.requirement) * (0.6 + s.similarity * 0.4), 0)
  const coverage = totalWeight ? matchedWeight / totalWeight : 0.5

  const isSample = request.jobDescription.trim() === SAMPLE_JOB.jobDescription.trim()
  const hybrid = isSample ? 78.4 : round(Math.min(94, Math.max(38, 34 + coverage * 58 + rng() * 4)))
  const tfidf = isSample ? 66.9 : round(Math.max(25, hybrid - 8 - rng() * 6))
  const sbert = isSample ? 81.2 : round(Math.min(97, hybrid + 1.5 + rng() * 3.5))

  const scores: Record<ModelId, number> = { tfidf, sbert, hybrid }
  const requiredMissing = missingSkills.filter((s) => s.requirement === 'required').map((s) => s.name)
  const topMatched = matchedSkills.slice(0, 3).map((s) => s.name)

  return {
    id,
    jobTitle: request.jobTitle,
    company: request.company?.trim() || 'Unspecified company',
    jobCategory: request.jobCategory,
    resumeFileName: request.resumeFileName,
    createdAt,
    overallScore: hybrid,
    primaryModel: 'hybrid',
    modelScores: (Object.keys(scores) as ModelId[]).map((model) => ({ model, label: MODEL_LABELS[model], score: scores[model] })),
    matchedSkills,
    missingSkills,
    summary: `The resume shows ${matchedSkills.length} of ${detected.size} skills referenced in the job description, with the strongest evidence for ${topMatched.join(', ') || 'general experience'}. ${
      requiredMissing.length
        ? `The main gaps against stated requirements are ${requiredMissing.slice(0, 3).join(', ')}, which lowers the hybrid score.`
        : 'No required skills appear to be missing, though preferred skills could strengthen the match.'
    } Semantic matching (Sentence-BERT) scores higher than keyword matching (TF-IDF), suggesting relevant experience described in different wording.`,
    isDemo: true,
  }
}
