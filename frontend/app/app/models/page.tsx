'use client'

import { Skeleton } from '@/components/ui/skeleton'
import { ModelComparisonChart } from '@/components/charts/model-comparison-chart'
import { DemoBadge } from '@/components/shared/demo-badge'
import { PageHeader, Panel } from '@/components/shared/page-header'
import { useModelMetrics } from '@/hooks/use-fairmatch'
import type { ModelMetrics } from '@/types'
import { cn } from '@/lib/utils'

const COLUMNS: { key: keyof ModelMetrics; label: string; hint: string }[] = [
  { key: 'spearman', label: 'Spearman ρ', hint: 'Rank correlation with human relevance labels' },
  { key: 'ndcg5', label: 'NDCG@5', hint: 'Ranking quality of the top five candidates' },
  { key: 'precision', label: 'Precision', hint: 'Share of extracted skills that are correct' },
  { key: 'recall', label: 'Recall', hint: 'Share of true skills that were extracted' },
  { key: 'f1', label: 'F1', hint: 'Harmonic mean of precision and recall' },
]

export default function ModelsPage() {
  const { data: metrics, isLoading } = useModelMetrics()
  const best = (key: keyof ModelMetrics) => Math.max(...(metrics ?? []).map((m) => Number(m[key])))

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        eyebrow="Model comparison"
        title="Lexical, semantic and hybrid"
        description="How three matching approaches trade transparency, semantic understanding and speed."
        actions={<DemoBadge label="Illustrative metrics" />}
      />

      <div className="grid gap-4 md:grid-cols-3">
        {isLoading
          ? Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-40 rounded-xl" />)
          : metrics?.map((m) => (
              <article key={m.model} className={cn('flex flex-col gap-3 rounded-xl border bg-card p-5', m.model === 'hybrid' ? 'border-sage/60' : 'border-border')}>
                <div className="flex items-center justify-between">
                  <h2 className="font-semibold text-foreground">{m.label}</h2>
                  {m.model === 'hybrid' && <span className="annotation text-sage">Recommended</span>}
                </div>
                <p className="text-sm leading-relaxed text-muted-foreground">{m.description}</p>
                <dl className="mt-auto flex gap-6 border-t border-border pt-3 text-sm">
                  <div>
                    <dt className="annotation">F1</dt>
                    <dd className="font-mono text-foreground">{m.f1.toFixed(2)}</dd>
                  </div>
                  <div>
                    <dt className="annotation">Latency</dt>
                    <dd className="font-mono text-foreground">{m.latencyMs} ms</dd>
                  </div>
                </dl>
              </article>
            ))}
      </div>

      <Panel title="Metric comparison" description="Higher is better on every metric shown">
        {metrics ? <ModelComparisonChart metrics={metrics} height={320} /> : <Skeleton className="h-80" />}
      </Panel>

      <Panel title="Evaluation table" bodyClassName="p-0">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <caption className="sr-only">Model evaluation metrics</caption>
            <thead>
              <tr className="border-b border-border bg-muted/50 text-left">
                <th scope="col" className="px-5 py-3 font-medium text-muted-foreground">Model</th>
                {COLUMNS.map((c) => (
                  <th key={c.key} scope="col" title={c.hint} className="px-5 py-3 text-right font-medium text-muted-foreground">
                    {c.label}
                  </th>
                ))}
                <th scope="col" className="px-5 py-3 text-right font-medium text-muted-foreground">Latency</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {metrics?.map((m) => (
                <tr key={m.model}>
                  <th scope="row" className="px-5 py-3.5 text-left font-medium text-foreground">{m.label}</th>
                  {COLUMNS.map((c) => {
                    const v = Number(m[c.key])
                    return (
                      <td key={c.key} className={cn('px-5 py-3.5 text-right font-mono', v === best(c.key) ? 'font-semibold text-sage' : 'text-foreground')}>
                        {v.toFixed(2)}
                      </td>
                    )
                  })}
                  <td className="px-5 py-3.5 text-right font-mono text-foreground">{m.latencyMs} ms</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <div className="grid gap-6 md:grid-cols-2">
        <Panel title="Metric glossary">
          <dl className="flex flex-col gap-3 text-sm">
            {COLUMNS.map((c) => (
              <div key={c.key} className="grid grid-cols-[100px_1fr] gap-3">
                <dt className="font-medium text-foreground">{c.label}</dt>
                <dd className="leading-relaxed text-muted-foreground">{c.hint}</dd>
              </div>
            ))}
          </dl>
        </Panel>
        <Panel title="Reading these numbers">
          <p className="text-sm leading-relaxed text-muted-foreground">
            These values are placeholders designed to illustrate the dashboard. Real evaluation requires a labelled benchmark of resume–job pairs,
            and model rankings can change across domains. Higher accuracy does not imply lower bias — check the Fairness Lab separately.
          </p>
        </Panel>
      </div>
    </div>
  )
}
