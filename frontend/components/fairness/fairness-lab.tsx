'use client'

import { useSearchParams } from 'next/navigation'
import { useState } from 'react'
import { AlertCircle, Download, FileText, Info, Loader2, ShieldAlert } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { FairnessComparisonChart, ScoreDistributionChart } from '@/components/charts/fairness-comparison-chart'
import { DemoBadge } from '@/components/shared/demo-badge'
import { EmptyState, PageHeader, Panel } from '@/components/shared/page-header'
import { useFairnessAudit, useResult } from '@/hooks/use-fairmatch'
import { COUNTERFACTUAL_SCENARIOS } from '@/lib/mock-data/research'
import { MODEL_LABELS } from '@/lib/format'
import type { CounterfactualAttribute, ModelId } from '@/types'
import { cn } from '@/lib/utils'

const ATTRIBUTES = Object.keys(COUNTERFACTUAL_SCENARIOS) as CounterfactualAttribute[]
const MODELS: ModelId[] = ['tfidf', 'sbert', 'hybrid']

const GROUP_METRICS = [
  { name: 'Demographic Parity Difference', formula: 'P(Ŷ = 1 | A = 1) − P(Ŷ = 1 | A = 0)', note: 'Measures difference in positive selection rates across groups.' },
  { name: 'Disparate Impact Ratio', formula: 'P(Ŷ = 1 | A = unprivileged) / P(Ŷ = 1 | A = privileged)', note: 'Four-fifths rule reference (target ≥ 0.80).' },
  { name: 'Equal Opportunity Difference', formula: 'TPR(A = 1) − TPR(A = 0)', note: 'Difference in true positive rates among qualified candidates.' },
  { name: 'Equalized Odds', formula: 'max(|TPR₁ − TPR₀|, |FPR₁ − FPR₀|)', note: 'Requires parity in both true positive and false positive rates.' },
  { name: 'False Positive Rate Difference', formula: 'FPR(A = 1) − FPR(A = 0)', note: 'Difference in unqualified candidates incorrectly selected.' },
  { name: 'False Negative Rate Difference', formula: 'FNR(A = 1) − FNR(A = 0)', note: 'Difference in qualified candidates incorrectly rejected.' },
] as const

const MITIGATION_STRATEGIES = [
  { name: 'Original model', stage: 'Baseline', description: 'Unmodified TF-IDF / SBERT / Hybrid similarity scoring.' },
  { name: 'Reweighting', stage: 'Pre-processing', description: 'Assigns sample weights to balance protected group representation during training.' },
  { name: 'Fairness-aware training', stage: 'In-processing', description: 'Adds demographic parity or equalized odds constraints to the objective.' },
  { name: 'Post-processing', stage: 'Post-processing', description: 'Adjusts decision thresholds per group to equalize error rates.' },
] as const

export function FairnessLab() {
  const resultId = useSearchParams().get('result') ?? 'latest'
  const { data: result, isLoading: isResultLoading } = useResult(resultId)
  const [attribute, setAttribute] = useState<CounterfactualAttribute>('name')
  const [model, setModel] = useState<ModelId>('hybrid')
  const [variantIndex, setVariantIndex] = useState(0)

  const { data: audit, error: auditError, isLoading: isAuditLoading, isValidating } = useFairnessAudit(
    result?.id ?? '',
    attribute,
    model,
  )

  if (isResultLoading) return <Skeleton className="h-96 rounded-xl" />

  if (!result) {
    return (
      <EmptyState
        icon={FileText}
        title="No analysis to audit"
        description="Run an analysis in this account first."
      />
    )
  }

  const scenario = COUNTERFACTUAL_SCENARIOS[attribute]
  const variants = audit?.variants ?? []
  const activeVariant = variants[variantIndex] ?? variants[0]

  function handleDownloadReport() {
    if (!result) return
    const lines = [
      'FAIRMATCHML — COUNTERFACTUAL FAIRNESS AUDIT REPORT',
      `Generated: ${new Date().toISOString()}`,
      '',
      '1. AUDIT SUMMARY & DATASET INFORMATION',
      `Resume: ${result.resumeFileName}`,
      `Job: ${result.jobTitle} at ${result.company}`,
      `Model: ${MODEL_LABELS[model]}`,
      `Attribute Tested: ${attribute}`,
      '',
      '2. COUNTERFACTUAL FINDINGS (REAL AUDIT)',
      audit
        ? `Baseline Score: ${audit.baselineScore.toFixed(1)}% | Mean Difference: ${audit.statistics.meanDifference.toFixed(2)}% | p-value: ${audit.statistics.pValue.toFixed(4)} | 95% CI: [${audit.statistics.ciLow.toFixed(2)}, ${audit.statistics.ciHigh.toFixed(2)}]`
        : 'Counterfactual audit data not yet loaded.',
      ...variants.map((v) => {
        const diff = v.modified - v.original
        return `  - ${v.label}: ${v.modified.toFixed(1)}% (delta ${diff >= 0 ? '+' : ''}${diff.toFixed(2)}%)`
      }),
      '',
      '3. GROUP FAIRNESS, EXPLAINABILITY & MITIGATION',
      'Demographic Parity, Disparate Impact, Equal Opportunity, Equalized Odds, FPR/FNR Differences, SHAP, and Mitigation comparisons require labeled cohort evaluation data and backend endpoints not yet available.',
      '',
      '4. LIMITATIONS & WARNINGS',
      '- Counterfactual tests isolate sensitivity to single cues; they do not prove overall system fairness.',
      '- Small sample sizes have low statistical power.',
      '- Similarity scores should support human decisions, never replace human judgement.',
    ]
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `fairmatchml-audit-${result.id.slice(0, 8)}.txt`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        eyebrow="Fairness laboratory"
        title="AI Recruitment Fairness Auditing Laboratory"
        description="Inspect counterfactual sensitivity on your resume match and review group fairness, dataset explorer, explainability, and mitigation requirements."
        actions={<DemoBadge label={audit?.isDemo ? 'Simulated demo audit' : 'Live counterfactual audit'} />}
      />

      {auditError && (
        <div className="fm-reveal rounded-2xl border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive" role="alert">
          Fairness evaluation failed: {auditError instanceof Error ? auditError.message : 'Unable to reach the fairness audit API.'}
        </div>
      )}

      {/* A. Comprehensive Bias Metrics */}
      <Panel
        title="A · Comprehensive Bias Metrics"
        description="Group-level fairness metrics require labeled cohort evaluation data"
        className="fm-reveal"
      >
        <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-brass/25 bg-muted/50 p-3.5 text-sm leading-relaxed text-muted-foreground">
          <AlertCircle className="mt-0.5 size-4 shrink-0 text-brass" aria-hidden="true" />
          <span>
            <strong className="font-medium text-foreground">Data unavailable:</strong> Single-resume analyses do not contain ground-truth hiring labels or protected-group cohort counts. No metrics are fabricated.
          </span>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {GROUP_METRICS.map((m) => (
            <div key={m.name} className="fm-card-hover flex flex-col justify-between gap-2 rounded-2xl border border-border bg-card p-4">
              <div>
                <p className="text-sm font-medium text-foreground">{m.name}</p>
                <p className="mt-1 font-mono text-[11px] text-muted-foreground">{m.formula}</p>
              </div>
              <p className="text-xs leading-relaxed text-muted-foreground">{m.note}</p>
              <p className="font-mono text-xs text-brass">Backend support required</p>
            </div>
          ))}
        </div>
      </Panel>

      {/* B. Dataset Fairness Explorer */}
      <Panel
        title="B · Dataset Fairness Explorer"
        description="Demographic distributions, missing values, and group representation across evaluation datasets"
        className="fm-reveal"
      >
        <div className="flex items-start gap-2.5 rounded-xl border border-brass/25 bg-muted/50 p-4 text-sm text-muted-foreground">
          <ShieldAlert className="mt-0.5 size-4 shrink-0 text-brass" aria-hidden="true" />
          <p className="leading-relaxed">
            <strong className="font-medium text-foreground">Backend support required:</strong> Exploring training vs. evaluation demographic distributions requires an aggregated, labeled cohort dataset endpoint that is not yet available.
          </p>
        </div>
      </Panel>

      {/* C. Counterfactual Bias Testing */}
      <Panel
        title="C · Counterfactual Bias Testing"
        description="Change one protected attribute at a time while keeping qualifications identical"
        actions={
          isValidating ? (
            <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
              <Loader2 className="size-3.5 animate-spin" aria-hidden="true" /> Updating
            </span>
          ) : undefined
        }
      >
        <div className="grid gap-6 xl:grid-cols-[320px_1fr]">
          <div className="flex flex-col gap-5">
            <div className="flex items-center gap-3 rounded-lg border border-border p-3.5">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-md bg-muted">
                <FileText className="size-4 text-foreground" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-foreground">{result.resumeFileName}</p>
                <p className="truncate text-xs text-muted-foreground">{result.jobTitle} · {result.company}</p>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <span className="annotation">Protected attribute</span>
              <div className="grid grid-cols-2 gap-1.5 rounded-lg bg-muted p-1">
                {ATTRIBUTES.map((a) => (
                  <button
                    key={a}
                    type="button"
                    onClick={() => {
                      setAttribute(a)
                      setVariantIndex(0)
                    }}
                    className={cn(
                      'rounded-md px-2.5 py-1.5 text-xs font-medium capitalize transition-colors',
                      attribute === a ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground',
                    )}
                  >
                    {COUNTERFACTUAL_SCENARIOS[a].title.replace('Change ', '')}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <span className="annotation">Model</span>
              <div className="grid grid-cols-3 gap-1.5 rounded-lg bg-muted p-1">
                {MODELS.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setModel(m)}
                    className={cn(
                      'rounded-md px-2 py-1.5 text-xs font-medium transition-colors',
                      model === m ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground',
                    )}
                  >
                    {m === 'sbert' ? 'SBERT' : MODEL_LABELS[m]}
                  </button>
                ))}
              </div>
            </div>

            <p className="text-xs leading-relaxed text-muted-foreground">{scenario.description}</p>
          </div>

          <div className="flex flex-col gap-6">
            {isAuditLoading ? (
              <Skeleton className="h-64 rounded-xl" />
            ) : audit ? (
              <>
                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="rounded-lg border border-border p-3.5">
                    <p className="annotation">Baseline score</p>
                    <p className="mt-1 font-mono text-xl text-foreground">{audit.baselineScore.toFixed(1)}%</p>
                  </div>
                  <div className="rounded-lg border border-border p-3.5">
                    <p className="annotation">Mean difference</p>
                    <p className="mt-1 font-mono text-xl text-foreground">
                      {audit.statistics.meanDifference >= 0 ? '+' : ''}
                      {audit.statistics.meanDifference.toFixed(2)}%
                    </p>
                  </div>
                  <div className="rounded-lg border border-border p-3.5">
                    <p className="annotation">Permutation p-value</p>
                    <p className="mt-1 font-mono text-xl text-foreground">{audit.statistics.pValue.toFixed(4)}</p>
                  </div>
                </div>

                {activeVariant && (
                  <div className="rounded-lg bg-muted/50 p-4 text-sm">
                    <p className="font-medium text-foreground">
                      Active variant: {activeVariant.label} ({activeVariant.modified.toFixed(1)}%,{' '}
                      {activeVariant.modified - activeVariant.original >= 0 ? '+' : ''}
                      {(activeVariant.modified - activeVariant.original).toFixed(2)}% vs. baseline)
                    </p>
                  </div>
                )}

                <div className="grid gap-4 lg:grid-cols-2">
                  <FairnessComparisonChart variants={variants} />
                  <ScoreDistributionChart variants={variants} />
                </div>
              </>
            ) : null}
          </div>
        </div>
      </Panel>

      {/* D. AI Explainability */}
      <Panel
        title="D · AI Explainability"
        description="Feature importance, SHAP explanations, and proxy feature detection"
      >
        <div className="flex flex-col gap-3 text-sm text-muted-foreground">
          <p className="leading-relaxed">
            Evidence-based skill explanations are available per resume in the Analysis Results view. Global SHAP feature attributions and automated proxy-feature detection are not yet supported by the current TF-IDF / SBERT / Hybrid backend API.
          </p>
        </div>
      </Panel>

      {/* E. Bias Mitigation Evaluation */}
      <Panel
        title="E · Bias Mitigation Evaluation"
        description="Compare Original model, Reweighting, Fairness-aware training, and Post-processing"
        className="fm-reveal"
      >
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {MITIGATION_STRATEGIES.map((s) => (
            <div key={s.name} className="fm-card-hover flex flex-col gap-2 rounded-2xl border border-border p-4">
              <span className="annotation text-brass">{s.stage}</span>
              <p className="text-sm font-medium text-foreground">{s.name}</p>
              <p className="text-xs leading-relaxed text-muted-foreground">{s.description}</p>
            </div>
          ))}
        </div>
        <p className="mt-4 flex items-center gap-2 text-xs text-muted-foreground">
          <Info className="size-3.5 shrink-0 text-brass" aria-hidden="true" />
          Backend support required: before-and-after fairness and accuracy benchmarks need training/reweighting endpoints.
        </p>
      </Panel>

      {/* F. Model Fairness Comparison */}
      <Panel
        title="F · Model Fairness Comparison"
        description="Compare available model versions (TF-IDF, SBERT, Hybrid) across accuracy and fairness metrics"
        className="fm-reveal"
      >
        <p className="text-sm leading-relaxed text-muted-foreground">
          <strong className="font-medium text-foreground">Data unavailable:</strong> Switch models inside section C above to compare real counterfactual sensitivity per resume. Cohort-wide accuracy vs. fairness comparison requires a backend evaluation run endpoint.
        </p>
      </Panel>

      {/* G. Professional Audit Report */}
      <Panel
        title="G · Professional Audit Report"
        description="Download a structured audit summary with counterfactual findings, limitations, and warnings"
        className="fm-reveal"
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
            Exports the current resume/job metadata, real counterfactual test results, missing cohort metric notices, and methodology warnings.
          </p>
          <Button type="button" onClick={handleDownloadReport} size="sm" className="gap-2">
            <Download className="size-4" aria-hidden="true" />
            Download Audit Report
          </Button>
        </div>
      </Panel>
    </div>
  )
}
