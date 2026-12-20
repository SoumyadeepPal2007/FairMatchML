'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { BookOpen, LifeBuoy } from 'lucide-react'
import { motion } from 'framer-motion'
import { Logo } from '@/components/brand/logo'
import { APP_NAV } from '@/components/navigation/app-nav-items'
import { useAuth } from '@/context/auth-context'
import { cn } from '@/lib/utils'

export function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname()
  const { isDemoAccount } = useAuth()
  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`) || (href === '/app/analyze' && pathname.startsWith('/app/results'))

  return (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      <div className="flex h-16 items-center border-b border-sidebar-border px-5">
        <Logo href="/app/dashboard" tone="inverse" />
      </div>
      <nav aria-label="Application" className="flex flex-1 flex-col gap-6 overflow-y-auto px-3 py-6">
        <div className="flex flex-col gap-1">
          <p className="px-3 pb-2 font-mono text-[0.625rem] tracking-[0.18em] text-sidebar-muted uppercase">Workspace</p>
          {APP_NAV.map(({ href, label, icon: Icon }) => {
            const active = isActive(href)
            return (
              <Link
                key={href}
                href={href}
                onClick={onNavigate}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-all duration-200 focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:outline-none',
                  active
                    ? 'font-medium text-sidebar-accent-foreground'
                    : 'text-sidebar-muted hover:translate-x-0.5 hover:bg-sidebar-accent/60 hover:text-sidebar-foreground',
                )}
              >
                {active && (
                  <motion.span
                    layoutId="sidebar-active-pill"
                    transition={{ type: 'spring', stiffness: 320, damping: 24, mass: 0.85 }}
                    className="pointer-events-none absolute inset-0 z-0 rounded-2xl border border-brass/45 bg-gradient-to-r from-sidebar-accent via-sidebar-accent to-brass/15 shadow-[0_6px_20px_rgba(165,128,77,0.22),inset_0_1px_0_rgba(255,255,255,0.12)]"
                  />
                )}
                <Icon className={cn('relative z-10 size-4 shrink-0 transition-transform duration-200 group-hover:scale-110', active ? 'text-sidebar-primary' : '')} aria-hidden="true" />
                <span className="relative z-10">{label}</span>
              </Link>
            )
          })}
        </div>
        <div className="flex flex-col gap-1">
          <p className="px-3 pb-2 font-mono text-[0.625rem] tracking-[0.18em] text-sidebar-muted uppercase">Resources</p>
          <Link
            href="/methodology"
            onClick={onNavigate}
            className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-sidebar-muted transition-colors hover:bg-sidebar-accent/60 hover:text-sidebar-foreground"
          >
            <BookOpen className="size-4" aria-hidden="true" /> Methodology
          </Link>
          <Link
            href="/contact"
            onClick={onNavigate}
            className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-sidebar-muted transition-colors hover:bg-sidebar-accent/60 hover:text-sidebar-foreground"
          >
            <LifeBuoy className="size-4" aria-hidden="true" /> Support
          </Link>
        </div>
      </nav>
      <div className="m-3 rounded-lg border border-sidebar-border p-4">
        <p className="font-mono text-[0.625rem] tracking-[0.18em] text-sidebar-primary uppercase">
          {isDemoAccount ? 'Demo workspace' : 'Personal workspace'}
        </p>
        <p className="mt-1.5 text-xs leading-relaxed text-sidebar-muted">
          {isDemoAccount
            ? 'Sample scores and analyses are illustrative and stay separate from personal accounts.'
            : 'Only your account analyses appear here. Demo samples are kept in a separate workspace.'}
        </p>
      </div>
    </div>
  )
}

export function AppSidebar() {
  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-sidebar-border lg:block">
      <SidebarNav />
    </aside>
  )
}
