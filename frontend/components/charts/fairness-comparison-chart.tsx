'use client'

import { Bar, BarChart, CartesianGrid, Cell, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { CounterfactualVariant } from '@/types'
import { ChartTooltip, axisProps } from '@/components/charts/chart-tooltip'

/** Paired difference per counterfactual variant (modified − original). */
export function FairnessComparisonChart({ variants, height = 300 }: { variants: CounterfactualVariant[]; height?: number }) {
  const data = variants.map((v) => ({ label: v.label, diff: Number((v.modified - v.original).toFixed(2)) }))
  const bound = Math.max(2, Math.ceil(Math.max(...data.map((d) => Math.abs(d.diff)))))

  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 4, right: 16, left: 8, bottom: 0 }}>
          <CartesianGrid horizontal={false} stroke="var(--border)" strokeDasharray="3 3" />
          <XAxis type="number" domain={[-bound, bound]} {...axisProps} tickFormatter={(v) => `${v > 0 ? '+' : ''}${v}`} />
          <YAxis type="category" dataKey="label" width={150} {...axisProps} interval={0} />
          <ReferenceLine x={0} stroke="var(--foreground)" strokeOpacity={0.5} />
          <Tooltip
            cursor={{ fill: 'var(--muted)', opacity: 0.6 }}
            content={<ChartTooltip formatter={(v) => `${Number(v) > 0 ? '+' : ''}${Number(v).toFixed(2)} pts`} />}
          />
          <Bar dataKey="diff" name="Score difference" radius={3} barSize={14}>
            {data.map((d) => (
              <Cell key={d.label} fill={d.diff >= 0 ? 'var(--chart-2)' : 'var(--chart-3)'} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

/** Strip/dot distribution of original vs modified scores. */
export function ScoreDistributionChart({ variants, height = 220 }: { variants: CounterfactualVariant[]; height?: number }) {
  const bins = new Map<number, { bin: string; original: number; modified: number }>()
  const all = variants.flatMap((v) => [v.original, v.modified])
  const min = Math.floor(Math.min(...all)) - 1
  const max = Math.ceil(Math.max(...all)) + 1
  for (let b = min; b <= max; b++) bins.set(b, { bin: b.toString(), original: 0, modified: 0 })
  variants.forEach((v) => {
    bins.get(Math.floor(v.original))!.original += 1
    bins.get(Math.floor(v.modified))!.modified += 1
  })
  const data = [...bins.values()]

  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} barGap={1} margin={{ top: 8, right: 4, left: -24, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 3" />
          <XAxis dataKey="bin" {...axisProps} />
          <YAxis allowDecimals={false} {...axisProps} />
          <Tooltip cursor={{ fill: 'var(--muted)', opacity: 0.6 }} content={<ChartTooltip />} />
          <Bar dataKey="original" name="Original" fill="var(--chart-1)" radius={[2, 2, 0, 0]} />
          <Bar dataKey="modified" name="Modified" fill="var(--chart-3)" radius={[2, 2, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
