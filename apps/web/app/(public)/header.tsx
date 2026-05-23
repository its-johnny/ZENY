'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Button } from '@zeny/ui';
import { Ticket } from 'lucide-react';
import { ThemeToggle } from '@/components/ui/theme-toggle';
import { useAuthStore } from '@/lib/auth/token-store';

export function PublicHeader() {
  const tNav = useTranslations('nav');
  const tAuth = useTranslations('auth');
  const user = useAuthStore((s) => s.user);

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/50 bg-background/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4">
        {/* Logo */}
        <Link
          href="/"
          className="flex items-center gap-2 font-bold text-xl text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background rounded-md"
          aria-label={tNav('home')}
        >
          <Ticket className="h-6 w-6 text-primary" aria-hidden="true" />
          <span className="bg-gradient-to-r from-primary to-violet bg-clip-text text-transparent">
            ZENY
          </span>
        </Link>

        {/* Navigation */}
        <nav aria-label={tNav('mainNavigation')} className="flex items-center gap-4">
          <Link
            href="/events"
            className="text-sm font-medium text-foreground-secondary hover:text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background rounded-md px-2 py-1"
          >
            {tNav('events')}
          </Link>
          <ThemeToggle />
          {user ? (
            <div className="flex items-center gap-3">
              <span className="text-sm font-medium text-foreground-secondary hidden sm:inline">
                {user.username}
              </span>
              <Button asChild size="sm" variant="outline">
                <Link href="/dashboard">Dashboard</Link>
              </Button>
            </div>
          ) : (
            <Button asChild size="sm">
              <Link href="/login">{tAuth('signIn')}</Link>
            </Button>
          )}
        </nav>
      </div>
    </header>
  );
}
