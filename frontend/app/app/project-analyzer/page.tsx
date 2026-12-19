import type { Metadata } from 'next'
import { ProjectAnalyzerView } from '@/components/ats/project-analyzer-view'

export const metadata: Metadata = { title: 'Project & Experience Analyzer' }

export default function ProjectAnalyzerPage() {
  return <ProjectAnalyzerView />
}
