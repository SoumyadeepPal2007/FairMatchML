import { Globe, Link2, MapPin, ShieldCheck, Target } from 'lucide-react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import type { ProfileDetailsValues } from '@/lib/validation/schemas'

function hostOf(url: string) {
  try {
    return new URL(url).host.replace(/^www\./, '') + new URL(url).pathname.replace(/\/$/, '')
  } catch {
    return url
  }
}

interface ProfilePreviewProps {
  values: ProfileDetailsValues
  initials: string
  avatarUrl?: string
}

export function ProfilePreview({ values, initials, avatarUrl }: ProfilePreviewProps) {
  const { name, headline, role, targetRole, location, bio, website, linkedin, skills, openToWork } = values

  return (
    <aside aria-label="Profile preview" className="flex flex-col gap-4">
      <p className="annotation">Live preview</p>
      <div className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="h-16 bg-navy" aria-hidden="true" />
        <div className="flex flex-col gap-4 px-5 pb-5">
          <div className="-mt-8 flex items-end justify-between gap-3">
            <Avatar className="size-16 ring-4 ring-card">
              {avatarUrl && <AvatarImage src={avatarUrl} alt="" />}
              <AvatarFallback className="bg-navy text-lg font-medium text-ivory">{initials}</AvatarFallback>
            </Avatar>
            {openToWork && (
              <span className="flex items-center gap-1.5 rounded-full bg-sage/15 px-2.5 py-1 text-xs font-medium text-sage">
                <span className="size-1.5 rounded-full bg-sage" aria-hidden="true" />
                Open to work
              </span>
            )}
          </div>

          <div className="flex flex-col gap-1">
            <h2 className="text-lg font-semibold tracking-tight text-balance text-foreground">{name || 'Your name'}</h2>
            <p className="text-sm leading-relaxed text-pretty text-muted-foreground">
              {headline || role || 'Add a headline to introduce yourself'}
            </p>
          </div>

          {(location || targetRole) && (
            <ul className="flex flex-col gap-1.5 text-xs text-muted-foreground">
              {targetRole && (
                <li className="flex items-center gap-2">
                  <Target className="size-3.5" aria-hidden="true" />
                  Targeting {targetRole}
                </li>
              )}
              {location && (
                <li className="flex items-center gap-2">
                  <MapPin className="size-3.5" aria-hidden="true" />
                  {location}
                </li>
              )}
            </ul>
          )}

          {bio && <p className="text-sm leading-relaxed text-pretty text-foreground">{bio}</p>}

          {skills.length > 0 && (
            <ul className="flex flex-wrap gap-1.5" aria-label="Skills">
              {skills.map((s) => (
                <li key={s} className="rounded-md bg-muted px-2 py-0.5 text-xs text-foreground">
                  {s}
                </li>
              ))}
            </ul>
          )}

          {(website || linkedin) && (
            <ul className="flex flex-col gap-1.5 border-t border-border pt-4 text-xs">
              {website && (
                <li className="flex min-w-0 items-center gap-2 text-muted-foreground">
                  <Globe className="size-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">{hostOf(website)}</span>
                </li>
              )}
              {linkedin && (
                <li className="flex min-w-0 items-center gap-2 text-muted-foreground">
                  <Link2 className="size-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">{hostOf(linkedin)}</span>
                </li>
              )}
            </ul>
          )}
        </div>
      </div>

      <div className="flex gap-3 rounded-xl border border-border bg-muted/50 p-4">
        <ShieldCheck className="mt-0.5 size-4 shrink-0 text-sage" aria-hidden="true" />
        <p className="text-xs leading-relaxed text-muted-foreground">
          Your name, photo and location are shown to you only. FairMatchML scores resumes on skills and experience, never on identity cues.
        </p>
      </div>
    </aside>
  )
}
