'use client'

import { useEffect, useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Field } from '@/components/forms/form-field'
import { Panel } from '@/components/shared/page-header'
import { AvatarPicker } from '@/components/profile/avatar-picker'
import { SkillsInput } from '@/components/profile/skills-input'
import { ProfilePreview } from '@/components/profile/profile-preview'
import { useAuth } from '@/context/auth-context'
import { isLiveApi } from '@/lib/api'
import { fetchProfile, saveProfile } from '@/lib/api/http-service'
import {
  PROFILE_BIO_MAX,
  PROFILE_SKILLS_MAX,
  profileDetailsSchema,
  type ProfileDetailsValues,
} from '@/lib/validation/schemas'
import type { User } from '@/types'

function toFormValues(user: User): ProfileDetailsValues {
  return {
    name: user.name,
    email: user.email,
    headline: user.headline ?? '',
    role: user.role ?? '',
    targetRole: user.targetRole ?? '',
    location: user.location ?? '',
    bio: user.bio ?? '',
    website: user.website ?? '',
    linkedin: user.linkedin ?? '',
    skills: user.skills ?? [],
    openToWork: user.openToWork ?? false,
  }
}

function initialsOf(name: string) {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase())
      .join('') || 'FM'
  )
}

export function ProfileForm({ user }: { user: User }) {
  const { updateProfile } = useAuth()
  const [avatarUrl, setAvatarUrl] = useState<string | undefined>(user.avatarUrl)
  const [savedAvatarUrl, setSavedAvatarUrl] = useState<string | undefined>(user.avatarUrl)

  const {
    register,
    control,
    handleSubmit,
    watch,
    reset,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<ProfileDetailsValues>({
    resolver: zodResolver(profileDetailsSchema),
    defaultValues: toFormValues(user),
  })

  const values = watch()
  const hasChanges = isDirty || avatarUrl !== savedAvatarUrl
  const bioLength = values.bio?.length ?? 0

  useEffect(() => {
    if (!isLiveApi) return
    let active = true
    fetchProfile()
      .then((p) => {
        if (!active) return
        const loaded: ProfileDetailsValues = {
          name: p.full_name || user.name,
          email: p.email || user.email,
          headline: p.headline ?? '',
          location: p.location ?? '',
          bio: p.about ?? '',
          role: p.current_role ?? '',
          targetRole: p.target_role ?? '',
          skills: p.skills ?? [],
          openToWork: p.open_to_work ?? false,
          website: p.website_url ?? '',
          linkedin: p.linkedin_url ?? '',
        }
        reset(loaded)
        updateProfile(loaded)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [user.id, reset, updateProfile])

  const onSubmit = async (data: ProfileDetailsValues) => {
    if (isLiveApi) {
      try {
        const saved = (await saveProfile({
          full_name: data.name,
          email: data.email,
          headline: data.headline ?? '',
          location: data.location ?? '',
          about: data.bio ?? '',
          current_role: data.role ?? '',
          target_role: data.targetRole ?? '',
          skills: data.skills ?? [],
          open_to_work: data.openToWork ?? false,
          website_url: data.website ?? '',
          linkedin_url: data.linkedin ?? '',
        })) as Awaited<ReturnType<typeof fetchProfile>>
        const synced: ProfileDetailsValues = {
          name: saved.full_name || data.name,
          email: saved.email || data.email,
          headline: saved.headline ?? '',
          location: saved.location ?? '',
          bio: saved.about ?? '',
          role: saved.current_role ?? '',
          targetRole: saved.target_role ?? '',
          skills: saved.skills ?? [],
          openToWork: saved.open_to_work ?? false,
          website: saved.website_url ?? '',
          linkedin: saved.linkedin_url ?? '',
        }
        updateProfile({ ...synced, avatarUrl })
        reset(synced)
        setSavedAvatarUrl(avatarUrl)
        toast.success('Profile saved')
        return
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to save profile.')
        return
      }
    }
    updateProfile({ ...data, avatarUrl })
    reset(data)
    setSavedAvatarUrl(avatarUrl)
    toast.success('Profile saved for this session')
  }

  const discard = () => {
    reset()
    setAvatarUrl(savedAvatarUrl)
  }

  const describe = (id: string, hasError: boolean, hasHint = false) =>
    hasError ? `${id}-error` : hasHint ? `${id}-hint` : undefined

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="flex min-w-0 flex-col gap-6">
        <Panel title="Photo" description="Shown in the app header and on your profile card.">
          <AvatarPicker url={avatarUrl} initials={initialsOf(values.name ?? '')} onChange={setAvatarUrl} />
        </Panel>

        <Panel title="Basics">
          <div className="flex flex-col gap-5">
            <div className="grid gap-5 md:grid-cols-2">
              <Field id="name" label="Full name" error={errors.name?.message}>
                <Input id="name" autoComplete="name" aria-invalid={!!errors.name} aria-describedby={describe('name', !!errors.name)} {...register('name')} />
              </Field>
              <Field id="email" label="Email" error={errors.email?.message}>
                <Input id="email" type="email" autoComplete="email" aria-invalid={!!errors.email} aria-describedby={describe('email', !!errors.email)} {...register('email')} />
              </Field>
            </div>
            <Field id="headline" label="Headline" error={errors.headline?.message} hint="One line that sums up what you do.">
              <Input
                id="headline"
                placeholder="e.g. Applied ML for people-centric products"
                aria-invalid={!!errors.headline}
                aria-describedby={describe('headline', !!errors.headline, true)}
                {...register('headline')}
              />
            </Field>
            <Field id="location" label="Location" error={errors.location?.message}>
              <Input id="location" autoComplete="address-level2" placeholder="City, Country" aria-invalid={!!errors.location} {...register('location')} />
            </Field>
            <Field
              id="bio"
              label="About"
              error={errors.bio?.message}
              labelAction={
                <span className={bioLength > PROFILE_BIO_MAX ? 'text-xs text-destructive' : 'text-xs text-muted-foreground'} aria-live="polite">
                  {bioLength}/{PROFILE_BIO_MAX}
                </span>
              }
            >
              <Textarea
                id="bio"
                rows={4}
                placeholder="A short summary of your experience and interests."
                aria-invalid={!!errors.bio}
                aria-describedby={describe('bio', !!errors.bio)}
                {...register('bio')}
              />
            </Field>
          </div>
        </Panel>

        <Panel title="Career" description="Used to pre-fill job targets when you run a new analysis.">
          <div className="flex flex-col gap-5">
            <div className="grid gap-5 md:grid-cols-2">
              <Field id="role" label="Current role" error={errors.role?.message}>
                <Input id="role" autoComplete="organization-title" aria-invalid={!!errors.role} {...register('role')} />
              </Field>
              <Field id="targetRole" label="Target role" error={errors.targetRole?.message}>
                <Input id="targetRole" placeholder="e.g. Senior Data Scientist" aria-invalid={!!errors.targetRole} {...register('targetRole')} />
              </Field>
            </div>
            <Field
              id="skills"
              label="Skills"
              error={errors.skills?.message}
              hint={`Press Enter to add. Up to ${PROFILE_SKILLS_MAX}.`}
            >
              <Controller
                control={control}
                name="skills"
                render={({ field }) => (
                  <SkillsInput
                    id="skills"
                    value={field.value}
                    onChange={field.onChange}
                    invalid={!!errors.skills}
                    describedBy={describe('skills', !!errors.skills, true)}
                  />
                )}
              />
            </Field>
            <Controller
              control={control}
              name="openToWork"
              render={({ field }) => (
                <div className="flex items-start justify-between gap-6 rounded-lg border border-border p-4">
                  <div className="flex flex-col gap-0.5">
                    <label htmlFor="openToWork" className="text-sm font-medium text-foreground">Open to work</label>
                    <p className="text-xs leading-relaxed text-muted-foreground">Show an availability badge on your profile card.</p>
                  </div>
                  <Switch id="openToWork" checked={field.value} onCheckedChange={field.onChange} />
                </div>
              )}
            />
          </div>
        </Panel>

        <Panel title="Links">
          <div className="grid gap-5 md:grid-cols-2">
            <Field id="website" label="Website" error={errors.website?.message}>
              <Input id="website" type="url" autoComplete="url" placeholder="https://" aria-invalid={!!errors.website} aria-describedby={describe('website', !!errors.website)} {...register('website')} />
            </Field>
            <Field id="linkedin" label="LinkedIn" error={errors.linkedin?.message}>
              <Input id="linkedin" type="url" placeholder="https://linkedin.com/in/" aria-invalid={!!errors.linkedin} aria-describedby={describe('linkedin', !!errors.linkedin)} {...register('linkedin')} />
            </Field>
          </div>
        </Panel>

        <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted-foreground" aria-live="polite">
            {hasChanges ? 'You have unsaved changes.' : 'All changes saved. Profile data lasts for this session only.'}
          </p>
          <div className="flex gap-2">
            <Button type="button" variant="ghost" onClick={discard} disabled={!hasChanges || isSubmitting}>
              Discard
            </Button>
            <Button type="submit" disabled={!hasChanges || isSubmitting}>
              {isSubmitting ? 'Saving…' : 'Save profile'}
            </Button>
          </div>
        </div>
      </div>

      <div className="lg:sticky lg:top-24 lg:self-start">
        <ProfilePreview values={values} initials={initialsOf(values.name ?? '')} avatarUrl={avatarUrl} />
      </div>
    </form>
  )
}
