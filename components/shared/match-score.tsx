import { cn } from '@/lib/utils'
import { scoreLabel } from '@/lib/format'

interface MatchScoreProps {
  score: number
  size?: number
  stroke?: number
  label?: string
  className?: string
  showCaption?: boolean
}

/** Gauge arc spanning 270°, with drafting-style tick marks. */
export function MatchScore({ score, size = 200, stroke = 12, label = 'Match score', className, showCaption = true }: MatchScoreProps) {
  const clamped = Math.max(0, Math.min(100, score))
  const r = (size - stroke) / 2 - 8
  const cx = size / 2
  const circumference = 2 * Math.PI * r
  const arc = circumference * 0.75
  const filled = arc * (clamped / 100)
  const ticks = Array.from({ length: 11 }, (_, i) => i)

  return (
    <div className={cn('relative inline-flex flex-col items-center', className)} style={{ width: size }}>
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        role="img"
        aria-label={`${label}: ${clamped.toFixed(1)} percent`}
        className="-rotate-[225deg]"
      >
        <circle cx={cx} cy={cx} r={r} fill="none" stroke="var(--muted)" strokeWidth={stroke} strokeDasharray={`${arc} ${circumference}`} strokeLinecap="round" />
        <circle
          cx={cx}
          cy={cx}
          r={r}
          fill="none"
          stroke="var(--sage)"
          strokeWidth={stroke}
          strokeDasharray={`${filled} ${circumference}`}
          strokeLinecap="round"
          className="transition-[stroke-dasharray] duration-700 ease-out"
        />
        {ticks.map((i) => {
          const angle = (i / 10) * 270 * (Math.PI / 180)
          const inner = r + stroke / 2 + 3
          const outer = inner + (i % 5 === 0 ? 6 : 3)
          return (
            <line
              key={i}
              x1={cx + inner * Math.cos(angle)}
              y1={cx + inner * Math.sin(angle)}
              x2={cx + outer * Math.cos(angle)}
              y2={cx + outer * Math.sin(angle)}
              stroke="var(--muted-foreground)"
              strokeOpacity={0.5}
              strokeWidth={1}
            />
          )
        })}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center" aria-hidden="true">
        <span className="annotation">{label}</span>
        <span className="tabular font-serif text-[length:var(--score-size)] leading-none text-foreground" style={{ ['--score-size' as string]: `${size * 0.26}px` }}>
          {clamped.toFixed(1)}
          <span className="text-[0.45em] text-muted-foreground">%</span>
        </span>
        {showCaption && <span className="mt-1 text-xs font-medium text-sage">{scoreLabel(clamped)}</span>}
      </div>
    </div>
  )
}
