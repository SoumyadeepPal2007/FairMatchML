'use client'

import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { useState } from 'react'
import { BookOpen, Code2, FileSearch, GraduationCap, Hammer } from 'lucide-react'
import { buttonVariants } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { Skeleton } from '@/components/ui/skeleton'
import { DemoBadge } from '@/components/shared/demo-badge'
import { EmptyState, PageHeader, Panel } from '@/components/shared/page-header'
import { SkillBadge } from '@/components/shared/skill-badge'
import { useResult, useSkillGaps } from '@/hooks/use-fairmatch'
import type { LearningRecommendation, MissingSkill } from '@/types'
import { cn } from '@/lib/utils'

const PRIORITY_META = {
  high: { label: 'High priority', className: 'bg-destructive/10 text-destructive', dot: 'bg-destructive' },
  medium: { label: 'Medium priority', className: 'bg-brass-soft text-foreground', dot: 'bg-brass' },
  low: { label: 'Low priority', className: 'bg-muted text-muted-foreground', dot: 'bg-muted-foreground' },
} as const

const FORMAT_ICON: Record<LearningRecommendation['format'], typeof BookOpen> = {
  course: GraduationCap,
  project: Hammer,
  reading: BookOpen,
  practice: Code2,
}

export function SkillGapView() {
  const id = useSearchParams().get('result') ?? 'latest'
  const { data: report, isLoading } = useSkillGaps(id)
  const { data: result } = useResult(report?.resultId ?? id)
  const [filter, setFilter] = useState<'all' | MissingSkill['priority']>('all')
  const [progress, setProgress] = useState<Record<string, number>>({})

  if (isLoading) return <Skeleton className="h-96 rounded-xl" />

  if (!report) {
    return (
      <EmptyState
        icon={FileSearch}
        title="No analysis to inspect"
        description="Run an analysis first — skill gaps are derived from a resume and job description pair."
        action={
          <Link href="/app/analyze" className={buttonVariants({ size: 'sm' })}>
            Analyze a resume
          </Link>
        }
      />
    )
  }

  const ranked = [...report.missing].sort((a, b) => b.importance - a.importance)
  const visible = filter === 'all' ? ranked : ranked.filter((m) => m.priority === filter)
  const required = result?.matchedSkills.filter((s) => s.requirement === 'required').length ?? 0
  const requiredTotal = required + report.missing.filter((m) => m.requirement === 'required').length
  const preferred = result?.matchedSkills.filter((s) => s.requirement === 'preferred').length ?? 0
  const preferredTotal = preferred + report.missing.filter((m) => m.requirement === 'preferred').length
  const progressOf = (r: LearningRecommendation) => progress[r.skill] ?? r.progress

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        eyebrow="Skill gap"
        title={result ? `Gaps for ${result.jobTitle}` : 'Skill-gap analysis'}
        description="Missing skills ranked by how prominently the job description emphasises them. Closing a gap improves alignment — it does not guarantee job readiness."
        actions={<DemoBadge label="Sample recommendations" />}
      />

      <div className="grid gap-4 md:grid-cols-3">
        <Panel title="Identified" description="Skills evidenced in the resume">
          <p className="font-mono text-3xl text-foreground">{report.identified.length}</p>
        </Panel>
        <Panel title="Required coverage" description={`${required} of ${requiredTotal} mandatory skills`}>
          <Progress value={requiredTotal ? (required / requiredTotal) * 100 : 0} aria-label="Required skill coverage" />
        </Panel>
        <Panel title="Preferred coverage" description={`${preferred} of ${preferredTotal} optional skills`}>
          <Progress value={preferredTotal ? (preferred / preferredTotal) * 100 : 0} aria-label="Preferred skill coverage" />
        </Panel>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <Panel
          title="Priority ranking"
          description="Importance reflects frequency and emphasis in the posting"
          bodyClassName="p-0"
          actions={
            <div className="flex gap-1 rounded-lg bg-muted p-1" role="group" aria-label="Filter by priority">
              {(['all', 'high', 'medium', 'low'] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  aria-pressed={filter === p}
                  onClick={() => setFilter(p)}
                  className={cn(
                    'rounded-md px-2.5 py-1 text-xs font-medium capitalize transition-colors',
                    filter === p ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  {p}
                </button>
              ))}
            </div>
          }
        >
          {visible.length ? (
            <ol className="divide-y divide-border">
              {visible.map((m) => {
                const meta = PRIORITY_META[m.priority]
                return (
                  <li key={m.name} className="flex flex-col gap-3 px-5 py-5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <span className="font-mono text-xs text-muted-foreground">#{ranked.indexOf(m) + 1}</span>
                        <span className="font-medium text-foreground">{m.name}</span>
                        <span className="annotation">{m.requirement}</span>
                      </div>
                      <span className={cn('inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium', meta.className)}>
                        <span className={cn('size-1.5 rounded-full', meta.dot)} aria-hidden="true" /> {meta.label}
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="annotation w-20">Importance</span>
                      <div className="h-1.5 flex-1 rounded-full bg-muted" aria-hidden="true">
                        <div className="h-full rounded-full bg-brass" style={{ width: `${m.importance * 100}%` }} />
                      </div>
                      <span className="w-10 text-right font-mono text-xs text-foreground">{m.importance.toFixed(2)}</span>
                    </div>
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      <span className="font-medium text-foreground">Why it matters: </span>
                      {m.rationale}
                    </p>
                  </li>
                )
              })}
            </ol>
          ) : (
            <p className="p-5 text-sm text-muted-foreground">No {filter} priority gaps.</p>
          )}
        </Panel>

        <div className="flex flex-col gap-6">
          <Panel title="Already identified">
            <div className="flex flex-wrap gap-2">
              {report.identified.map((s) => (
                <SkillBadge key={s} name={s} status="matched" />
              ))}
            </div>
          </Panel>

          <Panel title="Learning plan" description="Sample resources · update your progress">
            <ul className="flex flex-col gap-5">
              {report.recommendations.map((r) => {
                const Icon = FORMAT_ICON[r.format]
                const value = progressOf(r)
                return (
                  <li key={r.skill} className="flex flex-col gap-2">
                    <div className="flex items-start gap-3">
                      <div className="flex size-8 shrink-0 items-center justify-center rounded-md bg-muted">
                        <Icon className="size-4 text-foreground" aria-hidden="true" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-foreground">{r.resource}</p>
                        <p className="text-xs text-muted-foreground capitalize">
                          {r.skill} · {r.format} · {r.effort}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <Progress value={value} className="flex-1" aria-label={`${r.skill} learning progress`} />
                      <span className="w-10 text-right font-mono text-xs text-foreground">{value}%</span>
                      <button
                        type="button"
                        onClick={() => setProgress((p) => ({ ...p, [r.skill]: Math.min(100, value + 25) }))}
                        disabled={value >= 100}
                        className="rounded-md border border-border px-2 py-1 text-xs font-medium text-foreground hover:bg-muted disabled:opacity-40"
                      >
                        {value >= 100 ? 'Done' : '+25%'}
                      </button>
                    </div>
                  </li>
                )
              })}
              {!report.recommendations.length && <li className="text-sm text-muted-foreground">No gaps to plan for.</li>}
            </ul>
          </Panel>
        </div>
      </div>
    </div>
  )
}
