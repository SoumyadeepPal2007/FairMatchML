import Link from 'next/link'
import { cn } from '@/lib/utils'

export function Logo({ href = '/', className, tone = 'default' }: { href?: string; className?: string; tone?: 'default' | 'inverse' }) {
  return (
    <Link
      href={href}
      aria-label="FairMatchML home"
      className={cn(
        'inline-flex items-baseline gap-0.5 text-[1.0625rem] font-semibold tracking-[0.16em] uppercase',
        tone === 'inverse' ? 'text-sidebar-foreground' : 'text-foreground',
        className,
      )}
    >
      <span>FairMatch</span>
      <span className="font-serif text-[1.25rem] font-normal tracking-normal normal-case italic text-brass">ml</span>
    </Link>
  )
}
