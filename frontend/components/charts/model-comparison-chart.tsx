'use client'

import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { ModelMetrics } from '@/types'
import { ChartTooltip, axisProps } from '@/components/charts/chart-tooltip'

const METRIC_KEYS = [
  { key: 'spearman', label: 'Spearman ρ' },
  { key: 'ndcg5', label: 'NDCG@5' },
  { key: 'precision', label: 'Precision' },
  { key: 'recall', label: 'Recall' },
  { key: 'f1', label: 'F1' },
] as const

const COLORS = { tfidf: 'var(--chart-4)', sbert: 'var(--chart-3)', hybrid: 'var(--chart-2)' }

export function ModelComparisonChart({ metrics, height = 300 }: { metrics: ModelMetrics[]; height?: number }) {
  const data = METRIC_KEYS.map(({ key, label }) => ({
    metric: label,
    ...Object.fromEntries(metrics.map((m) => [m.model, m[key]])),
  }))

  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} barGap={3} barCategoryGap="22%" margin={{ top: 8, right: 4, left: -18, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 3" />
          <XAxis dataKey="metric" {...axisProps} />
          <YAxis domain={[0, 1]} tickCount={6} {...axisProps} />
          <Tooltip cursor={{ fill: 'var(--muted)', opacity: 0.6 }} content={<ChartTooltip formatter={(v) => Number(v).toFixed(2)} />} />
          <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12, paddingTop: 8 }} />
          {metrics.map((m) => (
            <Bar key={m.model} dataKey={m.model} name={m.label} fill={COLORS[m.model]} radius={[3, 3, 0, 0]} />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
