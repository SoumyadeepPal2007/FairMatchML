import { Suspense } from 'react'
import type { Metadata } from 'next'
import { SkillGapView } from '@/components/skill-gap/skill-gap-view'

export const metadata: Metadata = { title: 'Skill Gap' }

export default function SkillGapPage() {
  return (
    <Suspense>
      <SkillGapView />
    </Suspense>
  )
}
