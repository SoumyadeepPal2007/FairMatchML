'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useSWRConfig } from 'swr'
import { Eraser, ScanText, Wand2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Field } from '@/components/forms/form-field'
import { ProcessingState, PROCESSING_STEPS } from '@/components/analyzer/processing-state'
import { ResumeDropzone, type ResumeFile } from '@/components/analyzer/resume-dropzone'
import { DemoBadge } from '@/components/shared/demo-badge'
import { PageHeader, Panel } from '@/components/shared/page-header'
import { useAuth } from '@/context/auth-context'
import { api } from '@/lib/api'
import { JOB_CATEGORIES } from '@/lib/format'
import { SAMPLE_JOB, SAMPLE_RESUME } from '@/lib/mock-data/analyzer'
import { jobSchema, type JobValues } from '@/lib/validation/schemas'

const EMPTY: JobValues = { jobTitle: '', company: '', jobCategory: undefined as unknown as JobValues['jobCategory'], jobDescription: '' }
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

export default function AnalyzePage() {
  const router = useRouter()
  const { mutate } = useSWRConfig()
  const { user } = useAuth()
  const [resume, setResume] = useState<ResumeFile | null>(null)
  const [resumeError, setResumeError] = useState<string>()
  const [step, setStep] = useState(-1)

  const {
    register,
    control,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm<JobValues>({ resolver: zodResolver(jobSchema), defaultValues: EMPTY })
  const descriptionLength = watch('jobDescription')?.length ?? 0

  const loadSample = () => {
    reset(SAMPLE_JOB)
    setResume({ ...SAMPLE_RESUME })
    setResumeError(undefined)
    toast('Sample resume and job description loaded')
  }

  const clearAll = () => {
    reset(EMPTY)
    setResume(null)
    setResumeError(undefined)
  }

  const onSubmit = async (values: JobValues) => {
    if (!resume) {
      setResumeError('Upload a resume to continue.')
      return
    }
    setStep(0)
    const request = {
      resumeFileName: resume.name,
      resumeFileSize: resume.size,
      jobTitle: values.jobTitle,
      company: values.company,
      jobCategory: values.jobCategory,
      jobDescription: values.jobDescription,
    }
    try {
      if (!user) throw new Error('No active account')
      const pending = api.analyze(user.id, request, resume.file)
      for (let i = 1; i <= PROCESSING_STEPS.length; i++) {
        await wait(550)
        setStep(i)
      }
      const result = await pending
      await Promise.all([mutate(['results', user.id]), mutate(['history', user.id])])
      router.push(`/app/results/${result.id}`)
    } catch {
      setStep(-1)
      toast.error('Analysis failed. Please try again.')
    }
  }

  const onInvalid = () => {
    if (!resume) setResumeError('Upload a resume to continue.')
  }

  if (step >= 0) {
    return (
      <div className="mx-auto flex max-w-xl flex-col gap-6 py-10">
        <ProcessingState step={step} />
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit(onSubmit, onInvalid)} noValidate className="flex flex-col gap-8">
      <PageHeader
        eyebrow="Analyze"
        title="Analyze a resume"
        description="Upload a resume and paste a job description. FairMatchML scores the match with three models and explains every skill it finds."
        actions={
          <>
            <DemoBadge label="Simulated analysis" />
            <Button type="button" variant="outline" onClick={loadSample} className="gap-1.5">
              <Wand2 className="size-4" aria-hidden="true" /> Load sample demo
            </Button>
          </>
        }
      />

      <div className="grid gap-6 xl:grid-cols-[1fr_1.25fr]">
        <Panel title="A · Resume" description="PDF or DOCX, maximum 5 MB">
          <ResumeDropzone
            value={resume}
            onChange={(f) => {
              setResume(f)
              if (f) setResumeError(undefined)
            }}
            error={resumeError}
          />
        </Panel>

        <Panel title="B · Job description" description="Paste the full posting for the most accurate skill extraction">
          <div className="flex flex-col gap-5">
            <div className="grid gap-5 md:grid-cols-2">
              <Field id="jobTitle" label="Job title" error={errors.jobTitle?.message}>
                <Input id="jobTitle" placeholder="e.g. Senior Data Scientist" aria-invalid={!!errors.jobTitle} {...register('jobTitle')} />
              </Field>
              <Field id="company" label="Company (optional)" error={errors.company?.message}>
                <Input id="company" placeholder="e.g. Northwind Analytics" {...register('company')} />
              </Field>
            </div>
            <Controller
              control={control}
              name="jobCategory"
              render={({ field }) => (
                <Field id="jobCategory" label="Job category" error={errors.jobCategory?.message}>
                  <Select value={field.value ?? null} onValueChange={(v) => field.onChange(v)}>
                    <SelectTrigger id="jobCategory" className="w-full" aria-invalid={!!errors.jobCategory}>
                      <SelectValue placeholder="Select a category">
                        {(v: string | null) => JOB_CATEGORIES.find((c) => c.value === v)?.label ?? 'Select a category'}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {JOB_CATEGORIES.map((c) => (
                        <SelectItem key={c.value} value={c.value}>
                          {c.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
              )}
            />
            <Field
              id="jobDescription"
              label="Job description"
              error={errors.jobDescription?.message}
              labelAction={<span className="font-mono text-xs text-muted-foreground">{descriptionLength.toLocaleString()} chars</span>}
            >
              <Textarea
                id="jobDescription"
                rows={12}
                placeholder="Paste responsibilities, requirements and preferred qualifications…"
                aria-invalid={!!errors.jobDescription}
                className="min-h-64 font-sans leading-relaxed"
                {...register('jobDescription')}
              />
            </Field>
          </div>
        </Panel>
      </div>

      <div className="flex flex-col-reverse gap-3 border-t border-border pt-6 sm:flex-row sm:items-center sm:justify-between">
        <Button type="button" variant="ghost" onClick={clearAll} className="gap-1.5">
          <Eraser className="size-4" aria-hidden="true" /> Clear
        </Button>
        <Button type="submit" size="lg" className="gap-2">
          <ScanText className="size-4" aria-hidden="true" /> Analyze Resume
        </Button>
      </div>
    </form>
  )
}
