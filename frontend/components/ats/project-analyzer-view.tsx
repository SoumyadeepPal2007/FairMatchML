'use client'

import { useEffect, useRef, useState } from 'react'
import { AlertCircle, BriefcaseBusiness, Check, CheckCircle2, Copy, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { PageHeader, Panel } from '@/components/shared/page-header'
import { buildApiUrl } from '@/lib/api/config'
import { cn } from '@/lib/utils'

interface ProjectExperienceFinding {
  section: 'Projects' | 'Experience' | 'General'
  severity: 'critical' | 'warning' | 'info'
  title: string
  explanation: string
}

interface BeforeAfterSuggestion {
  before: string
  after: string
}

interface ProjectExperienceResponse {
  technologies_found: string[]
  metrics_found: number
  weak_verbs_found: string[]
  jd_matched_keywords: string[]
  jd_missing_keywords: string[]
  strengths: string[]
  findings: ProjectExperienceFinding[]
  suggestions: string[]
  improved_samples: BeforeAfterSuggestion[]
}

export function ProjectAnalyzerView() {
  const [projectText, setProjectText] = useState('')
  const [experienceText, setExperienceText] = useState('')
  const [jobDescription, setJobDescription] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [report, setReport] = useState<ProjectExperienceResponse | null>(null)
  const reportRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (report) {
      reportRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }, [report])
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null)

  async function handleAnalyze(e: React.FormEvent) {
    e.preventDefault()
    if (!projectText.trim() && !experienceText.trim()) {
      setError('Please enter at least a project description or work experience text.')
      return
    }
    setLoading(true)
    setError(null)
    try {
      const res = await fetch(buildApiUrl('/api/v1/ats/project-experience'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          project_text: projectText,
          experience_text: experienceText,
          job_description: jobDescription.trim() || null,
        }),
      })
      if (!res.ok) {
        const body = await res.json().catch(() => ({}))
        throw new Error(body.detail || `Analysis failed (${res.status})`)
      }
      setReport(await res.json())
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach the Project & Experience analyzer.')
    } finally {
      setLoading(false)
    }
  }

  function handleCopy(text: string, idx: number) {
    navigator.clipboard.writeText(text)
    setCopiedIdx(idx)
    setTimeout(() => setCopiedIdx(null), 1500)
  }

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        eyebrow="Project & Experience"
        title="Project & Experience Analyzer"
        description="Inspect project descriptions and work experience for technical depth, action verbs, measurable impact, and target role alignment."
      />

      <Panel title="Descriptions & target role" description="Provide your project bullets, work experience, and an optional job description">
        <form onSubmit={handleAnalyze} className="flex flex-col gap-5">
          <div className="grid gap-5 md:grid-cols-2">
            <div className="flex flex-col gap-2">
              <label htmlFor="pe-projects" className="annotation">
                Project descriptions
              </label>
              <Textarea
                id="pe-projects"
                rows={5}
                placeholder="Paste your project bullets..."
                value={projectText}
                onChange={(e) => setProjectText(e.target.value)}
              />
            </div>
            <div className="flex flex-col gap-2">
              <label htmlFor="pe-experience" className="annotation">
                Work experience
              </label>
              <Textarea
                id="pe-experience"
                rows={5}
                placeholder="Paste your work experience bullets..."
                value={experienceText}
                onChange={(e) => setExperienceText(e.target.value)}
              />
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <label htmlFor="pe-jd" className="annotation">
              Target job description (optional)
            </label>
            <Textarea
              id="pe-jd"
              rows={3}
              placeholder="Paste a target job description for keyword alignment..."
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
            />
          </div>

          {error && (
            <div className="flex items-center gap-2 rounded-xl border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive" role="alert">
              <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <Button type="submit" disabled={loading} className="gap-2">
              {loading ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <BriefcaseBusiness className="size-4" aria-hidden="true" />}
              {loading ? 'Analyzing...' : 'Analyze Projects & Experience'}
            </Button>
          </div>
        </form>
      </Panel>

      {report && (
        <>
          <div ref={reportRef} className="grid gap-4 sm:grid-cols-3">
            <Panel title="Technologies identified">
              <p className="font-mono text-2xl text-foreground">{report.technologies_found.length}</p>
              {report.technologies_found.length > 0 && (
                <p className="mt-1 text-xs text-muted-foreground">{report.technologies_found.join(', ')}</p>
              )}
            </Panel>
            <Panel title="Quantified metrics">
              <p className="font-mono text-2xl text-foreground">{report.metrics_found}</p>
            </Panel>
            <Panel title="Weak action verbs">
              <p className="font-mono text-2xl text-foreground">{report.weak_verbs_found.length}</p>
            </Panel>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <Panel title="Strengths & findings">
              {report.strengths.length > 0 && (
                <ul className="mb-4 flex flex-col gap-2 text-sm text-sage">
                  {report.strengths.map((s) => (
                    <li key={s} className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                      <span>{s}</span>
                    </li>
                  ))}
                </ul>
              )}
              {report.findings.length > 0 && (
                <ul className="flex flex-col gap-3">
                  {report.findings.map((f, i) => (
                    <li key={`${f.title}-${i}`} className="rounded-xl border border-border bg-background/60 p-3.5 text-sm">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-medium text-foreground">{f.title}</span>
                        <span
                          className={cn(
                            'rounded-full px-2 py-0.5 text-[11px] font-medium uppercase',
                            f.severity === 'critical' && 'bg-destructive/15 text-destructive',
                            f.severity === 'warning' && 'bg-brass-soft text-foreground',
                            f.severity === 'info' && 'bg-muted text-muted-foreground',
                          )}
                        >
                          {f.section} · {f.severity}
                        </span>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{f.explanation}</p>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>

            <Panel title="Improvement suggestions" description="Evidence-based recommendations">
              {report.suggestions.length ? (
                <ul className="flex list-disc flex-col gap-2.5 pl-5 text-sm leading-relaxed text-foreground">
                  {report.suggestions.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-muted-foreground">Descriptions look strong.</p>
              )}

              {report.improved_samples.length > 0 && (
                <div className="mt-6 flex flex-col gap-3 border-t border-border pt-4">
                  <p className="annotation">Before / After wording</p>
                  {report.improved_samples.map((sample, idx) => (
                    <div key={idx} className="rounded-xl border border-border bg-muted/30 p-3 text-xs">
                      <p className="text-muted-foreground line-through">{sample.before}</p>
                      <div className="mt-1.5 flex items-start justify-between gap-2">
                        <p className="font-medium text-foreground">{sample.after}</p>
                        <Button
                          type="button"
                          variant="ghost"
                          size="xs"
                          onClick={() => handleCopy(sample.after, idx)}
                          aria-label="Copy improved wording"
                        >
                          {copiedIdx === idx ? <Check className="size-3.5 text-sage" /> : <Copy className="size-3.5" />}
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Panel>
          </div>
        </>
      )}
    </div>
  )
}
