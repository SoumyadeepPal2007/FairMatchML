import { Hero } from '@/components/marketing/hero'
import { ProductPreview } from '@/components/marketing/product-preview'
import { FeatureSections, HowItWorks, ModelSection, ProblemSection, ResponsibleSection } from '@/components/marketing/landing-sections'
import { CtaSection, FaqSection } from '@/components/marketing/faq-section'

export default function HomePage() {
  return (
    <>
      <Hero />
      <div className="pt-16 pb-20 md:pt-20 md:pb-28">
        <ProductPreview />
      </div>
      <ProblemSection />
      <FeatureSections />
      <HowItWorks />
      <ModelSection />
      <ResponsibleSection />
      <FaqSection />
      <CtaSection />
    </>
  )
}
