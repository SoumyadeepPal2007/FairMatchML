import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { buttonVariants } from '@/components/ui/button'
import { PageIntro, ProseSection, Serif } from '@/components/marketing/editorial'
import { cn } from '@/lib/utils'

export const metadata: Metadata = {
  title: 'About',
  description: 'Why FairMatchML exists: explainable, auditable resume–job matching for research and education.',
}

const PRINCIPLES = [
  { title: 'Explain every score', body: 'Each matched skill is shown with the resume sentence that supports it.' },
  { title: 'Audit before trusting', body: 'Counterfactual tests make it easy to probe how a model reacts to protected cues.' },
  { title: 'Assist, never decide', body: 'Scores are a reading aid for humans, not an automated hiring decision.' },
]

export default function AboutPage() {
  return (
    <>
      <PageIntro
        eyebrow="About · [A-01]"
        title={
          <>
            Matching that <Serif>shows its work.</Serif>
          </>
        }
        description="FairMatchML is a research prototype exploring how lexical and semantic models can match resumes to jobs transparently — and how to test them for bias."
      />
      <div className="mx-auto max-w-7xl px-5 md:px-8">
 v0/fairmatch-refinement
        <ProseSection label="Motivation" title="Opaque screening tools erode trust">
          <blockquote className="flex flex-col gap-4 border-l-2 border-brass pl-5 text-pretty text-lg leading-relaxed text-foreground">
            <p>“A clearer resume can help the right opportunity find you.”</p>
            <p>“Every skill you build opens another door.”</p>

        <ProseSection label="Motivation" title="Words for the journey">
          <blockquote className="rounded-xl border border-border bg-card p-5 text-base italic leading-relaxed text-foreground">
            “Your resume is not a list of past jobs—it is the story of the problems you know how to solve.”
          </blockquote>
          <blockquote className="rounded-xl border border-border bg-card p-5 text-base italic leading-relaxed text-foreground">
            “Opportunities don&apos;t happen by chance; they open when preparation meets clarity on the page.”
main
          </blockquote>
        </ProseSection>
        <ProseSection label="Principles" title="Three commitments">
          <ul className="grid gap-4 md:grid-cols-3">
            {PRINCIPLES.map((p) => (
              <li key={p.title} className="flex flex-col gap-2 rounded-xl border border-border bg-card p-5">
                <h3 className="font-medium text-foreground">{p.title}</h3>
                <p className="text-sm leading-relaxed">{p.body}</p>
              </li>
            ))}
          </ul>
        </ProseSection>
        <ProseSection label="Status" title="A demonstration, honestly labelled">
          <p>
            This interface runs on a mock service with simulated scores. It is built so a FastAPI backend can be connected without changing the
            UI. Nothing here should be read as an experimental result.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link href="/methodology" className={cn(buttonVariants(), 'gap-1.5')}>
              Read the methodology <ArrowUpRight className="size-4" aria-hidden="true" />
            </Link>
            <Link href="/contact" className={buttonVariants({ variant: 'outline' })}>
              Get in touch
            </Link>
          </div>
        </ProseSection>
      </div>
    </>
  )
}
