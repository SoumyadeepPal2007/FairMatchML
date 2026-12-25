'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState } from 'react'
import { Menu } from 'lucide-react'
import { Logo } from '@/components/brand/logo'
import { Button, buttonVariants } from '@/components/ui/button'
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { useAuth } from '@/context/auth-context'
import { cn } from '@/lib/utils'

const LINKS = [
  { href: '/#product', label: 'Product' },
  { href: '/#how-it-works', label: 'How It Works' },
  { href: '/methodology', label: 'Methodology' },
  { href: '/about', label: 'About' },
]

export function PublicNav() {
  const pathname = usePathname()
  const { isAuthenticated } = useAuth()
  const [open, setOpen] = useState(false)

  const isActive = (href: string) => !href.startsWith('/#') && pathname === href

  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-6 px-5 md:px-8">
        <Logo />
        <nav aria-label="Primary" className="hidden items-center gap-2 md:flex lg:gap-3">
          {LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              aria-current={isActive(link.href) ? 'page' : undefined}
              className={cn(
                'fm-btn-glow rounded-full px-3.5 py-2 text-sm font-medium whitespace-nowrap hover:bg-accent/80 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                isActive(link.href) ? 'bg-accent text-foreground' : 'text-foreground/80',
              )}
            >
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="hidden items-center gap-2.5 md:flex">
          {isAuthenticated ? (
            <Link href="/app/dashboard" className={cn(buttonVariants(), 'fm-btn-glow h-10 rounded-full px-5 text-sm')}>
              Open dashboard
            </Link>
          ) : (
            <>
              <Link
                href="/login"
                className={cn(
                  buttonVariants({ variant: 'outline' }),
                  'fm-btn-glow h-10 rounded-full border-border/90 bg-background/80 px-5 text-sm font-medium text-foreground',
                )}
              >
                Sign In
              </Link>
              <Link
                href="/signup"
                className={cn(
                  buttonVariants(),
                  'fm-btn-glow h-10 rounded-full px-5 text-sm font-medium',
                )}
              >
                Create Account (Don&apos;t have an account?)
              </Link>
            </>
          )}
        </div>
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger render={<Button variant="ghost" size="icon" className="md:hidden" aria-label="Open menu" />}>
            <Menu />
          </SheetTrigger>
          <SheetContent side="right" className="w-[85vw] max-w-sm bg-background p-6">
            <SheetTitle className="sr-only">Navigation</SheetTitle>
            <Logo />
            <nav aria-label="Mobile" className="mt-6 flex flex-col">
              {LINKS.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setOpen(false)}
                  className="border-b border-border py-3.5 text-base text-foreground"
                >
                  {link.label}
                </Link>
              ))}
              <Link href="/contact" onClick={() => setOpen(false)} className="border-b border-border py-3.5 text-base text-foreground">
                Contact
              </Link>
            </nav>
            <div className="mt-6 flex flex-col gap-2">
              {isAuthenticated ? (
                <Link href="/app/dashboard" onClick={() => setOpen(false)} className={cn(buttonVariants(), 'h-11 rounded-full')}>
                  Open dashboard
                </Link>
              ) : (
                <>
                  <Link
                    href="/signup"
                    onClick={() => setOpen(false)}
                    className={cn(
                      buttonVariants(),
                      'h-auto min-h-12 rounded-full px-5 py-2.5 text-center text-sm shadow-[0_0_18px_rgba(195,155,101,0.25)] transition-all duration-200 active:scale-[0.98]',
                    )}
                  >
                    Create Account (Don&apos;t have an account?)
                  </Link>
                  <Link
                    href="/login"
                    onClick={() => setOpen(false)}
                    className={cn(
                      buttonVariants({ variant: 'outline' }),
                      'h-12 rounded-full px-5 text-base transition-all duration-200 active:scale-[0.98]',
                    )}
                  >
                    Sign In
                  </Link>
                </>
              )}
            </div>
          </SheetContent>
        </Sheet>
      </div>
    </header>
  )
}
