import type { Metadata } from 'next'
import { PageIntro, ProseSection } from '@/components/marketing/editorial'

export const metadata: Metadata = {
  title: 'Privacy',
  description: 'How the FairMatchML demo handles resumes and account data.',
}

export default function PrivacyPage() {
  return (
    <>
      <PageIntro
        eyebrow="Privacy · Last updated Dec 2026"
        title="Your resume stays in your browser."
        description="This demo runs entirely client-side on a mock service. Here is exactly what that means."
      />
      <div className="mx-auto max-w-7xl px-5 md:px-8">
        <ProseSection label="Uploads" title="No files leave your device">
          <p>In demo mode, uploaded resumes are read only for their name and size. Their contents are never transmitted or stored on a server.</p>
        </ProseSection>
        <ProseSection label="Accounts" title="Session-only accounts">
          <p>Sign-in is simulated. Your profile and analysis history live in memory and are cleared when you refresh or close the tab.</p>
        </ProseSection>
        <ProseSection label="Live backend" title="When a real API is connected">
          <p>
            If an operator connects a FastAPI backend, their own privacy policy governs processing. Resumes should be deleted after analysis unless you
            explicitly opt in to retention.
          </p>
        </ProseSection>
      </div>
    </>
  )
}
