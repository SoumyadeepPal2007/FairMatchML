'use client'

import Link from 'next/link'
import { ArrowRight, LineChart } from 'lucide-react'
import { buttonVariants } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { ScoreTrendChart } from '@/components/charts/score-trend-chart'
import { EmptyState, PageHeader, Panel } from '@/components/shared/page-header'
import { useHistory } from '@/hooks/use-fairmatch'
import { formatDate } from '@/lib/format'

export default function ResumeAnalyticsPage() {
  const { data: history, isLoading } = useHistory()

  if (isLoading) return <Skeleton className="h-96 rounded-xl" />

  if (!history || history.length === 0) {
    return (
      <EmptyState
        icon={LineChart}
        title="No stored analyses yet"
        description="Run a resume analysis first to track your score trends and improvement over time."
        action={
          <Link href="/app/analyze" className={buttonVariants({ size: 'sm' })}>
            Analyze a resume
          </Link>
        }
      />
    )
  }

  const scores = history.map((h) => h.score)
  const avgScore = scores.reduce((a, b) => a + b, 0) / scores.length
  const latestScore = scores[0] ?? 0
  const bestScore = Math.max(...scores)

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        eyebrow="Resume Analytics"
        title="Historical scores & progress"
        description="Tracked directly from your stored resume analyses. No synthetic or placeholder statistics."
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <Panel title="Total analyses">
          <p className="font-mono text-3xl text-foreground">{history.length}</p>
        </Panel>
        <Panel title="Latest match score">
          <p className="font-mono text-3xl text-foreground">{latestScore.toFixed(1)}%</p>
        </Panel>
        <Panel title="Average / Best">
          <p className="font-mono text-3xl text-foreground">
            {avgScore.toFixed(1)}% <span className="text-base text-muted-foreground">/ {bestScore.toFixed(1)}%</span>
          </p>
        </Panel>
      </div>

      <Panel title="Score trend" description="Match score progression across stored runs">
        <ScoreTrendChart
          data={[...history]
            .reverse()
            .map((entry) => ({ month: formatDate(entry.date), score: entry.score }))}
        />
      </Panel>

      <Panel title="Previous analysis results" description="Open any stored analysis to inspect full skill coverage">
        <ul className="divide-y divide-border">
          {history.map((entry) => (
            <li key={entry.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
              <div>
                <p className="font-medium text-foreground">{entry.jobTitle}</p>
                <p className="text-xs text-muted-foreground">
                  {entry.company} · {formatDate(entry.date)}
                </p>
              </div>
              <div className="flex items-center gap-4">
                <span className="font-mono text-sm text-foreground">{entry.score.toFixed(1)}%</span>
                <Link href={`/app/results/${entry.id}`} className="inline-flex items-center gap-1 text-xs font-medium text-brass hover:underline">
                  View <ArrowRight className="size-3.5" aria-hidden="true" />
                </Link>
              </div>
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  )
}
