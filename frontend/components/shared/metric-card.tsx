import type { LucideIcon } from 'lucide-react'
import { ArrowUpRight, ArrowDownRight } from 'lucide-react'
import { cn } from '@/lib/utils'

interface MetricCardProps {
  label: string
  value: string
  hint?: string
  delta?: number
  icon?: LucideIcon
  className?: string
  children?: React.ReactNode
}

export function MetricCard({ label, value, hint, delta, icon: Icon, className, children }: MetricCardProps) {
  return (
    <div className={cn('flex flex-col gap-3 rounded-xl border border-border bg-card p-5', className)}>
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-medium text-muted-foreground">{label}</p>
        {Icon && <Icon className="size-4 text-muted-foreground" aria-hidden="true" />}
      </div>
      <div className="flex items-baseline gap-2">
        <p className="tabular text-3xl font-semibold tracking-tight text-foreground">{value}</p>
        {typeof delta === 'number' && (
          <span
            className={cn(
              'inline-flex items-center gap-0.5 text-xs font-medium',
              delta >= 0 ? 'text-sage' : 'text-destructive',
            )}
          >
            {delta >= 0 ? <ArrowUpRight className="size-3" aria-hidden="true" /> : <ArrowDownRight className="size-3" aria-hidden="true" />}
            {delta >= 0 ? '+' : ''}
            {delta.toFixed(1)}%
          </span>
        )}
      </div>
      {hint && <p className="text-xs leading-relaxed text-muted-foreground">{hint}</p>}
      {children}
    </div>
  )
}
