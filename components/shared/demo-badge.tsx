import { FlaskConical } from 'lucide-react'
import { cn } from '@/lib/utils'

export function DemoBadge({ label = 'Illustrative demo data', className }: { label?: string; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border border-brass/30 bg-brass-soft px-2.5 py-0.5 text-xs font-medium text-brass',
        className,
      )}
    >
      <FlaskConical className="size-3" aria-hidden="true" />
      {label}
    </span>
  )
}
