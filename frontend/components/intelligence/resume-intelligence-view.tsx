'use client'

import { useEffect, useRef, useState } from 'react'
import { AlertCircle, CheckCircle2, Download, Loader2, Sparkles, Upload } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { Textarea } from '@/components/ui/textarea'
import { MatchScore } from '@/components/shared/match-score'
import { PageHeader, Panel } from '@/components/shared/page-header'
import { buildApiUrl } from '@/lib/api/config'

interface IntelligenceResponse {
  file_name: string
  ats: {
    overall_score: number
    word_count: number
    suggestions: string[]
  }
  career_readiness: {
    score: number
    explanation: string
    strengths: string[]
    weaknesses: string[]
    improvement_areas: string[]
  }
  achievement_quality: {
    score: number
    quantified_count: number
    weak_bullet_count: number
    findings: { severity: string; title: string; evidence: string; suggestion: string }[]
  }
  completeness: {
    overall_score: number
    sections: { section: string; detected: boolean; score: number; missing_info: string }[]
  }
  consistency: {
    score: number
    issues: { severity: string; title: string; evidence: string; explanation: string }[]
  }
}

export function ResumeIntelligenceView() {
  const [file, setFile] = useState<File | null>(null)
  const [jobDescription, setJobDescription] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [report, setReport] = useState<IntelligenceResponse | null>(null)
  const reportRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (report) {
      reportRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }, [report])

  async function handleAnalyze(e: React.FormEvent) {
    e.preventDefault()
    if (!file) {
      setError('Please select a PDF or DOCX resume file first.')
      return
    }
    setLoading(true)
    setError(null)
    try {
      const formData = new FormData()
      formData.append('file', file)
      if (jobDescription.trim()) formData.append('job_description', jobDescription.trim())

      const res = await fetch(buildApiUrl('/api/v1/intelligence/analyze'), {
        method: 'POST',
        body: formData,
        credentials: 'include',
      })
      if (!res.ok) {
        const body = await res.json().catch(() => ({}))
        throw new Error(body.detail || `Intelligence audit failed (${res.status})`)
      }
      setReport(await res.json())
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach Resume Intelligence service.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        eyebrow="Resume Intelligence"
        title="Comprehensive Resume Intelligence"
        description="Unified Career Readiness, Achievement Quality, Resume Completeness, Consistency Audit, and Printable PDF Report."
      />

      <Panel title="Run full intelligence audit" description="Upload a PDF or DOCX resume and optional target job description">
        <form onSubmit={handleAnalyze} className="flex flex-col gap-4">
          <label
            htmlFor="ri-file"
            className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-dashed border-brass/40 bg-muted/40 px-4 py-4 text-sm transition-colors hover:bg-muted/70"
          >
            <span className="flex items-center gap-3 text-foreground">
              <Upload className="size-4 text-brass" aria-hidden="true" />
              {file ? file.name : 'Choose a .pdf or .docx resume'}
            </span>
            <span className="text-xs text-muted-foreground">
              {file ? `${Math.round(file.size / 1024)} KB` : 'Max 5 MB'}
            </span>
          </label>
          <input
            id="ri-file"
            type="file"
            accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            className="sr-only"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          />
          <Textarea
            rows={3}
            placeholder="Optional job description for role-specific readiness..."
            value={jobDescription}
            onChange={(e) => setJobDescription(e.target.value)}
          />
          {error && (
            <div className="flex items-center gap-2 rounded-xl border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive" role="alert">
              <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}
          <div className="flex flex-wrap gap-3">
            <Button type="submit" disabled={loading || !file} className="gap-2">
              {loading ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <Sparkles className="size-4" aria-hidden="true" />}
              {loading ? 'Running audit...' : 'Run Intelligence Audit'}
            </Button>
            {report && (
              <Button type="button" variant="outline" onClick={() => window.print()} className="gap-2">
                <Download className="size-4" aria-hidden="true" />
                Save / Print PDF Report
              </Button>
            )}
          </div>
        </form>
      </Panel>

      {report && (
        <>
          <div ref={reportRef} className="grid gap-6 lg:grid-cols-[280px_1fr]">
            <Panel title="1 · Career Readiness Index" description={report.file_name}>
              <div className="flex flex-col items-center gap-3 py-2">
                <MatchScore score={report.career_readiness.score} size={190} />
                <p className="text-center text-xs leading-relaxed text-muted-foreground">{report.career_readiness.explanation}</p>
              </div>
            </Panel>
            <Panel title="Strengths, weaknesses & improvements">
              <div className="grid gap-4 sm:grid-cols-3 text-sm">
                <div>
                  <p className="annotation mb-2 text-sage">Strengths</p>
                  <ul className="flex list-disc flex-col gap-1.5 pl-4 text-muted-foreground">
                    {report.career_readiness.strengths.length ? report.career_readiness.strengths.map((s) => <li key={s}>{s}</li>) : <li>None flagged</li>}
                  </ul>
                </div>
                <div>
                  <p className="annotation mb-2 text-destructive">Weaknesses</p>
                  <ul className="flex list-disc flex-col gap-1.5 pl-4 text-muted-foreground">
                    {report.career_readiness.weaknesses.length ? report.career_readiness.weaknesses.map((w) => <li key={w}>{w}</li>) : <li>None flagged</li>}
                  </ul>
                </div>
                <div>
                  <p className="annotation mb-2 text-brass">Improvements</p>
                  <ul className="flex list-disc flex-col gap-1.5 pl-4 text-muted-foreground">
                    {report.career_readiness.improvement_areas.length ? report.career_readiness.improvement_areas.map((i) => <li key={i}>{i}</li>) : <li>Looking strong</li>}
                  </ul>
                </div>
              </div>
            </Panel>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <Panel title={`2 · Achievement Quality (${report.achievement_quality.score}/100)`} description={`${report.achievement_quality.quantified_count} quantified · ${report.achievement_quality.weak_bullet_count} weak bullet(s)`}>
              {report.achievement_quality.findings.length ? (
                <ul className="flex flex-col gap-3">
                  {report.achievement_quality.findings.map((f, idx) => (
                    <li key={idx} className="rounded-xl border border-border p-3 text-sm">
                      <p className="font-medium text-foreground">{f.title}</p>
                      <p className="mt-1 text-xs text-muted-foreground">{f.evidence}</p>
                      <p className="mt-1 text-xs text-brass">{f.suggestion}</p>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="flex items-center gap-2 text-sm text-sage"><CheckCircle2 className="size-4" /> Strong quantified achievements.</p>
              )}
            </Panel>

            <Panel title={`3 · Resume Completeness (${report.completeness.overall_score}/100)`} description="Section-by-section coverage">
              <ul className="flex flex-col gap-3">
                {report.completeness.sections.map((s) => (
                  <li key={s.section} className="flex flex-col gap-1 text-sm">
                    <div className="flex justify-between">
                      <span className="font-medium text-foreground">{s.section}</span>
                      <span className="font-mono text-xs text-muted-foreground">{s.detected ? '100%' : '0%'}</span>
                    </div>
                    <Progress value={s.score} />
                    <p className="text-xs text-muted-foreground">{s.missing_info}</p>
                  </li>
                ))}
              </ul>
            </Panel>
          </div>

          <Panel title={`4 · Resume Consistency Auditor (${report.consistency.score}/100)`} description="Duplicate descriptions & inconsistent skill naming">
            {report.consistency.issues.length ? (
              <ul className="flex flex-col gap-3">
                {report.consistency.issues.map((issue, idx) => (
                  <li key={idx} className="rounded-xl border border-border p-3 text-sm">
                    <p className="font-medium text-foreground">{issue.title}</p>
                    <p className="mt-1 text-xs text-muted-foreground">{issue.evidence} — {issue.explanation}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="flex items-center gap-2 text-sm text-sage"><CheckCircle2 className="size-4" /> No consistency issues detected.</p>
            )}
          </Panel>
        </>
      )}
    </div>
  )
}
