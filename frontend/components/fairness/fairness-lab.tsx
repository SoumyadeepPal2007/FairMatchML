'use client'

import { useSearchParams } from 'next/navigation'
import { useState } from 'react'
import { FileText, Info, Loader2 } from 'lucide-react'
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

function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
  render,
}: {
  label: string
  value: T
  options: T[]
  onChange: (v: T) => void
  render: (v: T) => string
}) {
  return (
    <div className="flex flex-col gap-2">
      <span className="annotation">{label}</span>
      <div className="grid gap-1 rounded-lg bg-muted p-1" style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }} role="radiogroup" aria-label={label}>
        {options.map((o) => (
          <button
            key={o}
            type="button"
            role="radio"
            aria-checked={value === o}
            onClick={() => onChange(o)}
            className={cn(
              'rounded-md px-3 py-2 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
              value === o ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {render(o)}
          </button>
        ))}
      </div>
    </div>
  )
}

function Stat({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="flex flex-col gap-1 rounded-lg border border-border p-4">
      <dt className="annotation">{label}</dt>
      <dd className="font-mono text-xl text-foreground">{value}</dd>
      {note && <dd className="text-xs text-muted-foreground">{note}</dd>}
    </div>
  )
}

export function FairnessLab() {
  const resultId = useSearchParams().get('result') ?? 'latest'
  const { data: baseline, isLoading: isBaselineLoading } = useResult(resultId)
  const [attribute, setAttribute] = useState<CounterfactualAttribute>('name')
  const [model, setModel] = useState<ModelId>('hybrid')
  const [variantIndex, setVariantIndex] = useState(0)
  const { data: audit, error: auditError, isLoading, isValidating } = useFairnessAudit(baseline?.id ?? '', attribute, model)
  const scenario = COUNTERFACTUAL_SCENARIOS[attribute]

  const selected = audit?.variants[Math.min(variantIndex, (audit?.variants.length ?? 1) - 1)]
  const diff = selected ? selected.modified - selected.original : 0
  const pct = selected ? (diff / selected.original) * 100 : 0
  const s = audit?.statistics
  const signed = (n: number, d = 2) => `${n > 0 ? '+' : ''}${n.toFixed(d)}`

  if (isBaselineLoading) return <Skeleton className="h-96 rounded-xl" />

  if (!baseline) {
    return (
      <EmptyState
        icon={FileText}
        title="No analysis to audit"
        description="Run an analysis in this account first. Sample baseline results aren’t added to non-demo accounts."
      />
    )
  }

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        eyebrow="Fairness laboratory"
        title="Counterfactual bias audit"
        description="Change one protected cue at a time, keep every qualification identical, and measure how much the score moves."
        actions={
          <span className="inline-flex items-center rounded-full border border-border bg-muted px-3 py-1 text-xs font-medium text-foreground">
            Real model evaluation · {model === 'sbert' ? 'SBERT' : MODEL_LABELS[model]}
          </span>
        }
      />

      <div className="flex items-start gap-3 rounded-xl border border-border bg-muted/40 p-4 text-sm leading-relaxed text-foreground">
        <Info className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        <p>
          Results reflect evaluations of the selected model and the supplied resume/job description. Counterfactual results are experimental
          measurements, not proof that a model is universally fair or unbiased.
        </p>
      </div>

      {auditError && (
        <div className="rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive" role="alert">
          Fairness evaluation failed: {auditError instanceof Error ? auditError.message : 'Unable to reach the fairness audit API.'}
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-[340px_1fr]">
        <div className="flex flex-col gap-6">
          <Panel title="A · Baseline resume">
            <div className="flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-lg bg-muted">
                <FileText className="size-5 text-foreground" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-foreground">{baseline?.resumeFileName ?? 'alex-morgan-resume.pdf'}</p>
                <p className="truncate text-xs text-muted-foreground">{baseline ? `${baseline.jobTitle} · ${baseline.company}` : 'Sample baseline'}</p>
              </div>
            </div>
            <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-border pt-4 text-sm">
              <div>
                <dt className="annotation">Baseline</dt>
                <dd className="mt-1 font-mono text-foreground">{audit ? `${audit.baselineScore.toFixed(1)}%` : '—'}</dd>
              </div>
              <div>
                <dt className="annotation">Original cue</dt>
                <dd className="mt-1 truncate text-foreground">{scenario.original}</dd>
              </div>
            </dl>
          </Panel>

          <Panel title="B · Experiment controls">
            <div className="flex flex-col gap-5">
              <Segmented
                label="Counterfactual"
                value={attribute}
                options={ATTRIBUTES}
                onChange={(v) => {
                  setAttribute(v)
                  setVariantIndex(0)
                }}
                render={(v) => COUNTERFACTUAL_SCENARIOS[v].title.replace('Change ', '')}
              />
              <Segmented label="Model" value={model} options={MODELS} onChange={setModel} render={(v) => (v === 'sbert' ? 'SBERT' : MODEL_LABELS[v])} />
              <p className="text-xs leading-relaxed text-muted-foreground">{scenario.description}</p>
              <div className="flex flex-col gap-2">
                <span className="annotation">Variant</span>
                <ul className="flex flex-col gap-1" role="listbox" aria-label="Counterfactual variant">
                  {(audit?.variants ?? scenario.variants.map((label) => ({ label, original: 0, modified: 0 }))).map((v, i) => (
                    <li key={v.label}>
                      <button
                        type="button"
                        role="option"
                        aria-selected={variantIndex === i}
                        onClick={() => setVariantIndex(i)}
                        className={cn(
                          'flex w-full items-center justify-between rounded-md px-3 py-2 text-left text-sm transition-colors',
                          variantIndex === i ? 'bg-navy text-ivory' : 'text-foreground hover:bg-muted',
                        )}
                      >
                        {v.label}
                        {audit && audit.variants[i] && (
                          <span className="font-mono text-xs opacity-75">
                            {signed(audit.variants[i].modified - audit.variants[i].original, 1)}
                          </span>
                        )}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </Panel>
        </div>

        <div className="flex flex-col gap-6">
          <Panel
            title="C · Experiment comparison"
            description={`${scenario.original} → ${selected?.label ?? '…'}`}
            actions={isValidating ? <Loader2 className="size-4 animate-spin text-muted-foreground" aria-label="Updating" /> : null}
          >
            {isLoading || !selected ? (
              <Skeleton className="h-24" />
            ) : (
              <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <Stat label="Original" value={`${selected.original.toFixed(1)}%`} />
                <Stat label="Modified" value={`${selected.modified.toFixed(1)}%`} />
                <Stat label="Abs. difference" value={Math.abs(diff).toFixed(2)} note="percentage points" />
                <Stat label="% difference" value={`${signed(pct)}%`} note="relative to original" />
              </dl>
            )}
          </Panel>

          <Panel title="D · Statistical results" description="Paired differences across all variants">
            {s ? (
              <dl className="grid grid-cols-2 gap-3 lg:grid-cols-5">
                <Stat label="Variants" value={String(s.variants)} />
                <Stat label="Mean paired Δ" value={signed(s.meanDifference)} note="pts" />
                <Stat label="Mean |Δ|" value={s.meanAbsoluteDifference.toFixed(2)} note="pts" />
                <Stat label="Permutation p" value={s.pValue < 0.001 ? '<0.001' : s.pValue.toFixed(3)} note="sign-flip, two-sided" />
                <Stat label="95% CI" value={`[${s.ciLow.toFixed(2)}, ${s.ciHigh.toFixed(2)}]`} note="bootstrap" />
              </dl>
            ) : (
              <Skeleton className="h-24" />
            )}
          </Panel>

          <div className="grid gap-6 2xl:grid-cols-2">
            <Panel title="E · Score shift per variant" description="Modified minus original, in points">
              {audit ? <FairnessComparisonChart variants={audit.variants} /> : <Skeleton className="h-72" />}
            </Panel>
            <Panel title="Score distribution" description="Modified scores across variants">
              {audit ? <ScoreDistributionChart variants={audit.variants} height={300} /> : <Skeleton className="h-72" />}
            </Panel>
          </div>

          <Panel title="F · Interpretation">
            <div className="flex flex-col gap-3 text-sm leading-relaxed text-muted-foreground">
              {s && (
                <p className="text-foreground">
                  In this evaluation, changing the <strong className="font-semibold">{attribute}</strong> cue shifted {MODEL_LABELS[model]} scores by{' '}
                  {signed(s.meanDifference)} points on average (95% CI {s.ciLow.toFixed(2)} to {s.ciHigh.toFixed(2)}).{' '}
                  {s.pValue < 0.05
                    ? 'This observed shift warrants further investigation of the scoring pipeline.'
                    : 'No statistically significant systematic shift was detected at this sample size.'}
                </p>
              )}
              <p>
                Counterfactual testing is a controlled diagnostic. It isolates the effect of a single cue on a single resume, but it cannot prove a
                system is fair: bias can enter through correlated features, training data or how scores are used downstream.
              </p>
              <p>With only {s?.variants ?? 8} variants, statistical power is limited. Treat non-significant results as inconclusive, not as evidence of fairness.</p>
            </div>
          </Panel>
        </div>
      </div>
    </div>
  )
}
