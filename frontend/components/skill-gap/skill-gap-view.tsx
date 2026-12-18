'use client'

import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { useState } from 'react'
 v0/fairmatch-refinement
import { CheckCircle2, FileSearch, Loader2, RefreshCw, Sparkles } from 'lucide-react'

import { BookOpen, Calendar, Code2, FileSearch, GraduationCap, Hammer, Sparkles } from 'lucide-react'
 main
import { Button, buttonVariants } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { Skeleton } from '@/components/ui/skeleton'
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

type RoadmapWeek = {
  week: number
  skills: MissingSkill[]
  resource: string
  activity: string
}

function createRoadmap(missing: MissingSkill[], recommendations: LearningRecommendation[]): RoadmapWeek[] {
  const ranked = [...missing].sort((a, b) => b.importance - a.importance)
  const weeks = Math.max(4, Math.ceil(ranked.length / 2))
  return Array.from({ length: weeks }, (_, index) => {
    const skills = ranked.slice(index * 2, index * 2 + 2)
    const resources = skills
      .map((skill) => recommendations.find((item) => item.skill.toLowerCase() === skill.name.toLowerCase()))
      .filter((item): item is LearningRecommendation => Boolean(item))
    return {
      week: index + 1,
      skills,
      resource: resources.map((item) => item.resource).join(' · ') || 'Use a trusted course, documentation, or guided practice for these skills.',
      activity: resources.map((item) => `${item.format} (${item.effort})`).join(' · ') || 'Study a focused example, then practise the skill in a small exercise.',
    }
  })
}

export function SkillGapView() {
  const id = useSearchParams().get('result') ?? 'latest'
  const { data: report, isLoading } = useSkillGaps(id)
  const { data: result } = useResult(report?.resultId ?? id)
  const [filter, setFilter] = useState<'all' | MissingSkill['priority']>('all')
 v0/fairmatch-refinement
  const [roadmap, setRoadmap] = useState<RoadmapWeek[] | null>(null)
  const [isGenerating, setIsGenerating] = useState(false)
  const [roadmapError, setRoadmapError] = useState('')

  const [progress, setProgress] = useState<Record<string, number>>({})
  const [roadmapGenerated, setRoadmapGenerated] = useState(false)
 main

  if (isLoading) return <Skeleton className="h-96 rounded-xl" />

  if (!report) {
    return (
      <EmptyState
        icon={FileSearch}
        title="No analysis to inspect"
        description="Run an analysis first — skill gaps are derived from a resume and job description pair."
        action={<Link href="/app/analyze" className={buttonVariants({ size: 'sm' })}>Analyze a resume</Link>}
      />
    )
  }

  const currentReport = report
  const ranked = [...report.missing].sort((a, b) => b.importance - a.importance)
  const visible = filter === 'all' ? ranked : ranked.filter((m) => m.priority === filter)
  const required = result?.matchedSkills.filter((s) => s.requirement === 'required').length ?? 0
  const requiredTotal = required + report.missing.filter((m) => m.requirement === 'required').length
  const preferred = result?.matchedSkills.filter((s) => s.requirement === 'preferred').length ?? 0
  const preferredTotal = preferred + report.missing.filter((m) => m.requirement === 'preferred').length

  async function generateRoadmap() {
    setIsGenerating(true)
    setRoadmapError('')
    try {
      const generated = createRoadmap(currentReport.missing, currentReport.recommendations)
      await new Promise<void>((resolve) => window.requestAnimationFrame(() => resolve()))
      setRoadmap(generated)
    } catch {
      setRoadmapError('The learning plan could not be generated. Please try again.')
    } finally {
      setIsGenerating(false)
    }
  }

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        eyebrow="Skill gap"
        title={result ? `Gaps for ${result.jobTitle}` : 'Skill-gap analysis'}
        description="Missing skills ranked by how prominently the job description emphasises them. Closing a gap improves alignment — it does not guarantee job readiness."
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

      <div className="grid min-w-0 gap-6 xl:grid-cols-[1.4fr_1fr]">
        <Panel
          title="Priority ranking"
          description="Importance reflects frequency and emphasis in the posting"
          bodyClassName="min-w-0 overflow-hidden p-0"
          actions={
            <div className="flex max-w-full gap-1 overflow-x-auto rounded-lg bg-muted p-1" role="group" aria-label="Filter by priority">
              {(['all', 'high', 'medium', 'low'] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  aria-pressed={filter === p}
                  onClick={() => setFilter(p)}
                  className={cn('shrink-0 rounded-md px-2.5 py-1 text-xs font-medium capitalize transition-colors', filter === p ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground')}
                >
                  {p}
                </button>
              ))}
            </div>
          }
        >
          {visible.length ? (
            <ol className="min-w-0 divide-y divide-border">
              {visible.map((m) => {
                const meta = PRIORITY_META[m.priority]
                return (
                  <li key={m.name} className="flex min-w-0 flex-col gap-3 px-4 py-5 sm:px-5">
                    <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
                      <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
                        <span className="font-mono text-xs text-muted-foreground">#{ranked.indexOf(m) + 1}</span>
                        <span className="break-words font-medium text-foreground">{m.name}</span>
                        <span className="annotation">{m.requirement}</span>
                      </div>
                      <span className={cn('inline-flex max-w-full shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium', meta.className)}>
                        <span className={cn('size-1.5 rounded-full', meta.dot)} aria-hidden="true" /> {meta.label}
                      </span>
                    </div>
 v0/fairmatch-refinement
                    <div className="flex min-w-0 flex-col gap-1.5">
                      <div className="h-2 w-full overflow-hidden rounded-full bg-muted" role="img" aria-label={`${m.name} importance ${Math.round(m.importance * 100)} percent`}>
                        <div className="h-full max-w-full rounded-full bg-brass" style={{ width: `${Math.max(0, Math.min(100, m.importance * 100))}%` }} />
                      </div>
                      <p className="text-right font-mono text-xs text-muted-foreground">Importance: {Math.round(Math.max(0, Math.min(1, m.importance)) * 100)}%</p>

                    <div className="flex flex-col gap-1.5">
                      <span className="annotation">Importance</span>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-muted" aria-hidden="true">
                        <div
                          className="h-full rounded-full bg-brass transition-all"
                          style={{ width: `${Math.min(100, Math.max(0, m.importance * 100))}%` }}
                        />
                      </div>
                      <div className="flex justify-end">
                        <span className="font-mono text-xs text-muted-foreground">
                          {Math.round(Math.min(100, Math.max(0, m.importance * 100)))}%
                        </span>
                      </div>
 main
                    </div>
                    <p className="break-words text-sm leading-relaxed text-muted-foreground">
                      <span className="font-medium text-foreground">Why it matters: </span>{m.rationale}
                    </p>
                  </li>
                )
              })}
            </ol>
          ) : <p className="p-5 text-sm text-muted-foreground">No {filter} priority gaps.</p>}
        </Panel>

        <div className="flex min-w-0 flex-col gap-6">
          <Panel title="Already identified">
            <div className="flex flex-wrap gap-2">
              {report.identified.map((skill) => <SkillBadge key={skill} name={skill} status="matched" />)}
            </div>
          </Panel>

 v0/fairmatch-refinement
          <Panel title="Learning plan" description="Build a focused plan from the skills this role asks for.">
            {!roadmap ? (
              <div className="flex flex-col items-start gap-4">
                <p className="text-sm leading-relaxed text-muted-foreground">
                  Generate a week-by-week plan using this analysis&apos;s missing skills, their importance, and the available learning recommendations. No progress is assumed or saved.
                </p>
                <Button type="button" onClick={generateRoadmap} disabled={isGenerating} className="gap-2">
                  {isGenerating ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <Sparkles className="size-4" aria-hidden="true" />}
                  {isGenerating ? 'Generating plan…' : roadmapError ? 'Retry roadmap' : 'Generate Roadmap'}
                </Button>
                {roadmapError && <p className="text-sm text-destructive" role="alert">{roadmapError}</p>}
              </div>
            ) : roadmap.length ? (
              <ol className="relative flex flex-col gap-4 before:absolute before:bottom-5 before:left-[15px] before:top-5 before:w-px before:bg-border">
                {roadmap.map((week) => {
                  const highestPriority = week.skills.reduce<MissingSkill['priority']>((priority, skill) => {
                    const order = { high: 3, medium: 2, low: 1 }
                    return order[skill.priority] > order[priority] ? skill.priority : priority
                  }, 'low')
                  const meta = week.skills.length ? PRIORITY_META[highestPriority] : null
                  return (
                    <li key={week.week} className="relative min-w-0 pl-10">
                      <span className="absolute left-1 top-4 flex size-6 items-center justify-center rounded-full border border-border bg-background font-mono text-[11px] text-muted-foreground" aria-hidden="true">
                        {week.week}
                      </span>
                      <article className="min-w-0 rounded-lg border border-border bg-card p-4 transition-colors hover:border-foreground/20">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <h3 className="font-semibold text-foreground">Week {week.week}</h3>
                            <p className="text-xs text-muted-foreground">Suggested duration: 4–6 hours</p>
                          </div>
                          {meta ? (
                            <span className={cn('rounded-full px-2.5 py-1 text-xs font-medium', meta.className)}>{meta.label}</span>
                          ) : (
                            <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground">Role review</span>
                          )}
                        </div>
                        {week.skills.length ? (
                          <>
                            <div className="mt-3 flex flex-wrap gap-2">
                              {week.skills.map((skill) => <SkillBadge key={skill.name} name={skill.name} status="missing" requirement={skill.requirement} />)}
                            </div>
                            <div className="mt-4 flex flex-col gap-3 text-sm leading-relaxed">
                              <p><span className="font-medium text-foreground">Objectives: </span><span className="text-muted-foreground">Build core understanding of {week.skills.map((skill) => skill.name).join(' and ')} and practise applying it to tasks relevant to {result?.jobTitle ?? 'this role'}.</span></p>
                              <p><span className="font-medium text-foreground">Resources & activities: </span><span className="text-muted-foreground">{week.resource} · {week.activity}</span></p>
                              <p><span className="font-medium text-foreground">Practical assignment: </span><span className="text-muted-foreground">Complete a small role-relevant exercise that demonstrates {week.skills.map((skill) => skill.name).join(' and ')}; describe your approach and result.</span></p>
                              <p><span className="font-medium text-foreground">Expected outcome: </span><span className="text-muted-foreground">A finished practice artifact and clearer resume evidence for {week.skills.map((skill) => skill.name).join(' and ')}.</span></p>
                            </div>
                          </>
                        ) : (
                          <div className="mt-4 flex flex-col gap-3 text-sm leading-relaxed">
                            <p><span className="font-medium text-foreground">Skills: </span><span className="text-muted-foreground">No missing skills were identified for this posting.</span></p>
                            <p><span className="font-medium text-foreground">Objectives: </span><span className="text-muted-foreground">Review the strongest evidence for {result?.jobTitle ?? 'this role'} and make sure it is easy to find.</span></p>
                            <p><span className="font-medium text-foreground">Resources & activities: </span><span className="text-muted-foreground">Revisit the job description, then check your resume against its main responsibilities.</span></p>
                            <p><span className="font-medium text-foreground">Practical assignment: </span><span className="text-muted-foreground">Refine one role-related resume bullet to clearly describe your action and its real outcome.</span></p>
                            <p><span className="font-medium text-foreground">Expected outcome: </span><span className="text-muted-foreground">A clearer, more focused resume for this role.</span></p>
                          </div>
                        )}
                      </article>

          <Panel
            title="Learning roadmap"
            description="Week-wise plan tailored to your missing skills"
            actions={
              roadmapGenerated && report.recommendations.length > 0 ? (
                <span className="annotation text-brass">{report.recommendations.length} weeks</span>
              ) : undefined
            }
          >
            {!report.recommendations.length ? (
              <p className="text-sm text-muted-foreground">No gaps to plan for.</p>
            ) : !roadmapGenerated ? (
              <div className="flex flex-col items-start gap-4 rounded-xl border border-dashed border-border bg-muted/40 p-5">
                <div className="flex items-center gap-2.5 text-sm font-medium text-foreground">
                  <Sparkles className="size-4 text-brass" aria-hidden="true" />
                  <span>Ready to build your week-wise learning plan</span>
                </div>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  Generate a structured, week-by-week roadmap covering {report.recommendations.length} priority{' '}
                  {report.recommendations.length === 1 ? 'skill' : 'skills'} with estimated effort and progress tracking.
                </p>
                <Button type="button" onClick={() => setRoadmapGenerated(true)} size="sm">
                  <Calendar className="mr-2 size-4" aria-hidden="true" />
                  Generate Roadmap
                </Button>
              </div>
            ) : (
              <ol className="relative flex flex-col gap-4 border-l border-border pl-5">
                {report.recommendations.map((r, index) => {
                  const Icon = FORMAT_ICON[r.format]
                  const value = progressOf(r)
                  return (
                    <li key={r.skill} className="relative rounded-xl border border-border bg-background/60 p-4 transition-colors hover:border-foreground/20">
                      <span
                        className={cn(
                          'absolute -left-[25px] top-5 size-2.5 rounded-full ring-4 ring-card',
                          value >= 100 ? 'bg-sage' : 'bg-brass',
                        )}
                        aria-hidden="true"
                      />
                      <div className="flex flex-col gap-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-0.5 font-mono text-xs font-medium text-foreground">
                            Week {index + 1}
                          </span>
                          <span className="text-xs text-muted-foreground capitalize">
                            {r.format} · {r.effort}
                          </span>
                        </div>
                        <div className="flex items-start gap-3">
                          <div className="flex size-8 shrink-0 items-center justify-center rounded-md bg-muted">
                            <Icon className="size-4 text-foreground" aria-hidden="true" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-medium text-foreground">{r.resource}</p>
                            <p className="text-xs text-muted-foreground">{r.skill}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3 pt-1">
                          <Progress value={value} className="flex-1" aria-label={`${r.skill} learning progress`} />
                          <span className="w-10 text-right font-mono text-xs text-foreground">{value}%</span>
                          <button
                            type="button"
                            onClick={() => setProgress((p) => ({ ...p, [r.skill]: Math.min(100, value + 25) }))}
                            disabled={value >= 100}
                            className="rounded-md border border-border px-2.5 py-1 text-xs font-medium text-foreground hover:bg-muted disabled:opacity-40"
                          >
                            {value >= 100 ? 'Done' : '+25%'}
                          </button>
                        </div>
                      </div>
main
                    </li>
                  )
                })}
              </ol>
 v0/fairmatch-refinement
            ) : (
              <div className="flex flex-col gap-3 rounded-lg bg-muted/50 p-4">
                <div className="flex items-center gap-2 font-medium text-foreground"><CheckCircle2 className="size-4 text-sage" /> No missing skills found</div>
                <p className="text-sm leading-relaxed text-muted-foreground">This analysis did not identify skill gaps. Use the four-week review plan to strengthen and clearly present relevant evidence.</p>
                <Button variant="outline" size="sm" className="w-fit gap-2" onClick={() => setRoadmap(null)}><RefreshCw className="size-4" /> Rebuild plan</Button>
              </div>
main
            )}
          </Panel>
        </div>
      </div>
    </div>
  )
}
