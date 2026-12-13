'use client'

import { Check, Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'

export const PROCESSING_STEPS = [
  'Parsing resume text',
  'Extracting skills & entities',
  'Encoding with TF-IDF and SBERT',
  'Scoring hybrid similarity',
  'Generating explanations',
]

export function ProcessingState({ step }: { step: number }) {
  return (
    <div role="status" aria-live="polite" className="flex flex-col gap-6 rounded-xl border border-border bg-card p-6 md:p-8">
      <div className="flex flex-col gap-1">
        <p className="annotation">Analysis in progress</p>
        <h2 className="text-lg font-semibold text-foreground">Matching resume to role…</h2>
        <p className="text-sm text-muted-foreground">Simulated pipeline · this takes a few seconds.</p>
      </div>
      <ol className="flex flex-col gap-3">
        {PROCESSING_STEPS.map((label, i) => {
          const done = i < step
          const active = i === step
          return (
            <li key={label} className="flex items-center gap-3 text-sm">
              <span
                className={cn(
                  'flex size-6 items-center justify-center rounded-full border',
                  done && 'border-sage bg-sage text-ivory',
                  active && 'border-brass text-brass',
                  !done && !active && 'border-border text-muted-foreground',
                )}
              >
                {done ? <Check className="size-3.5" aria-hidden="true" /> : active ? <Loader2 className="size-3.5 animate-spin" aria-hidden="true" /> : <span className="font-mono text-[0.625rem]">{i + 1}</span>}
              </span>
              <span className={cn(done || active ? 'text-foreground' : 'text-muted-foreground')}>{label}</span>
            </li>
          )
        })}
      </ol>
      <div className="h-1 overflow-hidden rounded-full bg-muted">
        <div className="h-full rounded-full bg-sage transition-all duration-500" style={{ width: `${(step / PROCESSING_STEPS.length) * 100}%` }} />
      </div>
    </div>
  )
}
