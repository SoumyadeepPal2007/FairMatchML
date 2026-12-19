import type { Metadata } from 'next'
import { ResumeIntelligenceView } from '@/components/intelligence/resume-intelligence-view'

export const metadata: Metadata = { title: 'Resume Intelligence' }

export default function ResumeIntelligencePage() {
  return <ResumeIntelligenceView />
}
