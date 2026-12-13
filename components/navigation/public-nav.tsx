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
        <nav aria-label="Primary" className="hidden items-center gap-5 md:flex lg:gap-8">
          {LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              aria-current={isActive(link.href) ? 'page' : undefined}
              className={cn(
                'text-sm whitespace-nowrap transition-colors hover:text-foreground',
                isActive(link.href) ? 'font-medium text-foreground' : 'text-muted-foreground',
              )}
            >
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="hidden items-center gap-2 md:flex">
          {isAuthenticated ? (
            <Link href="/app/dashboard" className={cn(buttonVariants(), 'h-9 rounded-full px-4')}>
              Open dashboard
            </Link>
          ) : (
            <>
              <Link href="/login" className={cn(buttonVariants({ variant: 'ghost' }), 'h-9 rounded-full px-4')}>
                Sign In
              </Link>
              <Link href="/signup" className={cn(buttonVariants(), 'h-9 rounded-full px-4')}>
                Get Started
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
                  <Link href="/signup" onClick={() => setOpen(false)} className={cn(buttonVariants(), 'h-11 rounded-full')}>
                    Get Started
                  </Link>
                  <Link href="/login" onClick={() => setOpen(false)} className={cn(buttonVariants({ variant: 'outline' }), 'h-11 rounded-full')}>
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
