'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { useDropzone, type FileRejection } from 'react-dropzone'
import { AlertCircle, CheckCircle2, FileText, UploadCloud, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { ACCEPTED_RESUME_TYPES, MAX_RESUME_BYTES } from '@/lib/validation/schemas'
import { formatBytes } from '@/lib/format'
import { cn } from '@/lib/utils'

export interface ResumeFile {
  name: string
  size: number
  file?: File
}

interface Props {
  value: ResumeFile | null
  onChange: (file: ResumeFile | null) => void
  error?: string
}

const accept = Object.fromEntries(Object.entries(ACCEPTED_RESUME_TYPES).map(([mime, ext]) => [mime, [ext]]))

export function ResumeDropzone({ value, onChange, error }: Props) {
  const [progress, setProgress] = useState(value ? 100 : 0)
  const [rejection, setRejection] = useState<string | null>(null)
  const timer = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => () => {
    if (timer.current) clearInterval(timer.current)
  }, [])

  const simulateUpload = (file: ResumeFile) => {
    if (timer.current) clearInterval(timer.current)
    setProgress(0)
    onChange(file)
    timer.current = setInterval(() => {
      setProgress((p) => {
        const next = Math.min(100, p + 12 + Math.random() * 18)
        if (next >= 100 && timer.current) clearInterval(timer.current)
        return next
      })
    }, 140)
  }

  const onDrop = useCallback(
    (accepted: File[], rejected: FileRejection[]) => {
      setRejection(null)
      if (rejected.length) {
        const code = rejected[0].errors[0]?.code
        setRejection(
          code === 'file-too-large'
            ? `File exceeds the ${formatBytes(MAX_RESUME_BYTES)} limit.`
            : code === 'file-invalid-type'
              ? 'Only PDF and DOCX files are supported.'
              : 'This file could not be accepted.',
        )
        return
      }
      const file = accepted[0]
      if (file) simulateUpload({ name: file.name, size: file.size, file })
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [onChange],
  )

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept,
    maxSize: MAX_RESUME_BYTES,
    multiple: false,
  })

  const remove = () => {
    if (timer.current) clearInterval(timer.current)
    setProgress(0)
    setRejection(null)
    onChange(null)
  }

  const message = rejection ?? error
  const displayedProgress = value && !value.file ? 100 : progress
  const uploading = value && displayedProgress < 100

  if (value) {
    return (
      <div className="flex flex-col gap-3 rounded-xl border border-border bg-background p-4">
        <div className="flex items-center gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted">
            <FileText className="size-5 text-foreground" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-foreground">{value.name}</p>
            <p className="text-xs text-muted-foreground">
              {formatBytes(value.size)} · {uploading ? `Uploading ${Math.round(displayedProgress)}%` : 'Ready for analysis'}
            </p>
          </div>
          {!uploading && <CheckCircle2 className="size-5 text-sage" aria-label="Upload complete" />}
          <Button type="button" variant="ghost" size="icon" onClick={remove} aria-label={`Remove ${value.name}`}>
            <X className="size-4" />
          </Button>
        </div>
        <Progress value={displayedProgress} aria-label="Upload progress" />
        <p className="text-xs text-muted-foreground">Files stay in your browser during this demo — nothing is uploaded to a server.</p>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-2">
      <div
        {...getRootProps()}
        className={cn(
          'flex cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border border-dashed px-6 py-12 text-center transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
          isDragActive ? 'border-brass bg-brass-soft' : 'border-border bg-background hover:border-foreground/30 hover:bg-muted/40',
          message && 'border-destructive/60',
        )}
        aria-describedby="dropzone-help"
      >
        <input {...getInputProps()} aria-label="Upload resume" />
        <div className="flex size-12 items-center justify-center rounded-full bg-muted">
          <UploadCloud className="size-5 text-foreground" aria-hidden="true" />
        </div>
        <div className="flex flex-col gap-1">
          <p className="text-sm font-medium text-foreground">{isDragActive ? 'Drop the resume here' : 'Drag & drop your resume, or click to browse'}</p>
          <p id="dropzone-help" className="text-xs text-muted-foreground">
            PDF or DOCX · up to {formatBytes(MAX_RESUME_BYTES)}
          </p>
        </div>
      </div>
      {message && (
        <p role="alert" className="flex items-center gap-1.5 text-xs text-destructive">
          <AlertCircle className="size-3.5" aria-hidden="true" /> {message}
        </p>
      )}
    </div>
  )
}
