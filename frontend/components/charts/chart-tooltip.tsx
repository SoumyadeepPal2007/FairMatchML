'use client'

interface TooltipPayloadItem {
  name?: string | number
  value?: number | string
  color?: string
  dataKey?: string | number
}

export function ChartTooltip({
  active,
  payload,
  label,
  formatter = (v) => String(v),
}: {
  active?: boolean
  payload?: TooltipPayloadItem[]
  label?: string | number
  formatter?: (value: number | string, name?: string | number) => string
}) {
  if (!active || !payload?.length) return null
  return (
    <div className="min-w-32 rounded-md bg-navy px-3 py-2 text-xs text-ivory shadow-lg">
      {label !== undefined && <p className="mb-1 text-[0.6875rem] text-ivory/60">{label}</p>}
      <div className="flex flex-col gap-1">
        {payload.map((item) => (
          <div key={String(item.dataKey ?? item.name)} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-ivory/80">
              <span className="size-2 rounded-full" style={{ background: item.color }} aria-hidden="true" />
              {item.name}
            </span>
            <span className="tabular font-semibold">{formatter(item.value ?? '', item.name)}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

export const axisProps = {
  stroke: 'var(--muted-foreground)',
  fontSize: 11,
  tickLine: false,
  axisLine: false,
} as const
