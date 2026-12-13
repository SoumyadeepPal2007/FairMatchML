import { Suspense } from 'react'
import type { Metadata } from 'next'
import { FairnessLab } from '@/components/fairness/fairness-lab'

export const metadata: Metadata = { title: 'Fairness Lab' }

export default function FairnessPage() {
  return (
    <Suspense>
      <FairnessLab />
    </Suspense>
  )
}
