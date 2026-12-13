'use client'

import { useRef } from 'react'
import { toast } from 'sonner'
import { Camera, Trash2 } from 'lucide-react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'

const MAX_AVATAR_BYTES = 2 * 1024 * 1024
const ACCEPTED = ['image/png', 'image/jpeg', 'image/webp']

interface AvatarPickerProps {
  url?: string
  initials: string
  onChange: (url: string | undefined) => void
}

export function AvatarPicker({ url, initials, onChange }: AvatarPickerProps) {
  const inputRef = useRef<HTMLInputElement>(null)

  const handleFile = (file: File | undefined) => {
    if (!file) return
    if (!ACCEPTED.includes(file.type)) {
      toast.error('Use a PNG, JPG or WebP image')
      return
    }
    if (file.size > MAX_AVATAR_BYTES) {
      toast.error('Images must be under 2 MB')
      return
    }
    const reader = new FileReader()
    reader.onload = () => onChange(typeof reader.result === 'string' ? reader.result : undefined)
    reader.readAsDataURL(file)
  }

  return (
    <div className="flex items-center gap-5">
      <Avatar className="size-20">
        {url && <AvatarImage src={url} alt="Your profile photo" />}
        <AvatarFallback className="bg-navy text-xl font-medium text-ivory">{initials}</AvatarFallback>
      </Avatar>
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" size="sm" className="gap-1.5" onClick={() => inputRef.current?.click()}>
            <Camera className="size-4" aria-hidden="true" />
            {url ? 'Change photo' : 'Upload photo'}
          </Button>
          {url && (
            <Button type="button" variant="ghost" size="sm" className="gap-1.5 text-muted-foreground" onClick={() => onChange(undefined)}>
              <Trash2 className="size-4" aria-hidden="true" />
              Remove
            </Button>
          )}
        </div>
        <p className="text-xs text-muted-foreground">PNG, JPG or WebP, up to 2 MB. Never used for scoring.</p>
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPTED.join(',')}
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          onChange={(e) => {
            handleFile(e.target.files?.[0])
            e.target.value = ''
          }}
        />
      </div>
    </div>
  )
}
