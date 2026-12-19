import { cn } from '@/lib/utils'

/** Drafting crosshair placed at frame corners, echoing the reference composition. */
export function Crosshair({ className }: { className?: string }) {
  return (
    <span aria-hidden="true" className={cn('pointer-events-none absolute size-3', className)}>
      <span className="absolute top-1/2 left-0 h-px w-full bg-foreground/30" />
      <span className="absolute top-0 left-1/2 h-full w-px bg-foreground/30" />
    </span>
  )
}

export function SectionHeading({
  index,
  eyebrow,
  title,
  description,
  align = 'left',
  className,
}: {
  index?: string
  eyebrow: string
  title: React.ReactNode
  description?: string
  align?: 'left' | 'center'
  className?: string
}) {
  return (
    <div className={cn('fm-reveal flex flex-col gap-4', align === 'center' && 'items-center text-center', className)}>
      <p className="annotation flex items-center gap-3">
        {eyebrow}
        {index && <span className="text-foreground/40">[{index}]</span>}
      </p>
      <h2 className="max-w-3xl text-3xl leading-[1.1] font-medium tracking-tight text-balance text-foreground md:text-[2.85rem]">
        {title}
      </h2>
      {description && <p className="max-w-2xl text-[1.0625rem] leading-[1.7] text-pretty text-muted-foreground">{description}</p>}
    </div>
  )
}

export function Serif({ children }: { children: React.ReactNode }) {
  return <span className="font-serif font-normal italic">{children}</span>
}

export function ProseSection({ id, label, title, children }: { id?: string; label: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="fm-reveal scroll-mt-24 grid gap-6 border-t border-border py-14 md:grid-cols-[220px_1fr] md:gap-12">
      <p className="annotation pt-1.5">{label}</p>
      <div className="flex flex-col gap-5">
        <h2 className="text-2xl font-medium tracking-tight text-balance text-foreground md:text-[2rem]">{title}</h2>
        <div className="flex max-w-3xl flex-col gap-4 text-[1.0625rem] leading-[1.75] text-pretty text-muted-foreground">{children}</div>
      </div>
    </section>
  )
}

export function PageIntro({ eyebrow, title, description }: { eyebrow: string; title: React.ReactNode; description: string }) {
  return (
    <section className="fm-reveal relative border-b border-border">
      <div className="mx-auto flex max-w-7xl flex-col gap-5 px-5 pt-16 pb-14 md:px-8 md:pt-24 md:pb-20">
        <p className="annotation">{eyebrow}</p>
        <h1 className="max-w-4xl text-4xl leading-[1.06] font-medium tracking-tight text-balance text-foreground md:text-6xl">{title}</h1>
        <p className="max-w-2xl text-lg leading-[1.7] text-pretty text-muted-foreground md:text-[1.2rem]">{description}</p>
      </div>
    </section>
  )
}
