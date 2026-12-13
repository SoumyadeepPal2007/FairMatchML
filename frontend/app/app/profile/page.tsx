'use client'

import { PageHeader } from '@/components/shared/page-header'
import { ProfileForm } from '@/components/profile/profile-form'
import { useAuth } from '@/context/auth-context'
import { formatDate } from '@/lib/format'

export default function ProfilePage() {
  const { user } = useAuth()
  if (!user) return null

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        eyebrow="Profile"
        title="Edit your profile"
        description={`Member since ${formatDate(user.joinedAt)}. Changes are kept in this browser tab only.`}
      />
      <ProfileForm key={user.id} user={user} />
    </div>
  )
}
