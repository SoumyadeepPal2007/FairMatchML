'use client'

import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ChartTooltip, axisProps } from '@/components/charts/chart-tooltip'

export function ScoreTrendChart({
  data,
  height = 220,
}: {
  data: { month: string; score: number }[]
  height?: number
}) {
  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 6, left: -22, bottom: 0 }}>
          <defs>
            <pattern id="trend-dots" width="5" height="5" patternUnits="userSpaceOnUse">
              <circle cx="1.5" cy="1.5" r="1" fill="var(--brass)" opacity="0.45" />
            </pattern>
          </defs>
          <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" />
          <XAxis dataKey="month" {...axisProps} />
          <YAxis domain={[50, 90]} tickCount={5} {...axisProps} />
          <Tooltip cursor={{ stroke: 'var(--muted-foreground)', strokeDasharray: '3 3' }} content={<ChartTooltip formatter={(v) => `${Number(v).toFixed(1)}%`} />} />
          <Area
            type="monotone"
            dataKey="score"
            name="Avg. match"
            stroke="var(--brass)"
            strokeWidth={2}
            fill="url(#trend-dots)"
            activeDot={{ r: 5, fill: 'var(--brass)', stroke: 'var(--card)', strokeWidth: 2 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}
