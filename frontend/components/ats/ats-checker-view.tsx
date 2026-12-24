'use client'

import { useEffect, useRef, useState } from 'react'
import { AlertCircle, CheckCircle2, Download, FileCheck2, Loader2, Upload } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { Textarea } from '@/components/ui/textarea'
import { MatchScore } from '@/components/shared/match-score'
import { PageHeader, Panel } from '@/components/shared/page-header'
import { buildApiUrl } from '@/lib/api/config'
import { cn } from '@/lib/utils'

interface ATSCategoryScore {
  category: string
  score: number
  max_score: number
  percentage: number
  explanation: string
}

interface ATSFinding {
  category: string
  severity: 'critical' | 'warning' | 'info'
  title: string
  detail: string
}

interface ATSCheckResponse {
  file_name: string
  overall_score: number
  word_count: number
  has_job_description: boolean
  category_scores: ATSCategoryScore[]
  findings: ATSFinding[]
  matched_keywords: string[]
  missing_keywords: string[]
  weak_action_verbs: string[]
  buzzwords: string[]
  spelling_issues: string[]
  formatting_issues: string[]
  missing_sections: string[]
  suggestions: string[]
}

export function AtsCheckerView() {
  const [file, setFile] = useState<File | null>(null)
  const [dragActive, setDragActive] = useState(false)
  const [jobDescription, setJobDescription] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [report, setReport] = useState<ATSCheckResponse | null>(null)
  const reportRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (report) {
      reportRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }, [report])

  async function handleRunCheck(e: React.FormEvent) {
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
      if (jobDescription.trim()) {
        formData.append('job_description', jobDescription.trim())
      }

      const res = await fetch(buildApiUrl('/api/v1/ats/check'), {
        method: 'POST',
        body: formData,
        credentials: 'include',
      })
      if (!res.ok) {
        const body = await res.json().catch(() => ({}))
        throw new Error(body.detail || `ATS check failed (${res.status})`)
      }
      const data: ATSCheckResponse = await res.json()
      setReport(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach the ATS scoring service.')
    } finally {
      setLoading(false)
    }
  }

  function handleDrop(e: React.DragEvent<HTMLLabelElement>) {
    e.preventDefault()
    setDragActive(false)
    const dropped = e.dataTransfer.files?.[0]
    if (dropped) setFile(dropped)
  }

  function handleDownloadReport() {
    if (!report) return
    const lines = [
      'FAIRMATCHML — ATS COMPATIBILITY AUDIT REPORT',
      `File: ${report.file_name}`,
      `Overall ATS Score: ${report.overall_score}/100`,
      `Word Count: ${report.word_count}`,
      `Job Description Provided: ${report.has_job_description ? 'Yes' : 'No'}`,
      '',
      'CATEGORY SCORES:',
      ...report.category_scores.map(
        (c) => `- ${c.category}: ${c.score}/${c.max_score} (${c.percentage}%) — ${c.explanation}`,
      ),
      '',
      'IMPROVEMENT SUGGESTIONS:',
      ...(report.suggestions.length ? report.suggestions.map((s) => `- ${s}`) : ['- No major suggestions.']),
      '',
      'DETECTED FINDINGS:',
      ...(report.findings.length ? report.findings.map((f) => `[${f.severity.toUpperCase()}] ${f.title}: ${f.detail}`) : ['- None']),
    ]
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `ats-audit-${report.file_name.replace(/\.[^.]+$/, '')}.txt`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        eyebrow="ATS Score Checker"
        title="Rule-based ATS compatibility audit"
        description="Upload a PDF or DOCX resume and optionally include a job description to inspect formatting, sections, contact details, language, and keyword alignment."
      />

      <Panel title="Upload & target role" description="All checks run deterministically on your extracted resume text">
        <form onSubmit={handleRunCheck} className="flex flex-col gap-5">
          <div className="flex flex-col gap-2">
            <label htmlFor="ats-file" className="annotation">
              Resume file (PDF or DOCX)
            </label>
            <label
              htmlFor="ats-file"
              onDragOver={(e) => {
                e.preventDefault()
                setDragActive(true)
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={handleDrop}
              className={cn(
                'flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-dashed px-4 py-5 text-sm transition-colors',
                dragActive ? 'border-brass bg-brass-soft/40' : 'border-brass/40 bg-muted/40 hover:bg-muted/70',
              )}
            >
              <span className="flex items-center gap-3 text-foreground">
                <Upload className="size-4 text-brass" aria-hidden="true" />
                {file ? file.name : 'Drag & drop or choose a .pdf or .docx resume'}
              </span>
              <span className="text-xs text-muted-foreground">
                {file ? `${Math.round(file.size / 1024)} KB` : 'Max 5 MB'}
              </span>
            </label>
            <input
              id="ats-file"
              type="file"
              accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              className="sr-only"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            />
          </div>

          <div className="flex flex-col gap-2">
            <label htmlFor="ats-jd" className="annotation">
              Job description (optional)
            </label>
            <Textarea
              id="ats-jd"
              rows={4}
              placeholder="Paste a target job description for keyword matching, or leave blank for a general ATS audit..."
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
            <Button type="submit" disabled={loading || !file} className="gap-2">
              {loading ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <FileCheck2 className="size-4" aria-hidden="true" />}
              {loading ? 'Analyzing resume...' : 'Run ATS Check'}
            </Button>
          </div>
        </form>
      </Panel>

      {report && (
        <>
          <div ref={reportRef} className="grid gap-6 lg:grid-cols-[280px_1fr]">
            <Panel title="Overall ATS score" description={`${report.word_count} words · ${report.file_name}`}>
              <div className="flex flex-col items-center gap-4 py-2">
                <MatchScore score={report.overall_score} size={200} />
                <Button type="button" variant="outline" size="sm" onClick={handleDownloadReport} className="gap-2">
                  <Download className="size-4" aria-hidden="true" />
                  Download Audit Report
                </Button>
              </div>
            </Panel>

            <Panel title="Category breakdown" description="Transparent point-by-point scoring">
              <ul className="flex flex-col gap-4">
                {report.category_scores.map((cat) => (
                  <li key={cat.category} className="flex flex-col gap-1.5">
                    <div className="flex items-baseline justify-between gap-2 text-sm">
                      <span className="font-medium text-foreground">{cat.category}</span>
                      <span className="font-mono text-xs text-foreground">
                        {cat.score}/{cat.max_score} ({cat.percentage}%)
                      </span>
                    </div>
                    <Progress value={cat.percentage} aria-label={cat.category} />
                    <p className="text-xs leading-relaxed text-muted-foreground">{cat.explanation}</p>
                  </li>
                ))}
              </ul>
            </Panel>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <Panel title="Findings & issues" description={`${report.findings.length} item(s) flagged`}>
              {report.findings.length ? (
                <ul className="flex flex-col gap-3">
                  {report.findings.map((f, idx) => (
                    <li key={`${f.title}-${idx}`} className="rounded-xl border border-border bg-background/60 p-3.5 text-sm">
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
                          {f.severity}
                        </span>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{f.detail}</p>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="flex items-center gap-2 text-sm text-sage">
                  <CheckCircle2 className="size-4" aria-hidden="true" /> No critical issues detected.
                </p>
              )}
            </Panel>

            <Panel title="Actionable improvements" description="Prioritized steps to improve ATS compatibility">
              {report.suggestions.length ? (
                <ul className="flex list-disc flex-col gap-2.5 pl-5 text-sm leading-relaxed text-foreground">
                  {report.suggestions.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-muted-foreground">Your resume meets all baseline ATS checks.</p>
              )}

              <div className="mt-6 grid gap-3 border-t border-border pt-4 text-xs">
                {report.missing_keywords.length > 0 && (
                  <p><strong className="text-foreground">Missing keywords:</strong> {report.missing_keywords.join(', ')}</p>
                )}
                {report.weak_action_verbs.length > 0 && (
                  <p><strong className="text-foreground">Weak verbs:</strong> {report.weak_action_verbs.join(', ')}</p>
                )}
                {report.buzzwords.length > 0 && (
                  <p><strong className="text-foreground">Buzzwords:</strong> {report.buzzwords.join(', ')}</p>
                )}
                {report.spelling_issues.length > 0 && (
                  <p><strong className="text-foreground">Spelling:</strong> {report.spelling_issues.join(', ')}</p>
                )}
                {report.missing_sections.length > 0 && (
                  <p><strong className="text-foreground">Missing sections:</strong> {report.missing_sections.join(', ')}</p>
                )}
              </div>
            </Panel>
          </div>
        </>
      )}
    </div>
  )
}
