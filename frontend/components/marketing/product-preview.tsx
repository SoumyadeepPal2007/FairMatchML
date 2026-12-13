import { BarChart3, FileSearch, FlaskConical, GitCompareArrows, History, LayoutGrid, Target } from 'lucide-react'
import { MatchScore } from '@/components/shared/match-score'
import { SkillBadge } from '@/components/shared/skill-badge'

const NAV = [
  { icon: LayoutGrid, label: 'Overview' },
  { icon: FileSearch, label: 'Analyze Resume', active: true },
  { icon: Target, label: 'Skill Gap' },
  { icon: FlaskConical, label: 'Fairness Lab' },
  { icon: GitCompareArrows, label: 'Models' },
  { icon: History, label: 'History' },
]

const MODELS = [
  { label: 'TF-IDF', score: 66.9 },
  { label: 'Sentence-BERT', score: 81.2 },
  { label: 'Hybrid', score: 78.4 },
]

/** Static, decorative replica of the results screen for the landing page. */
export function ProductPreview() {
  return (
    <div className="relative mx-auto max-w-6xl px-5 md:px-8">
      <figure
        aria-label="Preview of the FairMatchML results interface showing an illustrative 78.4 percent match"
        className="overflow-hidden rounded-2xl border border-border bg-card shadow-[0_40px_80px_-40px_rgb(16_28_44/0.35)]"
      >
        <div className="flex">
          <aside className="hidden w-52 shrink-0 flex-col gap-1 bg-sidebar p-4 text-sidebar-foreground md:flex">
            <p className="mb-4 text-sm font-semibold tracking-[0.16em] uppercase">
              FairMatch<span className="font-serif text-base tracking-normal normal-case italic text-sidebar-primary">ml</span>
            </p>
            <p className="mb-1 text-[0.625rem] tracking-[0.18em] text-sidebar-muted uppercase">General</p>
            {NAV.map(({ icon: Icon, label, active }) => (
              <span
                key={label}
                className={`flex items-center gap-2.5 rounded-md px-2.5 py-2 text-xs ${active ? 'bg-sidebar-accent text-sidebar-accent-foreground' : 'text-sidebar-foreground/70'}`}
              >
                <Icon className="size-3.5" aria-hidden="true" />
                {label}
              </span>
            ))}
          </aside>
          <div className="flex min-w-0 flex-1 flex-col gap-4 bg-background p-4 md:p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[0.625rem] tracking-[0.18em] text-muted-foreground uppercase">Result · FM-1001</p>
                <p className="text-sm font-semibold text-foreground md:text-base">Senior Data Scientist — Northwind Analytics</p>
              </div>
              <span className="hidden rounded-full border border-brass/30 bg-brass-soft px-2 py-0.5 text-[0.625rem] font-medium text-brass sm:inline">
                Illustrative
              </span>
            </div>
            <div className="grid gap-4 md:grid-cols-[auto_1fr]">
              <div className="flex items-center justify-center rounded-xl border border-border bg-card p-4">
                <MatchScore score={78.4} size={168} stroke={10} />
              </div>
              <div className="flex flex-col gap-4">
                <div className="grid grid-cols-3 gap-3">
                  {MODELS.map((m) => (
                    <div key={m.label} className="rounded-lg border border-border bg-card p-3">
                      <p className="truncate text-[0.6875rem] text-muted-foreground">{m.label}</p>
                      <p className="tabular text-lg font-semibold text-foreground md:text-xl">{m.score}%</p>
                      <div className="mt-2 h-1 rounded-full bg-muted">
                        <div className="h-1 rounded-full bg-sage" style={{ width: `${m.score}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
                <div className="flex flex-col gap-2.5 rounded-lg border border-border bg-card p-3">
                  <p className="flex items-center gap-1.5 text-xs font-medium text-foreground">
                    <BarChart3 className="size-3.5 text-muted-foreground" aria-hidden="true" /> Skills
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    <SkillBadge name="Python" status="matched" />
                    <SkillBadge name="SQL" status="matched" />
                    <SkillBadge name="scikit-learn" status="matched" />
                    <SkillBadge name="A/B Testing" status="matched" />
                    <SkillBadge name="Docker" status="missing" />
                    <SkillBadge name="AWS" status="missing" />
                  </div>
                </div>
              </div>
            </div>
            <div className="rounded-lg border border-border bg-card p-3">
              <p className="text-[0.625rem] tracking-[0.18em] text-muted-foreground uppercase">Evidence · Python</p>
              <p className="mt-1 text-xs leading-relaxed text-foreground md:text-sm">
                {'“Built churn prediction models in Python and scikit-learn that reduced voluntary cancellations by 9%.”'}
              </p>
            </div>
          </div>
        </div>
      </figure>
    </div>
  )
}
