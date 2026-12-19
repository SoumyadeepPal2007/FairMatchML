import type { Metadata } from 'next'
import { AtsCheckerView } from '@/components/ats/ats-checker-view'

export const metadata: Metadata = { title: 'ATS Score Checker' }

export default function AtsPage() {
  return <AtsCheckerView />
}
