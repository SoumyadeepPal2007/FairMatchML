'use client'

import { useState } from 'react'
import { Plus, X } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { PROFILE_SKILLS_MAX } from '@/lib/validation/schemas'

interface SkillsInputProps {
  id: string
  value: string[]
  onChange: (skills: string[]) => void
  invalid?: boolean
  describedBy?: string
}

export function SkillsInput({ id, value, onChange, invalid, describedBy }: SkillsInputProps) {
  const [draft, setDraft] = useState('')
  const atLimit = value.length >= PROFILE_SKILLS_MAX

  const add = () => {
    const skill = draft.trim().slice(0, 40)
    if (!skill || atLimit) return
    if (!value.some((s) => s.toLowerCase() === skill.toLowerCase())) onChange([...value, skill])
    setDraft('')
  }

  const remove = (skill: string) => onChange(value.filter((s) => s !== skill))

  return (
    <div className="flex flex-col gap-3">
      <div className="flex gap-2">
        <Input
          id={id}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== 'Enter' || e.nativeEvent.isComposing || e.keyCode === 229) return
            e.preventDefault()
            add()
          }}
          placeholder={atLimit ? 'Skill limit reached' : 'e.g. Kubernetes'}
          disabled={atLimit}
          maxLength={40}
          aria-invalid={invalid}
          aria-describedby={describedBy}
        />
        <Button type="button" variant="outline" onClick={add} disabled={!draft.trim() || atLimit} className="gap-1.5">
          <Plus className="size-4" aria-hidden="true" />
          Add
        </Button>
      </div>
      {value.length > 0 && (
        <ul className="flex flex-wrap gap-2" aria-label="Your skills">
          {value.map((skill) => (
            <li
              key={skill}
              className="flex items-center gap-1 rounded-full border border-border bg-muted py-1 pr-1 pl-3 text-xs font-medium text-foreground"
            >
              {skill}
              <button
                type="button"
                onClick={() => remove(skill)}
                aria-label={`Remove ${skill}`}
                className="flex size-5 items-center justify-center rounded-full text-muted-foreground hover:bg-background hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              >
                <X className="size-3" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
