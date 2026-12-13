import Image from 'next/image'
import Link from 'next/link'
import { ArrowUpRight, Plus } from 'lucide-react'
import { buttonVariants } from '@/components/ui/button'
import { Crosshair } from '@/components/marketing/editorial'
import { cn } from '@/lib/utils'

export function Hero() {
  return (
    <section className="relative overflow-hidden">
      <div className="relative mx-auto max-w-7xl px-5 md:px-8">
        <Crosshair className="top-6 left-5 md:left-8" />
        <Crosshair className="top-6 right-5 md:right-8" />

        <p
          aria-hidden="true"
          className="annotation absolute top-1/2 left-2 hidden -translate-y-1/2 -rotate-90 origin-center xl:block"
        >
          Resume · Job · Fairness
        </p>
        <p
          aria-hidden="true"
          className="annotation absolute top-1/2 right-0 hidden -translate-y-1/2 rotate-90 origin-center xl:block"
        >
          FairMatchML — Explainable Matching
        </p>

        <div className="relative grid gap-8 pt-14 md:pt-16 lg:grid-cols-[200px_1fr_200px]">
          <div className="order-2 hidden flex-col gap-10 pt-8 lg:order-1 lg:flex">
            <div className="flex flex-col gap-3">
              <p className="annotation flex justify-between">
                Explainable matching <span className="text-foreground/40">[01]</span>
              </p>
              <p className="text-[0.8125rem] leading-relaxed text-muted-foreground">
                Every score is traced back to evidence sentences in your resume.
              </p>
              <Link href="/methodology" className="inline-flex items-center gap-1 text-xs font-medium text-foreground">
                Read methodology <ArrowUpRight className="size-3" aria-hidden="true" />
              </Link>
            </div>
            <div className="flex flex-col gap-3">
              <p className="annotation flex justify-between">
                Fairness by test <span className="text-foreground/40">[02]</span>
              </p>
              <p className="text-[0.8125rem] leading-relaxed text-muted-foreground">
                Counterfactual experiments probe how names, gender cues and colleges move a score.
              </p>
              <Link href="/methodology#fairness" className="inline-flex items-center gap-1 text-xs font-medium text-foreground">
                See the lab <ArrowUpRight className="size-3" aria-hidden="true" />
              </Link>
            </div>
          </div>

          <div className="order-1 flex flex-col items-center lg:order-2">
            <div className="relative aspect-[4/3] w-full max-w-3xl">
              <Image
                src="/images/hero-sculpture.png"
                alt="Sculpture of travertine stone beams joined by clear cast-glass blocks and thin brass inlays"
                fill
                priority
                sizes="(min-width: 1024px) 720px, 100vw"
                className="object-contain mix-blend-multiply dark:mix-blend-normal dark:opacity-90"
              />
            </div>
            <div className="-mt-10 flex flex-col items-center gap-6 text-center md:-mt-16">
              <h1 className="text-[2.6rem] leading-[1.02] font-normal tracking-tight text-balance text-foreground sm:text-6xl md:text-7xl">
                Your skills deserve
                <br />
                <span className="font-semibold">a fairer </span>
                <span className="font-serif italic">measure.</span>
              </h1>
              <p className="max-w-xl text-base leading-relaxed text-pretty text-muted-foreground md:text-lg">
                Understand your resume beyond keywords. Discover meaningful job matches, identify skill gaps and examine the
                fairness of every result.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <Link href="/signup" className={cn(buttonVariants(), 'h-11 gap-3 rounded-full pr-4 pl-5 text-sm')}>
                  Get Started <Plus className="size-4" aria-hidden="true" />
                </Link>
                <Link href="/login?demo=1" className={cn(buttonVariants({ variant: 'ghost' }), 'h-11 gap-2 rounded-full px-5 text-sm')}>
                  Explore Demo <ArrowUpRight className="size-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>

          <div className="order-3 hidden flex-col gap-3 pt-8 lg:flex">
            <p className="annotation">[Models · FM-2026]</p>
            <ul className="flex flex-col gap-1 text-[0.6875rem] font-medium tracking-[0.14em] text-muted-foreground uppercase">
              <li>TF-IDF lexical</li>
              <li>Sentence-BERT semantic</li>
              <li>Hybrid weighted</li>
              <li>Counterfactual audit</li>
            </ul>
            <div className="my-2 h-px w-full bg-border" />
            <Link href="/#models" className="annotation inline-flex items-center gap-1 text-foreground">
              Compare models <Plus className="size-3" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}
