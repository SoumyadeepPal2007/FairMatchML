'use client'

import Link from 'next/link'
import { use } from 'react'
import { AlertTriangle, ArrowRight, CheckCircle2, FileQuestion, Quote, RotateCcw, Target } from 'lucide-react'
import { buttonVariants } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { DemoBadge } from '@/components/shared/demo-badge'
import { MatchScore } from '@/components/shared/match-score'
import { EmptyState, PageHeader, Panel } from '@/components/shared/page-header'
import { SkillBadge } from '@/components/shared/skill-badge'
import { useResult } from '@/hooks/use-fairmatch'
import { categoryLabel, formatDate, MODEL_LABELS, scoreLabel } from '@/lib/format'
import { cn } from '@/lib/utils'

export default function ResultPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const { data: result, isLoading } = useResult(id)

  if (isLoading) {
    return (
      <div className="flex flex-col gap-6">
        <Skeleton className="h-16 w-2/3" />
        <div className="grid gap-6 lg:grid-cols-[1fr_1.4fr]">
          <Skeleton className="h-80 rounded-xl" />
          <Skeleton className="h-80 rounded-xl" />
        </div>
      </div>
    )
  }

  if (!result) {
    return (
      <EmptyState
        icon={FileQuestion}
        title="Result not found"
        description="This analysis isn't in the current session. Results reset when the page is refreshed."
        action={
          <Link href="/app/analyze" className={buttonVariants({ size: 'sm' })}>
            Run a new analysis
          </Link>
        }
      />
    )
  }

  const required = [...result.matchedSkills.filter((s) => s.requirement === 'required'), ...result.missingSkills.filter((s) => s.requirement === 'required')]
  const preferred = [...result.matchedSkills.filter((s) => s.requirement === 'preferred'), ...result.missingSkills.filter((s) => s.requirement === 'preferred')]
  const matchedNames = new Set(result.matchedSkills.map((s) => s.name))
  const matchedSkillNames = result.matchedSkills.map((skill) => skill.name)
  const requiredGaps = result.missingSkills.filter((skill) => skill.requirement === 'required').map((skill) => skill.name)
  const preferredGaps = result.missingSkills.filter((skill) => skill.requirement === 'preferred').map((skill) => skill.name)
  const strongestEvidence = result.matchedSkills
    .filter((skill) => skill.evidence.trim())
    .slice(0, 2)
    .map((skill) => `${skill.name}: “${skill.evidence}”`)
  const focusSkills = requiredGaps.length ? requiredGaps : matchedSkillNames.slice(0, 3)
  const focusRecommendation = focusSkills.length ? `evidence for ${focusSkills.join(', ')}` : 'your clearest role-related evidence'

  const summaryItems = [
    `Overall alignment: ${scoreLabel(result.overallScore)} (${result.overallScore.toFixed(1)}%). This score reflects text similarity between your resume and the ${result.jobTitle} role at ${result.company}.`,
    matchedSkillNames.length
      ? `Strong matches: your resume shows ${matchedSkillNames.join(', ')}.`
      : 'Strong matches: no listed job skills were clearly supported by the resume text.',
    strongestEvidence.length
      ? `Relevant experience and qualifications found in your resume: ${strongestEvidence.join(' ')}`
      : 'Relevant experience and qualifications: add clear examples of role-related work, training, or certifications so they can be assessed.',
    preferredGaps.length
      ? `Preferred skills not clearly shown: ${preferredGaps.join(', ')}. Add them only if you have genuine experience or training in them.`
      : 'Preferred skills: no preferred-skill gaps were identified from the available analysis.',
    requiredGaps.length
      ? `Improvement areas: the required skills ${requiredGaps.join(', ')} were not clearly evidenced. If you have related experience, make it easier to find.`
      : 'Improvement areas: no required-skill gaps were identified; make your strongest role-related evidence easy to scan.',
    `Resume suggestions for this role: align your headline with “${result.jobTitle},” place ${focusRecommendation} near the top, and describe real achievements with clear outcomes${preferredGaps.length ? `. Include ${preferredGaps.join(', ')} only if you have genuine experience or training in them` : ''}.`,
  ]

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        eyebrow={`Result · ${result.id.slice(0, 10)}`}
        title={result.jobTitle}
        description={`${result.company} · ${categoryLabel(result.jobCategory)} · ${result.resumeFileName} · ${formatDate(result.createdAt)}`}
        actions={<DemoBadge label="AI can make mistakes" />}
      />

      <div className="grid gap-6 lg:grid-cols-[1fr_1.4fr]">
        <Panel title="Overall match" description={`Primary model: ${MODEL_LABELS[result.primaryModel]}`}>
          <div className="flex flex-col items-center gap-4 py-2">
            <MatchScore score={result.overallScore} size={220} />
            <p className="text-center text-sm font-medium text-foreground">{scoreLabel(result.overallScore)}</p>
            <p className="max-w-xs text-center text-xs leading-relaxed text-muted-foreground">
              An illustrative similarity score between resume and job text. It is not a prediction of hiring outcomes.
            </p>
          </div>
        </Panel>

        <Panel title="Match Insights" description="Key strengths and priority gaps from your analysis">
          <div className="flex flex-col gap-6">
            <div className="flex flex-col gap-3">
              <h3 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">Strong Matches</h3>
              {result.matchedSkills.length > 0 ? (
                <ul className="flex flex-col gap-2.5">
                  {result.matchedSkills.slice(0, 4).map((skill) => (
                    <li key={skill.name} className="flex items-start gap-2.5 text-sm">
                      <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                      <div className="min-w-0">
                        <span className="font-medium text-foreground">{skill.name}</span>
                        <p className="text-xs leading-relaxed text-muted-foreground">
                          {skill.evidence?.trim()
                            ? `Evidenced in resume: “${skill.evidence.trim()}”`
                            : skill.explanation || `Matches ${skill.requirement} job requirement.`}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-muted-foreground">No matching skills were identified in this analysis.</p>
              )}
            </div>

            <div className="border-t border-border pt-5 flex flex-col gap-3">
              <h3 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">Areas to Improve</h3>
              {result.missingSkills.length > 0 ? (
                <ul className="flex flex-col gap-2.5">
                  {[...result.missingSkills]
                    .sort((a, b) => b.importance - a.importance)
                    .slice(0, 4)
                    .map((skill) => (
                      <li key={skill.name} className="flex items-start gap-2.5 text-sm">
                        <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                        <div className="min-w-0">
                          <span className="font-medium text-foreground">{skill.name}</span>
                          <p className="text-xs leading-relaxed text-muted-foreground">
                            {skill.rationale?.trim()
                              ? `${skill.rationale.trim()} — add concrete project or work examples if you have this experience.`
                              : `Consider highlighting ${skill.requirement} experience with ${skill.name} if applicable.`}
                          </p>
                        </div>
                      </li>
                    ))}
                </ul>
              ) : (
                <p className="text-xs text-muted-foreground">No missing-skill gaps were identified for this role.</p>
              )}
            </div>
          </div>
        </Panel>
      </div>

      <Tabs defaultValue="skills" className="flex flex-col gap-4">
        <TabsList className="w-full justify-start overflow-x-auto sm:w-fit">
          <TabsTrigger value="skills">Skills</TabsTrigger>
          <TabsTrigger value="requirements">Required vs preferred</TabsTrigger>
          <TabsTrigger value="evidence">Evidence ({result.matchedSkills.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="skills">
          <div className="grid gap-6 md:grid-cols-2">
            <Panel title={`Matched skills · ${result.matchedSkills.length}`} description="Found in the resume with supporting evidence">
              <div className="flex flex-wrap gap-2">
                {result.matchedSkills.map((s) => (
                  <SkillBadge key={s.name} name={s.name} status="matched" requirement={s.requirement} />
                ))}
              </div>
            </Panel>
            <Panel title={`Missing skills · ${result.missingSkills.length}`} description="Mentioned in the job, not evidenced in the resume">
              {result.missingSkills.length ? (
                <div className="flex flex-wrap gap-2">
                  {result.missingSkills.map((s) => (
                    <SkillBadge key={s.name} name={s.name} status="missing" requirement={s.requirement} />
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">No gaps detected for this posting.</p>
              )}
            </Panel>
          </div>
        </TabsContent>

        <TabsContent value="requirements">
          <div className="grid gap-6 md:grid-cols-2">
            {[
              { title: 'Required', note: 'Mandatory for the role', items: required },
              { title: 'Preferred', note: 'Optional · nice to have', items: preferred },
            ].map((group) => (
              <Panel key={group.title} title={group.title} description={group.note}>
                <ul className="flex flex-col divide-y divide-border">
                  {group.items.map((s) => (
                    <li key={s.name} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                      <span className="text-foreground">{s.name}</span>
                      <SkillBadge name={matchedNames.has(s.name) ? 'Matched' : 'Missing'} status={matchedNames.has(s.name) ? 'matched' : 'missing'} />
                    </li>
                  ))}
                  {!group.items.length && <li className="py-2.5 text-sm text-muted-foreground">None detected.</li>}
                </ul>
              </Panel>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="evidence">
          <Panel title="Evidence-based explanations" description="Why each matched skill counts" bodyClassName="p-0">
            <ul className="divide-y divide-border">
              {result.matchedSkills.map((s) => (
                <li key={s.name} className="grid gap-3 px-5 py-5 md:grid-cols-[180px_1fr_80px] md:items-start">
                  <div className="flex flex-col gap-1.5">
                    <span className="font-medium text-foreground">{s.name}</span>
                    <span className="annotation">{s.requirement}</span>
                  </div>
                  <div className="flex flex-col gap-2">
                    <blockquote className="flex gap-2 rounded-md bg-muted/60 p-3 text-sm leading-relaxed text-foreground">
                      <Quote className="mt-0.5 size-3.5 shrink-0 text-brass" aria-hidden="true" />
                      {s.evidence}
                    </blockquote>
                    <p className="text-sm leading-relaxed text-muted-foreground">{s.explanation}</p>
                  </div>
                  <span className="font-mono text-sm text-foreground md:text-right">
                    <span className="sr-only">Similarity </span>
                    {s.similarity.toFixed(2)}
                  </span>
                </li>
              ))}
            </ul>
          </Panel>
        </TabsContent>
      </Tabs>

      <div className="grid gap-3 sm:grid-cols-2">
        {[
          { href: `/app/skill-gap?result=${result.id}`, label: 'View Skill Gaps', icon: Target },
          { href: '/app/analyze', label: 'Analyze Another Resume', icon: RotateCcw },
        ].map(({ href, label, icon: Icon }) => (
          <Link
            key={label}
            href={href}
            className="group flex items-center justify-between gap-3 rounded-xl border border-border bg-card px-5 py-4 text-sm font-medium text-foreground transition-colors hover:border-foreground/25"
          >
            <span className="flex items-center gap-3">
              <Icon className="size-4 text-muted-foreground" aria-hidden="true" /> {label}
            </span>
            <ArrowRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
          </Link>
        ))}
      </div>

      <Panel
        title="Analysis summary"
        description={`Key takeaways for ${result.jobTitle} at ${result.company}`}
      >
        <ul className="flex flex-col gap-3 text-sm leading-relaxed text-foreground">
          <li className="flex items-start gap-2.5">
            <span className="mt-2 size-1.5 shrink-0 rounded-full bg-brass" aria-hidden="true" />
            <span>
              <strong className="font-medium">Overall alignment:</strong> {result.overallScore.toFixed(1)}% ({scoreLabel(result.overallScore)}) evaluated with {MODEL_LABELS[result.primaryModel]}.
            </span>
          </li>
          <li className="flex items-start gap-2.5">
            <span className="mt-2 size-1.5 shrink-0 rounded-full bg-brass" aria-hidden="true" />
            <span>
              <strong className="font-medium">Skill coverage:</strong> {result.matchedSkills.length} of {result.matchedSkills.length + result.missingSkills.length} skills matched ({required.filter((s) => matchedNames.has(s.name)).length} of {required.length} required, {preferred.filter((s) => matchedNames.has(s.name)).length} of {preferred.length} preferred).
            </span>
          </li>
          {result.matchedSkills.length > 0 && (
            <li className="flex items-start gap-2.5">
              <span className="mt-2 size-1.5 shrink-0 rounded-full bg-sage" aria-hidden="true" />
              <span>
                <strong className="font-medium">Top evidenced skills:</strong>{' '}
                {[...result.matchedSkills]
                  .sort((a, b) => b.similarity - a.similarity)
                  .slice(0, 4)
                  .map((s) => s.name)
                  .join(', ')}
                .
              </span>
            </li>
          )}
          <li className="flex items-start gap-2.5">
            <span className="mt-2 size-1.5 shrink-0 rounded-full bg-muted-foreground" aria-hidden="true" />
            <span>
              <strong className="font-medium">Priority gaps:</strong>{' '}
              {result.missingSkills.length > 0
                ? result.missingSkills
                    .slice(0, 4)
                    .map((s) => `${s.name} (${s.requirement})`)
                    .join(', ')
                : 'No missing skills detected for this role.'}
            </span>
          </li>
          <li className="flex items-start gap-2.5">
            <span className="mt-2 size-1.5 shrink-0 rounded-full bg-navy dark:bg-ivory/70" aria-hidden="true" />
            <span>
              <strong className="font-medium">Model assessment:</strong> {result.summary}
            </span>
          </li>
        </ul>
      </Panel>
    </div>
  )
}
