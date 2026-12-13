import type { Metadata } from 'next'
import { PageIntro, ProseSection, Serif } from '@/components/marketing/editorial'

export const metadata: Metadata = {
  title: 'Methodology',
  description: 'How FairMatchML parses resumes, scores matches with TF-IDF, SBERT and a hybrid model, and runs counterfactual fairness audits.',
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
        description="A five-stage pipeline, three complementary models and a counterfactual protocol for probing bias."
      />
      <div className="mx-auto max-w-7xl px-5 md:px-8">
        <ProseSection id="pipeline" label="01 · Pipeline" title="Five stages, each inspectable">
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
        <ProseSection id="models" label="02 · Models" title="Lexical, semantic, hybrid">
          <p>
            <strong className="font-medium text-foreground">TF-IDF</strong> weights exact term overlap. It is fast and fully transparent, but misses
            synonyms.
          </p>
          <p>
            <strong className="font-medium text-foreground">SBERT</strong> embeds sentences so that “led a team” and “managed engineers” sit close
            together, at the cost of interpretability.
          </p>
          <p>
            <strong className="font-medium text-foreground">Hybrid</strong> combines both: <span className="font-mono text-sm text-foreground">score = α·SBERT + (1 − α)·TF-IDF</span>, with α tuned on held-out data.
          </p>
        </ProseSection>
        <ProseSection id="fairness" label="03 · Fairness" title="Counterfactual testing">
          <p>
            For a fixed resume, we change exactly one protected cue — a name, gendered pronouns, a university or a location — and re-score. The paired
            difference isolates that cue&apos;s effect.
          </p>
          <p>
            Across variants we report the mean paired difference, a two-sided sign-flip permutation test and a bootstrap 95% confidence interval.
          </p>
        </ProseSection>
        <ProseSection id="limitations" label="04 · Limitations" title="What this cannot tell you">
          <p>Counterfactual tests detect sensitivity to specific cues; they do not prove a system is fair overall.</p>
          <p>Small numbers of variants have low statistical power. A non-significant result is inconclusive, not exculpatory.</p>
          <p>Similarity is not suitability. Scores should support, never replace, human judgement.</p>
        </ProseSection>
      </div>
    </>
  )
}
