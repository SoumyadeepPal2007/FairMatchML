'use client'

import { useState } from 'react'
import { useTheme } from 'next-themes'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { Field } from '@/components/forms/form-field'
import { PageHeader, Panel } from '@/components/shared/page-header'
import { useAuth } from '@/context/auth-context'
import { isLiveApi } from '@/lib/api'
import { profileSchema, type ProfileValues } from '@/lib/validation/schemas'
import { cn } from '@/lib/utils'

const THEMES = ['light', 'dark', 'system'] as const

function ToggleRow({ id, label, description, checked, onChange }: { id: string; label: string; description: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-start justify-between gap-6 py-4">
      <div className="flex flex-col gap-0.5">
        <label htmlFor={id} className="text-sm font-medium text-foreground">{label}</label>
        <p className="text-xs leading-relaxed text-muted-foreground">{description}</p>
      </div>
      <Switch id={id} checked={checked} onCheckedChange={onChange} />
    </div>
  )
}

export default function SettingsPage() {
  const { user, updateProfile } = useAuth()
  const { theme, setTheme } = useTheme()
  const [prefs, setPrefs] = useState({ explanations: true, fairnessDefault: true, emailDigest: false })
  const {
    register,
    handleSubmit,
    formState: { errors, isDirty, isSubmitting },
    reset,
  } = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: user?.name ?? '', email: user?.email ?? '', role: user?.role ?? '' },
  })

  const onSubmit = async (values: ProfileValues) => {
    await new Promise((r) => setTimeout(r, 400))
    updateProfile(values)
    reset(values)
    toast.success('Profile updated')
  }

  return (
    <div className="flex max-w-3xl flex-col gap-8">
      <PageHeader eyebrow="Settings" title="Account & preferences" description="Changes apply to this session only." />

      <Panel title="Profile">
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-5">
          <div className="grid gap-5 md:grid-cols-2">
            <Field id="name" label="Full name" error={errors.name?.message}>
              <Input id="name" autoComplete="name" aria-invalid={!!errors.name} {...register('name')} />
            </Field>
            <Field id="role" label="Role" error={errors.role?.message}>
              <Input id="role" {...register('role')} />
            </Field>
          </div>
          <Field id="email" label="Email" error={errors.email?.message}>
            <Input id="email" type="email" autoComplete="email" aria-invalid={!!errors.email} {...register('email')} />
          </Field>
          <div className="flex justify-end">
            <Button type="submit" disabled={!isDirty || isSubmitting}>
              {isSubmitting ? 'Saving…' : 'Save changes'}
            </Button>
          </div>
        </form>
      </Panel>

      <Panel title="Appearance">
        <div className="grid grid-cols-3 gap-1 rounded-lg bg-muted p-1" role="radiogroup" aria-label="Theme">
          {THEMES.map((t) => (
            <button
              key={t}
              type="button"
              role="radio"
              aria-checked={theme === t}
              onClick={() => setTheme(t)}
              className={cn(
                'rounded-md px-3 py-2 text-sm font-medium capitalize transition-colors',
                theme === t ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {t}
            </button>
          ))}
        </div>
      </Panel>

      <Panel title="Analysis preferences" bodyClassName="divide-y divide-border py-1">
        <ToggleRow id="explanations" label="Show evidence explanations" description="Display resume quotes alongside each matched skill." checked={prefs.explanations} onChange={(v) => setPrefs((p) => ({ ...p, explanations: v }))} />
        <ToggleRow id="fairness" label="Suggest a fairness audit" description="Prompt to run counterfactual tests after each analysis." checked={prefs.fairnessDefault} onChange={(v) => setPrefs((p) => ({ ...p, fairnessDefault: v }))} />
        <ToggleRow id="digest" label="Weekly email digest" description="Not sent in demo mode." checked={prefs.emailDigest} onChange={(v) => setPrefs((p) => ({ ...p, emailDigest: v }))} />
      </Panel>

      <Panel title="Data connection">
        <dl className="grid gap-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="annotation">API mode</dt>
            <dd className="mt-1 flex items-center gap-2 text-foreground">
              <span className={cn('size-2 rounded-full', isLiveApi ? 'bg-sage' : 'bg-brass')} aria-hidden="true" />
              {isLiveApi ? 'Live FastAPI backend' : 'Mock service (demo)'}
            </dd>
          </div>
          <div>
            <dt className="annotation">Switch to live</dt>
            <dd className="mt-1 font-mono text-xs leading-relaxed text-muted-foreground">NEXT_PUBLIC_API_MODE=live + NEXT_PUBLIC_API_BASE_URL</dd>
          </div>
        </dl>
      </Panel>
    </div>
  )
}
