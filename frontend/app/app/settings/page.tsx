'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { useTheme } from 'next-themes'
import { ArrowRight } from 'lucide-react'
import { buttonVariants } from '@/components/ui/button'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Switch } from '@/components/ui/switch'
import { PageHeader, Panel } from '@/components/shared/page-header'
import { useAuth } from '@/context/auth-context'
import { isLiveApi } from '@/lib/api'
import { fetchPreferences, savePreferences } from '@/lib/api/http-service'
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
  const [prefs, setPrefs] = useState({ explanations: true })

  useEffect(() => {
    if (!isLiveApi || !user) return
    fetchPreferences()
      .then((res) => {
        if (res.theme === 'light' || res.theme === 'dark') setTheme(res.theme)
      })
      .catch(() => {})
  }, [user, setTheme])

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
              onClick={() => {
                setTheme(t)
                if (isLiveApi && user && (t === 'light' || t === 'dark')) {
                  savePreferences(t).catch(() => {})
                }
              }}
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
      </Panel>
    </div>
  )
}
