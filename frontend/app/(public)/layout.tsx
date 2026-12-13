import { PublicNav } from '@/components/navigation/public-nav'
import { SiteFooter } from '@/components/layout/site-footer'

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-svh flex-col">
      <PublicNav />
      <main className="flex-1">{children}</main>
      <SiteFooter />
    </div>
  )
}
