'use client'

import Link from 'next/link'
import { ArrowUpRight, FileSearch, Layers, Plus, Sparkles, Target } from 'lucide-react'
import { buttonVariants } from '@/components/ui/button'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Skeleton } from '@/components/ui/skeleton'
import { ScoreTrendChart } from '@/components/charts/score-trend-chart'
import { DemoBadge } from '@/components/shared/demo-badge'
import { MetricCard } from '@/components/shared/metric-card'
import { EmptyState, PageHeader, Panel } from '@/components/shared/page-header'
import { SkillBadge } from '@/components/shared/skill-badge'
import { useAuth } from '@/context/auth-context'
import { useDashboardStats, useResults } from '@/hooks/use-fairmatch'
import { isLiveApi } from '@/lib/api'
import { formatDate, MODEL_LABELS } from '@/lib/format'
import { cn } from '@/lib/utils'

export default function DashboardPage() {
  const { user, isDemoAccount } = useAuth()
  const { data: results, isLoading, error: resultsError } = useResults()
  const { data: dbStats, isLoading: isStatsLoading, error: statsError } = useDashboardStats()
  const firstName = user?.name.split(' ')[0] ?? 'there'

  const total = isLiveApi && dbStats ? dbStats.total_analyses : (results?.length ?? 0)
  const avg =
    isLiveApi && dbStats
      ? dbStats.average_match_score
      : total
        ? results!.reduce((s, r) => s + r.overallScore, 0) / total
        : 0
  const skills = new Set(results?.flatMap((r) => r.matchedSkills.map((m) => m.name)) ?? [])
  const skillsIdentifiedCount = isLiveApi && dbStats ? dbStats.skills_identified : skills.size
  const missingCounts = new Map<string, number>()
  results?.forEach((r) => r.missingSkills.forEach((m) => missingCounts.set(m.name, (missingCounts.get(m.name) ?? 0) + 1)))
  const topGaps = [...missingCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6)
  const openGapsCount = isLiveApi && dbStats ? dbStats.open_skill_gaps : missingCounts.size
  const latest = results?.[0]
  const trendData = (() => {
    const byMonth = new Map<string, { timestamp: number; scoreTotal: number; count: number }>()
    for (const result of results ?? []) {
      const date = new Date(result.createdAt)
      if (Number.isNaN(date.getTime())) continue
      const key = `${date.getFullYear()}-${String(date.getMonth()).padStart(2, '0')}`
      const current = byMonth.get(key) ?? { timestamp: date.getTime(), scoreTotal: 0, count: 0 }
      current.timestamp = Math.min(current.timestamp, date.getTime())
      current.scoreTotal += result.overallScore
      current.count += 1
      byMonth.set(key, current)
    }
    return [...byMonth.entries()]
      .sort((a, b) => a[1].timestamp - b[1].timestamp)
      .slice(-6)
      .map(([key, month]) => {
        const [year, monthIndex] = key.split('-').map(Number)
        return {
          month: new Date(year, monthIndex, 1).toLocaleDateString('en-US', { month: 'short' }),
          score: month.scoreTotal / month.count,
          analyses: month.count,
        }
      })
  })()

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        eyebrow="Overview"
        title={`Welcome back, ${firstName}`}
        description={isDemoAccount
          ? 'Explore sample analyses and insights. Demo data is kept separate from every personal account.'
          : 'Your account workspace shows only analyses and activity created in your account. Demo examples are not included.'}
        actions={
          <>
            {isDemoAccount && <DemoBadge />}
            <Link href="/app/analyze" className={cn(buttonVariants(), 'gap-1.5')}>
              <Plus className="size-4" aria-hidden="true" /> Quick analyze
            </Link>
          </>
        }
      />

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-32 rounded-xl" />
          ))}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <MetricCard label="Total analyses" value={String(total)} hint={isDemoAccount ? 'Demo examples' : 'This account only'} icon={FileSearch} />
          <MetricCard label="Average match" value={total ? `${avg.toFixed(1)}%` : '—'} hint={isDemoAccount ? 'Across demo analyses' : 'From your analyses'} icon={Target} />
          <MetricCard label="Skills identified" value={String(skills.size)} hint={isDemoAccount ? 'In demo examples' : 'Across your resumes'} icon={Layers} />
          <MetricCard label="Open skill gaps" value={String(missingCounts.size)} hint={isDemoAccount ? 'In demo examples' : 'In your analyses'} icon={Sparkles} />
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <Panel title="Match score trend" description={isDemoAccount ? 'Monthly average from sample analyses' : 'Monthly average from analyses in your account'}>
          {trendData.length ? (
            <ScoreTrendChart data={trendData} height={260} />
          ) : (
            <EmptyState icon={FileSearch} title="No trend yet" description="Your score trend will appear after your first analysis." />
          )}
        </Panel>

        <Panel title="Profile summary" description={isDemoAccount ? 'Demo profile · sample data only' : 'Personal account · your data only'}>
          <div className="flex flex-col gap-5">
            <div className="flex items-center gap-4">
              <Avatar className="size-12">
                {user?.avatarUrl && <AvatarImage src={user.avatarUrl} alt="" />}
                <AvatarFallback className="bg-navy font-medium text-ivory">{user?.initials ?? 'FM'}</AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <p className="truncate font-medium text-foreground">{user?.name}</p>
                <p className="truncate text-sm text-muted-foreground">{user?.role}</p>
              </div>
            </div>
            <dl className="grid grid-cols-2 gap-4 border-t border-border pt-5 text-sm">
              <div>
                <dt className="annotation">Member since</dt>
                <dd className="mt-1 text-foreground">{user ? formatDate(user.joinedAt) : '—'}</dd>
              </div>
              <div>
                <dt className="annotation">Latest score</dt>
                <dd className="mt-1 font-mono text-foreground">{latest ? `${latest.overallScore.toFixed(1)}%` : '—'}</dd>
              </div>
            </dl>
            <Link href="/app/profile" className="flex items-center gap-1 text-sm font-medium text-foreground underline-offset-4 hover:underline">
              Manage profile <ArrowUpRight className="size-3.5" aria-hidden="true" />
            </Link>
          </div>
        </Panel>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <Panel
          title="Recent analyses"
          bodyClassName="p-0"
          actions={
            <Link href="/app/history" className="text-sm font-medium text-muted-foreground hover:text-foreground">
              View all
            </Link>
          }
        >
          {isLoading ? (
            <div className="flex flex-col gap-3 p-5">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-14" />
              ))}
            </div>
          ) : !results?.length ? (
            <div className="p-5">
              <EmptyState
                icon={FileSearch}
                title="No analyses yet"
                description="Upload a resume and paste a job description to see your first explainable match."
                action={
                  <Link href="/app/analyze" className={buttonVariants({ size: 'sm' })}>
                    Analyze a resume
                  </Link>
                }
              />
            </div>
          ) : (
            <ul className="divide-y divide-border">
              {results.slice(0, 5).map((r) => (
                <li key={r.id}>
                  <Link href={`/app/results/${r.id}`} className="flex items-center gap-4 px-5 py-4 transition-colors hover:bg-muted/50">
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium text-foreground">{r.jobTitle}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {r.company} · {formatDate(r.createdAt)} · {MODEL_LABELS[r.primaryModel]}
                      </p>
                    </div>
                    <div className="hidden w-28 sm:block" aria-hidden="true">
                      <div className="h-1.5 rounded-full bg-muted">
                        <div className="h-full rounded-full bg-sage" style={{ width: `${r.overallScore}%` }} />
                      </div>
                    </div>
                    <span className="w-14 text-right font-mono text-sm text-foreground">{r.overallScore.toFixed(1)}%</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel
          title="Skill-gap overview"
          description="Most frequent missing skills"
          actions={
            <Link href="/app/skill-gap" className="text-sm font-medium text-muted-foreground hover:text-foreground">
              Details
            </Link>
          }
        >
          {topGaps.length ? (
            <ul className="flex flex-col gap-3">
              {topGaps.map(([name, count]) => (
                <li key={name} className="flex items-center justify-between gap-3">
                  <SkillBadge name={name} status="missing" />
                  <span className="font-mono text-xs text-muted-foreground">
                    {count} / {total}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">No gaps recorded yet.</p>
          )}
        </Panel>
      </div>

      <Panel title="Recent activity">
        <ol className="flex flex-col gap-4">
          {(results ?? []).slice(0, 4).map((r) => (
            <li key={r.id} className="flex gap-3 text-sm">
              <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-brass" aria-hidden="true" />
              <p className="leading-relaxed text-muted-foreground">
                Analyzed <span className="font-medium text-foreground">{r.resumeFileName}</span> against{' '}
                <span className="font-medium text-foreground">{r.jobTitle}</span> — {r.matchedSkills.length} skills matched,{' '}
                {r.missingSkills.length} gaps · <time dateTime={r.createdAt}>{formatDate(r.createdAt)}</time>
              </p>
            </li>
          ))}
          {!results?.length && !isLoading && <li className="text-sm text-muted-foreground">Activity will appear here.</li>}
        </ol>
      </Panel>
    </div>
  )
}
