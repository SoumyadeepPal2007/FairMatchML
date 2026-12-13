import { BarChart3, FlaskConical, History, LayoutGrid, ScanText, Settings, Target, UserRound } from 'lucide-react'

export const APP_NAV = [
  { href: '/app/dashboard', label: 'Overview', icon: LayoutGrid },
  { href: '/app/analyze', label: 'Analyze Resume', icon: ScanText },
  { href: '/app/skill-gap', label: 'Skill Gap', icon: Target },
  { href: '/app/fairness', label: 'Fairness Lab', icon: FlaskConical },
  { href: '/app/models', label: 'Model Comparison', icon: BarChart3 },
  { href: '/app/history', label: 'History', icon: History },
  { href: '/app/profile', label: 'Profile', icon: UserRound },
  { href: '/app/settings', label: 'Settings', icon: Settings },
] as const

export function titleForPath(pathname: string) {
  if (pathname.startsWith('/app/results')) return 'Analysis Results'
  return APP_NAV.find((n) => pathname.startsWith(n.href))?.label ?? 'Overview'
}
