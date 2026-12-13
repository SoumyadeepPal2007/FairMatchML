import type { Metadata } from 'next'
import { PageIntro } from '@/components/marketing/editorial'
import { ContactForm } from '@/components/forms/contact-form'

export const metadata: Metadata = {
  title: 'Contact',
  description: 'Get in touch with the FairMatchML research team.',
}

export default function ContactPage() {
  return (
    <>
      <PageIntro eyebrow="Contact · [C-01]" title="Talk to the research team." description="Questions about the methodology, collaboration ideas or feedback on the demo — we read everything." />
      <div className="mx-auto grid max-w-7xl gap-12 px-5 py-14 md:grid-cols-[1fr_1.4fr] md:px-8">
        <dl className="flex flex-col gap-6 text-sm">
          <div>
            <dt className="annotation">Email</dt>
            <dd className="mt-1 text-foreground">research@fairmatchml.dev</dd>
          </div>
          <div>
            <dt className="annotation">Response time</dt>
            <dd className="mt-1 text-foreground">Usually within two working days</dd>
          </div>
          <div>
            <dt className="annotation">Note</dt>
            <dd className="mt-1 leading-relaxed text-muted-foreground">In this demo, messages are validated but not sent.</dd>
          </div>
        </dl>
        <ContactForm />
      </div>
    </>
  )
}
