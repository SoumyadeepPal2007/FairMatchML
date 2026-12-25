import Image from 'next/image'
import Link from 'next/link'
import { ArrowUpRight, Plus } from 'lucide-react'
import { buttonVariants } from '@/components/ui/button'
import { Crosshair } from '@/components/marketing/editorial'
import { cn } from '@/lib/utils'

export function Hero() {
  return (
    <section className="relative overflow-hidden bg-[radial-gradient(ellipse_at_top,color-mix(in_oklab,var(--brass)_12%,transparent),transparent_60%)]">
      <div className="relative mx-auto max-w-7xl px-5 md:px-8">
        <Crosshair className="top-6 left-5 md:left-8" />
        <Crosshair className="top-6 right-5 md:right-8" />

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
              <p className="text-[0.9rem] leading-relaxed text-muted-foreground">
                Every score is traced back to evidence sentences in your resume.
              </p>
              <Link href="/methodology" className="inline-flex items-center gap-1 text-xs font-medium text-foreground">
                Read methodology <ArrowUpRight className="size-3" aria-hidden="true" />
              </Link>
            </div>
          </div>

          <div className="fm-reveal order-1 flex flex-col items-center lg:order-2">
            <div className="relative aspect-[4/3] w-full max-w-3xl overflow-hidden rounded-3xl">
              <Image
                src="/images/hero-banner.jpg"
                alt="FairMatchML resume analysis, ATS score, skill gap, and career readiness overview"
                fill
                priority
                sizes="(min-width: 1024px) 720px, 100vw"
                className="fm-hero-breathe rounded-3xl object-contain"
              />
            </div>
            <div className="-mt-10 flex flex-col items-center gap-6 text-center md:-mt-16">
              <h1 className="text-[3rem] leading-[1.02] font-normal tracking-tight text-balance text-foreground sm:text-6xl md:text-7xl lg:text-[5.5rem]">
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
                <Link
                  href="/signup"
                  className={cn(
                    buttonVariants(),
                    'fm-btn-glow h-12 gap-3 rounded-full pr-5 pl-6 text-base font-medium',
                  )}
                >
                  Create Account (Don&apos;t have an account?) <Plus className="size-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/login?demo=1"
                  className={cn(
                    buttonVariants({ variant: 'outline' }),
                    'fm-btn-glow h-12 gap-2 rounded-full border-border/90 bg-background/80 px-6 text-base font-medium text-foreground',
                  )}
                >
                  Explore Demo <ArrowUpRight className="size-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
