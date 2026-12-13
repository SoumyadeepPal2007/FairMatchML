'use client'

import Link from 'next/link'
import { useMemo, useState } from 'react'
import { useSWRConfig } from 'swr'
import { ArrowUpDown, History, Search, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button, buttonVariants } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { DemoBadge } from '@/components/shared/demo-badge'
import { EmptyState, PageHeader, Panel } from '@/components/shared/page-header'
import { useHistory } from '@/hooks/use-fairmatch'
import { useAuth } from '@/context/auth-context'
import { api } from '@/lib/api'
import { formatDate, MODEL_LABELS } from '@/lib/format'
import type { HistoryEntry } from '@/types'

type SortKey = 'date' | 'score'

export default function HistoryPage() {
  const { data, isLoading } = useHistory()
  const { mutate } = useSWRConfig()
  const { user } = useAuth()
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<SortKey>('date')
  const [pending, setPending] = useState<HistoryEntry | null>(null)

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase()
    return [...(data ?? [])]
      .filter((r) => !q || `${r.jobTitle} ${r.company}`.toLowerCase().includes(q))
      .sort((a, b) => (sort === 'score' ? b.score - a.score : b.date.localeCompare(a.date)))
  }, [data, query, sort])

  const confirmDelete = async () => {
    if (!pending) return
    const entry = pending
    setPending(null)
    if (!user) return
    await api.deleteHistoryEntry(user.id, entry.id)
    await Promise.all([mutate(['history', user.id]), mutate(['results', user.id])])
    toast.success(`Removed “${entry.jobTitle}” from history`)
  }

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        eyebrow="History"
        title="Analysis history"
        description="Every analysis from this session. History is kept in memory and clears on refresh."
        actions={<DemoBadge label="Session only" />}
      />

      <Panel
        bodyClassName="p-0"
        title={`${rows.length} ${rows.length === 1 ? 'analysis' : 'analyses'}`}
        actions={
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search jobs" aria-label="Search history" className="h-9 w-44 pl-8 sm:w-56" />
            </div>
            <Button variant="outline" size="sm" onClick={() => setSort((s) => (s === 'date' ? 'score' : 'date'))} className="gap-1.5">
              <ArrowUpDown className="size-3.5" aria-hidden="true" /> {sort === 'date' ? 'Newest' : 'Top score'}
            </Button>
          </div>
        }
      >
        {isLoading ? (
          <div className="flex flex-col gap-3 p-5">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-12" />
            ))}
          </div>
        ) : !rows.length ? (
          <div className="p-5">
            <EmptyState
              icon={History}
              title={query ? 'No matching analyses' : 'No history yet'}
              description={query ? 'Try a different job title or company.' : 'Analyses you run will be listed here.'}
              action={
                !query && (
                  <Link href="/app/analyze" className={buttonVariants({ size: 'sm' })}>
                    Analyze a resume
                  </Link>
                )
              }
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <caption className="sr-only">Analysis history</caption>
              <thead>
                <tr className="border-b border-border bg-muted/50 text-left">
                  <th scope="col" className="px-5 py-3 font-medium text-muted-foreground">Job</th>
                  <th scope="col" className="px-5 py-3 font-medium text-muted-foreground">Date</th>
                  <th scope="col" className="px-5 py-3 font-medium text-muted-foreground">Model</th>
                  <th scope="col" className="px-5 py-3 text-right font-medium text-muted-foreground">Score</th>
                  <th scope="col" className="px-5 py-3 text-right font-medium text-muted-foreground"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {rows.map((r) => (
                  <tr key={r.id} className="hover:bg-muted/40">
                    <td className="px-5 py-3.5">
                      <Link href={`/app/results/${r.id}`} className="font-medium text-foreground underline-offset-4 hover:underline">
                        {r.jobTitle}
                      </Link>
                      <p className="text-xs text-muted-foreground">{r.company}</p>
                    </td>
                    <td className="px-5 py-3.5 text-muted-foreground">{formatDate(r.date)}</td>
                    <td className="px-5 py-3.5 text-muted-foreground">{MODEL_LABELS[r.model]}</td>
                    <td className="px-5 py-3.5 text-right font-mono text-foreground">{r.score.toFixed(1)}%</td>
                    <td className="px-5 py-3.5 text-right">
                      <Button variant="ghost" size="icon" onClick={() => setPending(r)} aria-label={`Delete ${r.jobTitle}`}>
                        <Trash2 className="size-4" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <AlertDialog open={!!pending} onOpenChange={(open) => !open && setPending(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this analysis?</AlertDialogTitle>
            <AlertDialogDescription>
              {pending ? `“${pending.jobTitle}” at ${pending.company} will be removed from this session.` : ''}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={confirmDelete}>
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
