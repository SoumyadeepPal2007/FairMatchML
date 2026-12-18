import type { Metadata } from 'next'
import { PageIntro, ProseSection, Serif } from '@/components/marketing/editorial'

export const metadata: Metadata = {
  title: 'Methodology',
  description: 'A clear overview of the five inspectable stages in FairMatchML’s resume and job matching pipeline.',
}

const PIPELINE = [
  { step: 'Parse', body: 'Extract text from PDF/DOCX and segment it into experience, education and skills.' },
  { step: 'Extract', body: 'Identify skills against a curated taxonomy, tagging required versus preferred mentions.' },
  { step: 'Encode', body: 'Represent text as TF-IDF vectors and as SBERT sentence embeddings.' },
  { step: 'Score', body: 'Compute cosine similarity per model and a weighted hybrid score.' },
  { step: 'Explain', body: 'Attach the resume sentence with the highest similarity to each matched skill.' },
]

export default function MethodologyPage() {
  return (
    <>
      <PageIntro
        eyebrow="Methodology · [M-01]"
        title={
          <>
            From raw text to an <Serif>auditable</Serif> score.
          </>
        }
        description="A five-stage, inspectable pipeline for comparing resume and job text."
      />
      <div className="mx-auto max-w-7xl px-5 md:px-8">
        <ProseSection id="pipeline" label="Point 1 · Pipeline" title="Five stages, each inspectable">
          <ol className="flex flex-col divide-y divide-border rounded-xl border border-border bg-card">
            {PIPELINE.map((p, i) => (
              <li key={p.step} className="grid grid-cols-[48px_1fr] gap-3 p-4">
                <span className="font-mono text-sm text-brass">{String(i + 1).padStart(2, '0')}</span>
                <div>
                  <p className="font-medium text-foreground">{p.step}</p>
                  <p className="text-sm leading-relaxed">{p.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </ProseSection>
        <ProseSection id="limitations" label="Limitations" title="What this cannot tell you">
          <ol className="flex list-decimal flex-col gap-3 pl-5 text-sm leading-relaxed text-foreground">
            <li>
              Counterfactual tests show whether changing certain personal details changes a score. They do not prove that the entire system is fair.
            </li>
            <li>
              Small test samples may not provide enough information. A result showing no clear bias does not necessarily mean that no bias exists.
            </li>
            <li>
              A high similarity score does not guarantee that someone is suitable for a job. Scores should support human decisions, not replace human judgement.
            </li>
          </ol>
        </ProseSection>
      </div>
    </>
  )
}
