'use client'

import { useSearchParams } from 'next/navigation'
import { FileText } from 'lucide-react'
import { Skeleton } from '@/components/ui/skeleton'
import { DemoBadge } from '@/components/shared/demo-badge'
import { EmptyState, PageHeader, Panel } from '@/components/shared/page-header'
import { useResult } from '@/hooks/use-fairmatch'

export function FairnessLab() {
  const resultId = useSearchParams().get('result') ?? 'latest'
  const { data: baseline, isLoading: isBaselineLoading } = useResult(resultId)

  if (isBaselineLoading) return <Skeleton className="h-96 rounded-xl" />

  if (!baseline) {
    return (
      <EmptyState
        icon={FileText}
        title="No baseline analysis yet"
        description="Run an analysis in this account first. Sample baseline results aren’t added to non-demo accounts."
      />
    )
  }

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        eyebrow="Fairness laboratory"
        title="Counterfactual fairness audit"
        description="Change one protected cue at a time, keep every qualification identical, and measure how much the score moves."
        actions={<DemoBadge label="Research diagnostic" />}
      />

      <div className="max-w-md">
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
        </Panel>
      </div>
    </div>
  )
}
