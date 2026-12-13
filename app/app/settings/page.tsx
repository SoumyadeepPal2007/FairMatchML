'use client'

import Link from 'next/link'
import { useState } from 'react'
import { useTheme } from 'next-themes'
import { ArrowRight } from 'lucide-react'
import { buttonVariants } from '@/components/ui/button'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Switch } from '@/components/ui/switch'
import { PageHeader, Panel } from '@/components/shared/page-header'
import { useAuth } from '@/context/auth-context'
import { isLiveApi } from '@/lib/api'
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
  const { user } = useAuth()
  const { theme, setTheme } = useTheme()
  const [prefs, setPrefs] = useState({ explanations: true, fairnessDefault: true, emailDigest: false })

  return (
    <div className="flex max-w-3xl flex-col gap-8">
      <PageHeader eyebrow="Settings" title="Account & preferences" description="Changes apply to this session only." />

      <Panel title="Profile">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-4">
            <Avatar className="size-12">
              {user?.avatarUrl && <AvatarImage src={user.avatarUrl} alt="" />}
              <AvatarFallback className="bg-navy text-sm font-medium text-ivory">{user?.initials ?? 'FM'}</AvatarFallback>
            </Avatar>
            <div className="flex min-w-0 flex-col">
              <p className="truncate text-sm font-medium text-foreground">{user?.name}</p>
              <p className="truncate text-xs text-muted-foreground">{user?.email}</p>
            </div>
          </div>
          <Link href="/app/profile" className={cn(buttonVariants({ variant: 'outline' }), 'gap-1.5')}>
            Edit profile
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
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
