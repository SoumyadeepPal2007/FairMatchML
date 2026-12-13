import Image from 'next/image'
import Link from 'next/link'
import { ArrowUpRight, Check, Minus } from 'lucide-react'
import { SectionHeading, Serif } from '@/components/marketing/editorial'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'

export function ProblemSection() {
  return (
    <section id="product" className="scroll-mt-20 border-t border-border">
      <div className="mx-auto grid max-w-7xl gap-12 px-5 py-20 md:px-8 md:py-28 lg:grid-cols-2 lg:gap-20">
        <SectionHeading
          index="03"
          eyebrow="The problem"
          title={
            <>
              Keyword filters read words. <Serif>They miss the work.</Serif>
            </>
          }
          description="Traditional applicant tracking systems reward exact term overlap. A candidate who “forecasted customer attrition” can lose to one who simply wrote “churn” — and nobody can see why."
        />
        <div className="grid gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-2">
          <div className="flex flex-col gap-4 bg-card p-6">
            <p className="annotation">Keyword matching</p>
            <ul className="flex flex-col gap-3 text-sm text-muted-foreground">
              {['Exact term overlap only', 'Opaque pass/fail outcomes', 'Paraphrase treated as absence', 'Bias never measured'].map((t) => (
                <li key={t} className="flex gap-2.5">
                  <Minus className="mt-0.5 size-4 shrink-0 text-brass" aria-hidden="true" />
                  {t}
                </li>
              ))}
            </ul>
          </div>
          <div className="flex flex-col gap-4 bg-card p-6">
            <p className="annotation text-sage">FairMatchML</p>
            <ul className="flex flex-col gap-3 text-sm text-foreground">
              {['Semantic similarity of meaning', 'Evidence for every skill', 'Required vs preferred weighting', 'Counterfactual fairness tests'].map((t) => (
                <li key={t} className="flex gap-2.5">
                  <Check className="mt-0.5 size-4 shrink-0 text-sage" aria-hidden="true" />
                  {t}
                </li>
              ))}
            </ul>
          </div>
          <blockquote className="bg-surface p-6 sm:col-span-2">
            <p className="font-serif text-xl leading-snug text-foreground italic md:text-2xl">
              {'“Forecasted customer attrition” and “built churn models” describe the same skill. Only one survives a keyword filter.'}
            </p>
          </blockquote>
        </div>
      </div>
    </section>
  )
}

const FEATURES = [
  {
    index: '04',
    title: 'Explainable Resume–Job Matching',
    body: 'Each matched skill links to the exact resume sentence that supports it, with a similarity value and a plain-language explanation. You see the reasoning, not just the number.',
    points: ['Evidence sentences per skill', 'Per-model score breakdown', 'Readable match summary'],
  },
  {
    index: '05',
    title: 'Intelligent Skill-Gap Analysis',
    body: 'Missing skills are ranked by importance and split into required and preferred, so effort goes where it matters most — alongside sample learning paths.',
    points: ['High, medium, low priority', 'Why each skill matters', 'Learning recommendations'],
  },
  {
    index: '06',
    title: 'Counterfactual Fairness Auditing',
    body: 'Change only a name, gender cue or college and re-score. Paired differences, permutation tests and confidence intervals reveal whether irrelevant attributes move results.',
    points: ['Controlled single-attribute edits', 'Permutation-test p-values', 'Bootstrap confidence intervals'],
  },
]

export function FeatureSections() {
  return (
    <section className="border-t border-border bg-card">
      <div className="mx-auto flex max-w-7xl flex-col px-5 py-20 md:px-8 md:py-28">
        <SectionHeading
          eyebrow="Capabilities"
          title={
            <>
              Three instruments for a <Serif>clearer</Serif> match.
            </>
          }
        />
        <div className="mt-14 grid gap-px overflow-hidden rounded-xl border border-border bg-border lg:grid-cols-3">
          {FEATURES.map((f) => (
            <article key={f.title} className="flex flex-col gap-5 bg-card p-7 md:p-8">
              <p className="annotation">[{f.index}]</p>
              <h3 className="text-xl font-medium tracking-tight text-foreground">{f.title}</h3>
              <p className="text-sm leading-relaxed text-muted-foreground">{f.body}</p>
              <ul className="mt-auto flex flex-col gap-2 border-t border-border pt-5">
                {f.points.map((p) => (
                  <li key={p} className="flex items-center gap-2 text-sm text-foreground">
                    <span className="size-1 rounded-full bg-brass" aria-hidden="true" />
                    {p}
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}

const STEPS = [
  { step: 'Stage 1', title: 'Upload your resume', body: 'Drop a PDF or DOCX and paste the job description you are targeting.' },
  { step: 'Stage 2', title: 'Analyze job relevance', body: 'Three models score the pair — lexical, semantic and a weighted hybrid.' },
  { step: 'Stage 3', title: 'Understand and improve', body: 'Review evidence, close prioritized skill gaps and audit the result for bias.' },
]

export function HowItWorks() {
  return (
    <section id="how-it-works" className="scroll-mt-20 border-t border-border">
      <div className="mx-auto flex max-w-7xl flex-col px-5 py-20 md:px-8 md:py-28">
        <SectionHeading
          index="07"
          eyebrow="How it works"
          title={
            <>
              From document to decision, <Serif>in three stages.</Serif>
            </>
          }
        />
        <ol className="mt-14 grid gap-10 md:grid-cols-3 md:gap-8">
          {STEPS.map((s, i) => (
            <li key={s.step} className="relative flex flex-col gap-3 border-t border-foreground/80 pt-6">
              <span className="annotation">{s.step}</span>
              <h3 className="text-xl font-medium text-foreground">{s.title}</h3>
              <p className="text-sm leading-relaxed text-muted-foreground">{s.body}</p>
              {i < STEPS.length - 1 && (
                <ArrowUpRight className="absolute top-6 right-0 hidden size-4 rotate-45 text-muted-foreground md:block" aria-hidden="true" />
              )}
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

const MODEL_ROWS = [
  { name: 'TF-IDF', kind: 'Lexical', strength: 'Fast, transparent term weighting', weakness: 'Misses paraphrase', f1: 0.53 },
  { name: 'Sentence-BERT', kind: 'Semantic', strength: 'Understands meaning across wording', weakness: 'Can absorb bias from pretraining', f1: 0.7 },
  { name: 'Hybrid', kind: 'Weighted blend', strength: 'Balances evidence, meaning and coverage', weakness: 'Requires weight calibration', f1: 0.73 },
]

export function ModelSection() {
  return (
    <section id="models" className="scroll-mt-20 border-t border-border bg-navy text-ivory">
      <div className="mx-auto flex max-w-7xl flex-col gap-12 px-5 py-20 md:px-8 md:py-28">
        <div className="flex flex-col gap-4">
          <p className="annotation text-ivory/60">
            Model comparison <span className="text-ivory/30">[08]</span>
          </p>
          <h2 className="max-w-3xl text-3xl leading-[1.1] font-medium tracking-tight text-balance md:text-[2.75rem]">
            Three models, <span className="font-serif font-normal italic text-brass">compared side by side.</span>
          </h2>
          <p className="max-w-2xl text-base leading-relaxed text-ivory/70">
            No single model is right for every role. FairMatchML shows each score so you can see where lexical and semantic views agree — and where they diverge.
          </p>
        </div>
        <div className="overflow-x-auto rounded-xl border border-ivory/15">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b border-ivory/15 text-ivory/60">
                <th scope="col" className="px-5 py-3.5 font-medium">Model</th>
                <th scope="col" className="px-5 py-3.5 font-medium">Approach</th>
                <th scope="col" className="px-5 py-3.5 font-medium">Strength</th>
                <th scope="col" className="px-5 py-3.5 font-medium">Limitation</th>
                <th scope="col" className="px-5 py-3.5 text-right font-medium">F1 (illustrative)</th>
              </tr>
            </thead>
            <tbody>
              {MODEL_ROWS.map((m) => (
                <tr key={m.name} className="border-b border-ivory/10 last:border-0">
                  <th scope="row" className="px-5 py-4 font-medium">{m.name}</th>
                  <td className="px-5 py-4 text-ivory/70">{m.kind}</td>
                  <td className="px-5 py-4 text-ivory/70">{m.strength}</td>
                  <td className="px-5 py-4 text-ivory/70">{m.weakness}</td>
                  <td className="px-5 py-4 text-right">
                    <div className="flex items-center justify-end gap-3">
                      <div className="hidden h-1 w-24 rounded-full bg-ivory/15 sm:block">
                        <div className="h-1 rounded-full bg-brass" style={{ width: `${m.f1 * 100}%` }} />
                      </div>
                      <span className="tabular font-medium">{m.f1.toFixed(2)}</span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-ivory/50">Values are demonstration figures, not measured experimental results.</p>
      </div>
    </section>
  )
}

export function ResponsibleSection() {
  return (
    <section className="border-t border-border">
      <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 py-20 md:px-8 md:py-28 lg:grid-cols-2 lg:gap-20">
        <div className="relative order-2 aspect-[4/5] overflow-hidden rounded-xl bg-surface lg:order-1">
          <Image
            src="/images/auth-still-life.png"
            alt="Still life of a travertine cylinder and fluted glass vessel balancing a glass plate with a brass sphere"
            fill
            sizes="(min-width: 1024px) 560px, 100vw"
            className="object-cover"
          />
        </div>
        <div className="order-1 flex flex-col gap-8 lg:order-2">
          <SectionHeading
            index="09"
            eyebrow="Responsible AI"
            title={
              <>
                Transparency is <Serif>the product.</Serif>
              </>
            }
            description="We treat explainability and fairness as first-class outputs, not compliance afterthoughts."
          />
          <dl className="grid gap-6 sm:grid-cols-2">
            {[
              ['Evidence first', 'No score is shown without the resume text that produced it.'],
              ['Measured, not assumed', 'Fairness is tested with controlled counterfactuals and statistics.'],
              ['Honest limits', 'Counterfactual tests are diagnostics, never proof of complete fairness.'],
              ['Minimal data', 'Documents are processed temporarily and never used for training.'],
            ].map(([t, d]) => (
              <div key={t} className="flex flex-col gap-1.5 border-t border-border pt-4">
                <dt className="font-medium text-foreground">{t}</dt>
                <dd className="text-sm leading-relaxed text-muted-foreground">{d}</dd>
              </div>
            ))}
          </dl>
          <Link href="/privacy" className={cn(buttonVariants({ variant: 'outline' }), 'h-10 w-fit gap-2 rounded-full px-5')}>
            Read our privacy approach <ArrowUpRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  )
}
