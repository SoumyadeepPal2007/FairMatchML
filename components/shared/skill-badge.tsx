import { Check, Minus } from 'lucide-react'
import type { SkillRequirement } from '@/types'
import { cn } from '@/lib/utils'

interface SkillBadgeProps {
  name: string
  status: 'matched' | 'missing' | 'neutral'
  requirement?: SkillRequirement
  className?: string
}

export function SkillBadge({ name, status, requirement, className }: SkillBadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-[0.8125rem] font-medium leading-none',
        status === 'matched' && 'border-sage/25 bg-sage-soft text-sage',
        status === 'missing' && 'border-brass/30 bg-brass-soft text-brass',
        status === 'neutral' && 'border-border bg-muted text-foreground',
        className,
      )}
    >
      {status === 'matched' && <Check className="size-3.5" aria-hidden="true" />}
      {status === 'missing' && <Minus className="size-3.5" aria-hidden="true" />}
      {name}
      {requirement && (
        <span className="ml-0.5 text-[0.625rem] font-semibold tracking-wider uppercase opacity-70">
          {requirement === 'required' ? 'Req' : 'Pref'}
        </span>
      )}
      <span className="sr-only">{status === 'matched' ? ', matched' : status === 'missing' ? ', missing' : ''}</span>
    </span>
  )
}
