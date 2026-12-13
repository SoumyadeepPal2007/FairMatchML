'use client'

import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { CheckCircle2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Field } from '@/components/forms/form-field'
import { contactSchema, type ContactValues } from '@/lib/validation/schemas'

const TOPICS = [
  { value: 'general', label: 'General question' },
  { value: 'research', label: 'Research & methodology' },
  { value: 'partnership', label: 'Collaboration' },
  { value: 'privacy', label: 'Privacy' },
] as const

export function ContactForm() {
  const [sent, setSent] = useState(false)
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ContactValues>({ resolver: zodResolver(contactSchema), defaultValues: { name: '', email: '', message: '' } })

  const onSubmit = async () => {
    await new Promise((r) => setTimeout(r, 600))
    reset()
    setSent(true)
  }

  if (sent) {
    return (
      <div role="status" className="flex flex-col items-start gap-3 rounded-xl border border-border bg-card p-8">
        <CheckCircle2 className="size-6 text-sage" aria-hidden="true" />
        <h2 className="text-lg font-medium text-foreground">Message received</h2>
        <p className="text-sm leading-relaxed text-muted-foreground">Thanks for reaching out. In this demo, nothing was actually sent.</p>
        <Button variant="outline" size="sm" onClick={() => setSent(false)}>
          Send another
        </Button>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-5 rounded-xl border border-border bg-card p-6 md:p-8">
      <div className="grid gap-5 md:grid-cols-2">
        <Field id="c-name" label="Name" error={errors.name?.message}>
          <Input id="c-name" autoComplete="name" aria-invalid={!!errors.name} {...register('name')} />
        </Field>
        <Field id="c-email" label="Email" error={errors.email?.message}>
          <Input id="c-email" type="email" autoComplete="email" aria-invalid={!!errors.email} {...register('email')} />
        </Field>
      </div>
      <Controller
        control={control}
        name="topic"
        render={({ field }) => (
          <Field id="c-topic" label="Topic" error={errors.topic?.message}>
            <Select value={field.value ?? null} onValueChange={(v) => field.onChange(v)}>
              <SelectTrigger id="c-topic" className="w-full" aria-invalid={!!errors.topic}>
                <SelectValue placeholder="Choose a topic">
                  {(v: string | null) => TOPICS.find((t) => t.value === v)?.label ?? 'Choose a topic'}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {TOPICS.map((t) => (
                  <SelectItem key={t.value} value={t.value}>
                    {t.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        )}
      />
      <Field id="c-message" label="Message" error={errors.message?.message}>
        <Textarea id="c-message" rows={6} aria-invalid={!!errors.message} {...register('message')} />
      </Field>
      <Button type="submit" disabled={isSubmitting} className="self-start">
        {isSubmitting ? 'Sending…' : 'Send message'}
      </Button>
    </form>
  )
}
