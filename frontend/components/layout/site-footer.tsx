import Link from 'next/link'
import { Logo } from '@/components/brand/logo'

const COLUMNS = [
  {
    title: 'Product',
    links: [
      { href: '/#product', label: 'Overview' },
      { href: '/#how-it-works', label: 'How it works' },
      { href: '/#models', label: 'Model comparison' },
      { href: '/login', label: 'Demo access' },
    ],
  },
  {
    title: 'Research',
    links: [
      { href: '/methodology', label: 'Methodology' },
      { href: '/methodology#fairness', label: 'Counterfactual testing' },
      { href: '/methodology#limitations', label: 'Limitations' },
    ],
  },
  {
    title: 'Company',
    links: [
      { href: '/about', label: 'About' },
      { href: '/contact', label: 'Contact' },
      { href: '/privacy', label: 'Privacy' },
    ],
  },
]

export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-background">
      <div className="mx-auto flex max-w-7xl flex-col gap-12 px-5 py-14 md:px-8">
        <div className="flex flex-col gap-10 md:flex-row md:justify-between">
          <div className="flex max-w-xs flex-col gap-3">
            <Logo />
            <p className="font-serif text-xl text-foreground italic">Intelligence with integrity.</p>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Explainable resume–job matching with counterfactual fairness auditing.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 md:gap-16">
            {COLUMNS.map((col) => (
              <div key={col.title} className="flex flex-col gap-3">
                <p className="annotation">{col.title}</p>
                <ul className="flex flex-col gap-2">
                  {col.links.map((l) => (
                    <li key={l.href}>
                      <Link href={l.href} className="text-sm text-foreground/80 transition-colors hover:text-foreground">
                        {l.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
        <div className="flex flex-col gap-2 border-t border-border pt-6 text-xs text-muted-foreground sm:flex-row sm:justify-between">
          <p>© 2026 FairMatchML. Frontend demonstration — all scores shown are illustrative.</p>
          <p className="annotation">Section A-1 · Ref FM-2026</p>
        </div>
      </div>
    </footer>
  )
}
