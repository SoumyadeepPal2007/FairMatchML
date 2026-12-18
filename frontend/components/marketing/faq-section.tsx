import Link from 'next/link'
import { Plus } from 'lucide-react'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { SectionHeading, Serif } from '@/components/marketing/editorial'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'

const FAQS = [
  {
    q: 'Is the match score a prediction that I will be hired?',
    a: 'No. The score estimates textual and semantic relevance between your resume and a job description. It does not predict hiring outcomes, interview performance or job readiness.',
  },
  {
    q: 'What happens to my resume after analysis?',
    a: 'Documents are processed temporarily to extract text and are not used to train models. In this frontend demonstration, files never leave your browser.',
  },
  {
    q: 'Why show three different model scores?',
    a: 'TF-IDF, Sentence-BERT and the hybrid model capture different signals. Showing all three reveals when your experience is described in different words from the job description.',
  },
  {
    q: 'Does a passing counterfactual test prove the model is fair?',
    a: 'No. Counterfactual testing is a controlled diagnostic for specific attributes. It can surface sensitivity, but it cannot rule out every form of bias.',
  },
  {
    q: 'Are the figures on this site real experimental results?',
    a: 'Not yet. All scores, metrics and statistics in this frontend are clearly labeled illustrative data until the FastAPI backend is connected.',
  },
]

export function FaqSection() {
  return (
    <section className="border-t border-border bg-card">
      <div className="mx-auto grid max-w-7xl gap-12 px-5 py-20 md:px-8 md:py-28 lg:grid-cols-[1fr_1.4fr] lg:gap-20">
        <SectionHeading
          index="10"
          eyebrow="FAQ"
          title={
            <>
              Questions, <Serif>answered plainly.</Serif>
            </>
          }
        />
        <Accordion className="w-full">
          {FAQS.map((f, i) => (
            <AccordionItem key={f.q} value={`faq-${i}`}>
              <AccordionTrigger className="py-5 text-base font-medium">{f.q}</AccordionTrigger>
              <AccordionContent className="pb-5 text-sm leading-relaxed text-muted-foreground">{f.a}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  )
}

export function CtaSection() {
  return (
    <section className="border-t border-border">
      <div className="mx-auto flex max-w-7xl flex-col items-center gap-6 px-5 py-20 text-center md:px-8 md:py-28">
        <p className="annotation">Begin</p>
        <h2 className="max-w-3xl text-4xl leading-[1.05] font-normal tracking-tight text-balance text-foreground md:text-6xl">
          See your resume <span className="font-serif italic">the way it deserves</span> to be read.
        </h2>
        <div className="flex flex-wrap justify-center gap-3">
          <Link href="/signup" className={cn(buttonVariants(), 'h-11 gap-3 rounded-full pr-4 pl-5')}>
            Create free account <Plus className="size-4" aria-hidden="true" />
          </Link>
          <Link href="/login?demo=1" className={cn(buttonVariants({ variant: 'outline' }), 'h-11 rounded-full px-5')}>
            Try the demo account
          </Link>
        </div>
        <div className="mt-4 grid w-full max-w-lg grid-cols-1 gap-6 border-t border-border pt-8 sm:grid-cols-2">
          <div className="flex flex-col gap-1">
            <p className="text-xs font-medium tracking-[0.14em] text-foreground uppercase">SUBHASIS ROY</p>
            <a href="mailto:roysubhasis32@gmail.com" className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
              roysubhasis32@gmail.com
            </a>
          </div>
          <div className="flex flex-col gap-1">
            <p className="text-xs font-medium tracking-[0.14em] text-foreground uppercase">SOUMYADEEP PAL</p>
            <a href="mailto:soumyadeepp269@gmail.com" className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
              soumyadeepp269@gmail.com
            </a>
          </div>
        </div>
      </div>
    </section>
  )
}
