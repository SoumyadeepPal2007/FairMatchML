'use client'

import { useSearchParams } from 'next/navigation'
import { FileText, Info } from 'lucide-react'
import { Skeleton } from '@/components/ui/skeleton'
import { EmptyState, PageHeader, Panel } from '@/components/shared/page-header'
import { useResult } from '@/hooks/use-fairmatch'

export function FairnessLab() {
  const resultId = useSearchParams().get('result') ?? 'latest'
  const { data: result, isLoading } = useResult(resultId)

  if (isLoading) return <Skeleton className="h-96 rounded-xl" />

  if (!result) {
    return <EmptyState icon={FileText} title="No analysis to audit" description="Run an analysis in this account first." />
  }

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        eyebrow="Fairness laboratory"
        title="Counterfactual bias audit"
        description="Review the resume and job match selected for a fairness evaluation."
      />

      <div className="flex items-start gap-3 rounded-xl border border-border bg-muted/40 p-4 text-sm leading-relaxed text-foreground">
        <Info className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        <p>Fairness audits are experimental measurements, not proof that a model is universally fair or unbiased.</p>
      </div>

      <Panel title="A · Resume under review" description="The analysis currently selected for the fairness lab.">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted">
            <FileText className="size-5 text-foreground" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="break-words text-sm font-medium text-foreground">{result.resumeFileName}</p>
            <p className="break-words text-xs text-muted-foreground">{result.jobTitle} · {result.company}</p>
          </div>
        </div>
      </Panel>
    </div>
  )
}
