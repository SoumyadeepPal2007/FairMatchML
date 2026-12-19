import Image from 'next/image'
import { Logo } from '@/components/brand/logo'
import { Crosshair } from '@/components/marketing/editorial'

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-svh lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden overflow-hidden bg-surface lg:block">
        <Image
          src="/images/fairmatch-illustration.jpg"
          alt=""
          fill
          priority
          sizes="50vw"
          className="object-cover"
        />
        <div className="absolute inset-x-0 top-0 flex items-center justify-between p-8">
          <Logo />
          <p className="annotation">Ref · FM-2026</p>
        </div>
        <div className="absolute inset-x-0 bottom-0 flex flex-col gap-3 p-10">
          <p className="max-w-md font-serif text-3xl leading-tight text-navy italic">
            Balance is measured, not assumed.
          </p>
          <p className="annotation text-navy/60">Counterfactual fairness · Explainable matching</p>
        </div>
        <Crosshair className="top-24 left-8" />
        <Crosshair className="right-8 bottom-28" />
      </aside>
      <main className="flex flex-col">
        <div className="flex items-center justify-between p-5 lg:hidden">
          <Logo />
        </div>
        <div className="flex flex-1 items-center justify-center px-5 py-10 md:px-10">
          <div className="fm-reveal w-full max-w-sm rounded-2xl border border-border/70 bg-card/85 p-6 shadow-sm backdrop-blur-md md:p-8">
            {children}
          </div>
        </div>
      </main>
    </div>
  )
}
