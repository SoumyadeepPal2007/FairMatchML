import { BriefcaseBusiness, FileCheck2, History, LayoutGrid, LineChart, ScanText, Settings, Sparkles, Target, UserRound } from 'lucide-react'

export const APP_NAV = [
  { href: '/app/dashboard', label: 'Overview', icon: LayoutGrid },
  { href: '/app/analyze', label: 'Analyze Resume', icon: ScanText },
  { href: '/app/ats', label: 'ATS Score Checker', icon: FileCheck2 },
  { href: '/app/project-analyzer', label: 'Project & Experience', icon: BriefcaseBusiness },
  { href: '/app/analytics', label: 'Resume Analytics', icon: LineChart },
  { href: '/app/intelligence', label: 'Resume Intelligence', icon: Sparkles },
  { href: '/app/skill-gap', label: 'Skill Gap', icon: Target },
  { href: '/app/history', label: 'History', icon: History },
  { href: '/app/profile', label: 'Profile', icon: UserRound },
  { href: '/app/settings', label: 'Settings', icon: Settings },
] as const

export function titleForPath(pathname: string) {
  if (pathname.startsWith('/app/results')) return 'Analysis Results'
  return APP_NAV.find((n) => pathname.startsWith(n.href))?.label ?? 'Overview'
}
